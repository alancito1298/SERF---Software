// ============================================================================
// SERF - Edge Function "stripe-webhook"       (nombre de la función: stripe-webhook)
// Recibe los avisos de Stripe: pago confirmado, pago caducado y cambios en la cuenta de un local.
// Secretos: STRIPE_SECRET_KEY y STRIPE_WEBHOOK_SECRET
// En el panel de Supabase, desactiva "Verify JWT" en esta función (Stripe no envía ninguno).
// ============================================================================
// @deno-only-start
import Stripe from 'npm:stripe@^22';
import { createClient } from 'npm:@supabase/supabase-js@2';
// @deno-only-end

type Deps = { stripe: any; db: any; secret: string; crypto?: any };

export async function handle(req: Request, d: Deps): Promise<Response> {
  if (req.method !== 'POST') return new Response('Método no permitido', { status: 405 });
  const sig = req.headers.get('stripe-signature');
  const raw = await req.text();
  let ev: any;
  try {
    ev = await d.stripe.webhooks.constructEventAsync(raw, sig, d.secret, undefined, d.crypto);
  } catch (_) {
    return new Response('Firma no válida', { status: 400 });
  }
  try {
    const obj = ev.data.object;

    if (ev.type === 'checkout.session.completed' || ev.type === 'checkout.session.async_payment_succeeded') {
      const id = obj.metadata && obj.metadata.order_id;
      if (id && obj.payment_status === 'paid') {
        const { data: o } = await d.db.from('orders').select('*').eq('id', id).maybeSingle();
        const { data: v } = o ? await d.db.from('venues').select('stripe_account_id').eq('id', o.venue_id).maybeSingle() : { data: null };
        // Se comprueba que el pago es de la cuenta del local y que el importe coincide con el pedido
        if (o && v && v.stripe_account_id === ev.account
            && Math.round(Number(o.total) * 100) === obj.amount_total
            && o.payment_status !== 'paid') {
          await d.db.from('orders').update({
            payment_status: 'paid',
            status: o.status === 'awaiting_payment' ? 'new' : o.status,
            payment_ref: obj.id,
          }).eq('id', id);
        }
      }
    } else if (ev.type === 'checkout.session.expired') {
      const id = obj.metadata && obj.metadata.order_id;
      if (id) {
        // Solo se cancela si esa era la sesión de pago vigente del pedido y sigue sin pagarse
        await d.db.from('orders').update({ status: 'cancelled', payment_status: 'failed' })
          .eq('id', id).eq('payment_ref', obj.id).eq('payment_status', 'pending').eq('status', 'awaiting_payment');
      }
    } else if (ev.type === 'account.updated' && ev.account) {
      await d.db.from('venues').update({ stripe_charges_enabled: !!obj.charges_enabled }).eq('stripe_account_id', ev.account);
    }
  } catch (e) {
    console.error(e);
    return new Response('Error interno', { status: 500 }); // Stripe reintentará el aviso
  }
  return new Response('ok');
}

// @deno-only-start
const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY')!);
// Clave con permisos de servidor: la variable clásica o, si el proyecto usa las claves nuevas, la clave secreta "default"
function serviceKey(): string {
  const legacy = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (legacy) return legacy;
  return JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') || '{}').default;
}
const db = createClient(Deno.env.get('SUPABASE_URL')!, serviceKey());
const cryptoProvider = Stripe.createSubtleCryptoProvider();
Deno.serve((req: Request) => handle(req, { stripe, db, secret: Deno.env.get('STRIPE_WEBHOOK_SECRET')!, crypto: cryptoProvider }));
// @deno-only-end
