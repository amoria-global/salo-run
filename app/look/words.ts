'use client';
import { useLanguage } from '@/app/context/LanguageContext';

/** Words of the frame. Every text of the new look is written in all three languages beside each other, never looked up afterwards. */
const en = {
  label: 'Main menu', site: 'Connekyt, the website', skip: 'Skip to the page', menu: 'Open menu', close: 'Close', more: 'More', back: 'Back', moreTitle: 'Everything else, one press away',
  rooms: { home: 'Home', photos: 'Photos', events: 'Events', bookings: 'Bookings', requests: 'Requests', photobooks: 'Photobooks', money: 'Money', payments: 'Payments', live: 'Live', crew: 'Photographers', photographers: 'Find A Photographer', messages: 'Messages', news: 'News', profile: 'Profile', preferences: 'Preferences', clients: 'Clients', packages: 'Packages', sell: 'Sell Moments', team: 'Collaborate', hosted: 'My Hosted Events', transactions: 'Transactions', all: 'All Transactions', payroll: 'Payroll Report', donate: 'Donate', saved: 'Saved', purchases: 'My Purchases', wallet: 'Wallet', post: 'Post My Event' },
  groups: { work: 'Your work', money: 'Money', kept: 'Kept for you', you: 'You', plan: 'Plan' },
  acts: { add: 'Add photos', book: 'Book', golive: 'Go live' },
  siteLinks: { title: 'On Connekyt', find: 'Find My Photos', photographers: 'Photographers', events: 'Events', explore: 'Explore', guide: 'User Guide' },
  search: 'Search', language: 'Language', currency: 'Show money in', dark: 'Dark mode', light: 'Light mode', theme: 'Light or dark', account: 'Your account', logout: 'Log Out', verify: 'Confirm who you are',
  newsTitle: 'News', newsNone: 'Nothing new. We tell you here when something happens.', newsAll: 'See all', newsRead: 'Mark all as read', newsUnread: (n: number) => `News, ${n} unread`, alerts: 'Tell me on this computer', messagesUnread: (n: number) => `Messages, ${n} unread`,
  due: 'To pay', pay: 'Pay now', loading: 'One moment',
};
export type FrameWords = typeof en;
const fr: FrameWords = {
  label: 'Menu principal', site: 'Connekyt, le site', skip: 'Aller à la page', menu: 'Ouvrir le menu', close: 'Fermer', more: 'Plus', back: 'Retour', moreTitle: 'Tout le reste, à un clic',
  rooms: { home: 'Accueil', photos: 'Photos', events: 'Événements', bookings: 'Réservations', requests: 'Demandes', photobooks: 'Livres Photo', money: 'Argent', payments: 'Paiements', live: 'En Direct', crew: 'Photographes', photographers: 'Trouver Un Photographe', messages: 'Messages', news: 'Nouvelles', profile: 'Profil', preferences: 'Préférences', clients: 'Clients', packages: 'Forfaits', sell: 'Vendre Des Moments', team: 'Collaborer', hosted: 'Mes Directs', transactions: 'Transactions', all: 'Toutes Les Transactions', payroll: 'Relevé De Paie', donate: 'Faire Un Don', saved: 'Enregistrés', purchases: 'Mes Achats', wallet: 'Portefeuille', post: 'Publier Mon Événement' },
  groups: { work: 'Votre travail', money: 'Argent', kept: 'Gardé pour vous', you: 'Vous', plan: 'Organiser' },
  acts: { add: 'Ajouter', book: 'Réserver', golive: 'En direct' },
  siteLinks: { title: 'Sur Connekyt', find: 'Trouver Mes Photos', photographers: 'Photographes', events: 'Événements', explore: 'Explorer', guide: 'Mode d’emploi' },
  search: 'Rechercher', language: 'Langue', currency: "Afficher l'argent en", dark: 'Mode sombre', light: 'Mode clair', theme: 'Clair ou sombre', account: 'Votre compte', logout: 'Se Déconnecter', verify: 'Confirmer votre identité',
  newsTitle: 'Nouvelles', newsNone: "Rien de nouveau. Nous vous prévenons ici dès qu'il se passe quelque chose.", newsAll: 'Tout voir', newsRead: 'Tout marquer comme lu', newsUnread: (n) => `Nouvelles, ${n} non lues`, alerts: 'Me prévenir sur cet ordinateur', messagesUnread: (n) => `Messages, ${n} non lus`,
  due: 'À payer', pay: 'Payer', loading: 'Un instant',
};
const es: FrameWords = {
  label: 'Menú principal', site: 'Connekyt, el sitio', skip: 'Ir a la página', menu: 'Abrir el menú', close: 'Cerrar', more: 'Más', back: 'Volver', moreTitle: 'Todo lo demás, a un toque',
  rooms: { home: 'Inicio', photos: 'Fotos', events: 'Eventos', bookings: 'Reservas', requests: 'Solicitudes', photobooks: 'Fotolibros', money: 'Dinero', payments: 'Pagos', live: 'En Vivo', crew: 'Fotógrafos', photographers: 'Buscar Un Fotógrafo', messages: 'Mensajes', news: 'Novedades', profile: 'Perfil', preferences: 'Preferencias', clients: 'Clientes', packages: 'Paquetes', sell: 'Vender Momentos', team: 'Colaborar', hosted: 'Mis Directos', transactions: 'Transacciones', all: 'Todas Las Transacciones', payroll: 'Informe De Pagos', donate: 'Donar', saved: 'Guardados', purchases: 'Mis Compras', wallet: 'Billetera', post: 'Publicar Mi Evento' },
  groups: { work: 'Tu trabajo', money: 'Dinero', kept: 'Guardado para ti', you: 'Tú', plan: 'Organizar' },
  acts: { add: 'Añadir', book: 'Reservar', golive: 'En vivo' },
  siteLinks: { title: 'En Connekyt', find: 'Encontrar Mis Fotos', photographers: 'Fotógrafos', events: 'Eventos', explore: 'Explorar', guide: 'Guía de uso' },
  search: 'Buscar', language: 'Idioma', currency: 'Mostrar el dinero en', dark: 'Modo oscuro', light: 'Modo claro', theme: 'Claro u oscuro', account: 'Tu cuenta', logout: 'Cerrar Sesión', verify: 'Confirmar tu identidad',
  newsTitle: 'Novedades', newsNone: 'Nada nuevo. Te avisamos aquí cuando pase algo.', newsAll: 'Ver todo', newsRead: 'Marcar todo como leído', newsUnread: (n) => `Novedades, ${n} sin leer`, alerts: 'Avisarme en este ordenador', messagesUnread: (n) => `Mensajes, ${n} sin leer`,
  due: 'Por pagar', pay: 'Pagar', loading: 'Un momento',
};
export const FRAME_WORDS = { en, fr, es };
export const useFrameWords = () => FRAME_WORDS[useLanguage().language];
