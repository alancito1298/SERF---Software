// ============================================================================
// SERF - Edge Function "payments"            (nombre de la función: payments)
//   checkout -> crea la pantalla de pago de Stripe de un pedido (la llama el cliente)
//   onboard  -> conecta el local con Stripe (solo el propietario del local)
//   status   -> consulta si el local ya puede cobrar (solo el propietario)
// Secretos: STRIPE_SECRET_KEY (obligatorio) · SITE_URL y STRIPE_COUNTRIES (opcionales)
// En el panel de Supabase, desactiva "Verify JWT" en esta función.
// ============================================================================
// @deno-only-start
import Stripe from 'npm:stripe@^22';
import { createClient } from 'npm:@supabase/supabase-js@2';
// @deno-only-end

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

type Deps = { stripe: any; db: any; siteUrl: string; countries: string[] };

export async function handle(req: Request, d: Deps): Promise<Response> {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json({ error: 'Método no permitido' }, 405);
  let body: any;
  try { body = await req.json(); } catch (_) { return json({ error: 'Petición no válida' }, 400); }
  try {
    if (body.action === 'checkout') return await checkout(body, d);
    if (body.action === 'onboard' || body.action === 'status') return await connect(body, req, d);
    return json({ error: 'Acción no válida' }, 400);
  } catch (e: any) {
    console.error(e);
    // Los errores de Stripe llevan un mensaje útil para quien configura la cuenta
    if (e && typeof e.type === 'string' && e.type.startsWith('Stripe')) return json({ error: e.message }, 400);
    return json({ error: 'Error interno' }, 500);
  }
}

async function checkout(body: any, d: Deps): Promise<Response> {
  const id = String(body.order_id || '');
  if (!/^[0-9a-f-]{36}$/i.test(id)) return json({ error: 'Pedido no válido' }, 400);
  const { data: o } = await d.db.from('orders').select('*').eq('id', id).maybeSingle();
  if (!o || o.payment_method !== 'card' || o.status !== 'awaiting_payment') {
    return json({ error: 'Pedido no disponible para pago' }, 400);
  }
  const { data: v } = await d.db.from('venues').select('*').eq('id', o.venue_id).maybeSingle();
  if (!v || !v.stripe_account_id || !v.stripe_charges_enabled || !v.accepts_card) {
    return json({ error: 'El local no admite pago con tarjeta' }, 400);
  }
  const { data: items } = await d.db.from('order_items').select('*').eq('order_id', id);
  if (!items || !items.length) return json({ error: 'Pedido vacío' }, 400);

  let back = `${d.siteUrl}/menu.html?v=${encodeURIComponent(v.slug)}`;
  if (o.table_id) {
    const { data: t } = await d.db.from('venue_tables').select('code').eq('id', o.table_id).maybeSingle();
    if (t) back += `&t=${t.code}`;
  }
  back += `&order=${id}`;

  // El pago se crea EN la cuenta de Stripe del local: el dinero va directamente a él
  const session = await d.stripe.checkout.sessions.create({
    mode: 'payment',
    payment_method_types: ['card'],
    client_reference_id: id,
    metadata: { order_id: id },
    line_items: items.map((i: any) => ({
      quantity: i.quantity,
      price_data: {
        currency: String(v.currency).toLowerCase(),
        unit_amount: Math.round(Number(i.unit_price) * 100),
        product_data: { name: String(i.product_name).slice(0, 120) },
      },
    })),
    success_url: back,
    cancel_url: back,
    expires_at: Math.floor(Date.now() / 1000) + 31 * 60,
  }, { stripeAccount: v.stripe_account_id });

  await d.db.from('orders').update({ payment_ref: session.id }).eq('id', id);
  return json({ url: session.url });
}

async function connect(body: any, req: Request, d: Deps): Promise<Response> {
  const token = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
  const { data: u } = await d.db.auth.getUser(token);
  if (!u || !u.user) return json({ error: 'Inicia sesión' }, 401);

  const vid = String(body.venue_id || '');
  const { data: m } = await d.db.from('venue_members').select('role').eq('venue_id', vid).eq('user_id', u.user.id).maybeSingle();
  if (!m || m.role !== 'owner') return json({ error: 'No autorizado' }, 403);
  const { data: v } = await d.db.from('venues').select('*').eq('id', vid).maybeSingle();
  if (!v) return json({ error: 'Local no encontrado' }, 404);

  const available = d.countries.includes(String(v.country || '').toUpperCase());
  if (body.action === 'status') {
    if (!v.stripe_account_id) return json({ available, connected: false, charges_enabled: false });
    const a = await d.stripe.accounts.retrieve(v.stripe_account_id);
    if (!!a.charges_enabled !== !!v.stripe_charges_enabled) {
      await d.db.from('venues').update({ stripe_charges_enabled: !!a.charges_enabled }).eq('id', vid);
    }
    return json({ available, connected: true, charges_enabled: !!a.charges_enabled });
  }

  if (!available) return json({ error: 'El cobro con tarjeta todavía no está disponible en este país' }, 400);
  let acct = v.stripe_account_id;
  if (!acct) {
    const a = await d.stripe.accounts.create({ type: 'standard', country: v.country, email: u.user.email, metadata: { venue_id: vid } });
    acct = a.id;
    await d.db.from('venues').update({ stripe_account_id: acct }).eq('id', vid);
  }
  const link = await d.stripe.accountLinks.create({
    account: acct,
    type: 'account_onboarding',
    refresh_url: `${d.siteUrl}/panel.html?stripe=refresh`,
    return_url: `${d.siteUrl}/panel.html?stripe=return`,
  });
  return json({ url: link.url });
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
Deno.serve((req: Request) => handle(req, {
  stripe,
  db,
  siteUrl: (Deno.env.get('SITE_URL') || 'https://serf.alefadvertisingcorp.com').replace(/\/$/, ''),
  countries: (Deno.env.get('STRIPE_COUNTRIES') || 'ES,IT').split(',').map((s) => s.trim().toUpperCase()),
}));
// @deno-only-end
