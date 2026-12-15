import type { PanelLanguage } from '@/domain/types';

export interface PanelDictionary {
  nav: {
    orders: string;
    reservations: string;
    menu: string;
    inventory: string;
    design: string;
    legal: string;
    settings: string;
    tables: string;
    sales: string;
  };
  auth: {
    panelTitle: string;
    login: string;
    signup: string;
    createNewAccount: string;
    alreadyHaveAccount: string;
    email: string;
    password: string;
    passwordHint: string;
    logout: string;
    createVenue: string;
    venueName: string;
    venueSlug: string;
    createMyVenue: string;
  };
  common: {
    save: string;
    cancel: string;
    edit: string;
    delete: string;
    add: string;
    close: string;
    back: string;
    installApp: string;
    cash: string;
    card: string;
    paid: string;
    table: string;
    note: string;
  };
  orderStatus: {
    awaiting_payment: string;
    new: string;
    preparing: string;
    ready: string;
    served: string;
    cancelled: string;
  };
}

export const PANEL_DICT: Record<PanelLanguage, PanelDictionary> = {
  es: {
    nav: {
      orders: 'Pedidos',
      reservations: 'Reservas',
      menu: 'Menú',
      inventory: 'Inventario',
      design: 'Diseño',
      legal: 'Datos legales',
      settings: 'Ajustes',
      tables: 'Mesas y QR',
      sales: 'Ventas',
    },
    auth: {
      panelTitle: 'Panel SERF',
      login: 'Entrar',
      signup: 'Crear cuenta',
      createNewAccount: 'Crear cuenta nueva',
      alreadyHaveAccount: 'Ya tengo cuenta',
      email: 'Email',
      password: 'Contraseña',
      passwordHint: 'Contraseña (mínimo 8 caracteres)',
      logout: 'Salir',
      createVenue: 'Crea tu local',
      venueName: 'Nombre del local',
      venueSlug: 'Enlace de tu menú',
      createMyVenue: 'Crear mi local',
    },
    common: {
      save: 'Guardar',
      cancel: 'Cancelar',
      edit: 'Editar',
      delete: 'Borrar',
      add: 'Añadir',
      close: 'Cerrar',
      back: 'Atrás',
      installApp: 'Instalar app',
      cash: 'Efectivo',
      card: 'Tarjeta',
      paid: 'Cobrado',
      table: 'Mesa',
      note: 'Nota',
    },
    orderStatus: {
      awaiting_payment: 'Esperando pago',
      new: 'Nuevo',
      preparing: 'En preparación',
      ready: 'Listo',
      served: 'Servido',
      cancelled: 'Cancelado',
    },
  },
  en: {
    nav: {
      orders: 'Orders',
      reservations: 'Reservations',
      menu: 'Menu',
      inventory: 'Inventory',
      design: 'Design',
      legal: 'Legal details',
      settings: 'Settings',
      tables: 'Tables & QR',
      sales: 'Sales',
    },
    auth: {
      panelTitle: 'SERF Panel',
      login: 'Log in',
      signup: 'Create account',
      createNewAccount: 'Create a new account',
      alreadyHaveAccount: 'I already have an account',
      email: 'Email',
      password: 'Password',
      passwordHint: 'Password (minimum 8 characters)',
      logout: 'Log out',
      createVenue: 'Create your venue',
      venueName: 'Venue name',
      venueSlug: 'Your menu link',
      createMyVenue: 'Create my venue',
    },
    common: {
      save: 'Save',
      cancel: 'Cancel',
      edit: 'Edit',
      delete: 'Delete',
      add: 'Add',
      close: 'Close',
      back: 'Back',
      installApp: 'Install app',
      cash: 'Cash',
      card: 'Card',
      paid: 'Paid',
      table: 'Table',
      note: 'Note',
    },
    orderStatus: {
      awaiting_payment: 'Awaiting payment',
      new: 'New',
      preparing: 'Preparing',
      ready: 'Ready',
      served: 'Served',
      cancelled: 'Cancelled',
    },
  },
  it: {
    nav: {
      orders: 'Ordini',
      reservations: 'Prenotazioni',
      menu: 'Menu',
      inventory: 'Inventario',
      design: 'Design',
      legal: 'Dati legali',
      settings: 'Impostazioni',
      tables: 'Tavoli e QR',
      sales: 'Vendite',
    },
    auth: {
      panelTitle: 'Pannello SERF',
      login: 'Accedi',
      signup: 'Crea account',
      createNewAccount: 'Crea un nuovo account',
      alreadyHaveAccount: 'Ho già un account',
      email: 'Email',
      password: 'Password',
      passwordHint: 'Password (almeno 8 caratteri)',
      logout: 'Esci',
      createVenue: 'Crea il tuo locale',
      venueName: 'Nome del locale',
      venueSlug: 'Link del tuo menu',
      createMyVenue: 'Crea il mio locale',
    },
    common: {
      save: 'Salva',
      cancel: 'Annulla',
      edit: 'Modifica',
      delete: 'Elimina',
      add: 'Aggiungi',
      close: 'Chiudi',
      back: 'Indietro',
      installApp: 'Installa app',
      cash: 'Contanti',
      card: 'Carta',
      paid: 'Pagato',
      table: 'Tavolo',
      note: 'Nota',
    },
    orderStatus: {
      awaiting_payment: 'In attesa di pagamento',
      new: 'Nuovo',
      preparing: 'In preparazione',
      ready: 'Pronto',
      served: 'Servito',
      cancelled: 'Annullato',
    },
  },
};

export function getPanelDict(lang: PanelLanguage): PanelDictionary {
  return PANEL_DICT[lang] ?? PANEL_DICT.es;
}
