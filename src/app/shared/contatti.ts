/** Recapiti dell'azienda in un unico punto (header, footer, schede). */
export const CONTATTI = {
  telefono: '+393341966609',
  telefonoVisibile: '+39 334 196 6609',
  whatsapp: '393341966609',
  // ⚠️ Verificare: il sito è mc-auto.it ma l'indirizzo storico nel codice è @mc-auto.com
  email: 'info@mc-auto.com'
} as const;

/** Link WhatsApp, con un messaggio già scritto se indicato. */
export function linkWhatsApp(messaggio?: string): string {
  const base = `https://wa.me/${CONTATTI.whatsapp}`;
  return messaggio ? `${base}?text=${encodeURIComponent(messaggio)}` : base;
}
