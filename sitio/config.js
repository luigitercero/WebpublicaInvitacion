// Configuración editable del sitio
window.BODA = {
  // Fecha y hora de la ceremonia (hora de Guatemala, UTC-6)
  fecha: '2027-03-06T14:20:00-06:00',

  // Confirmación de asistencia (RSVP):
  // 1) Si "endpoint" tiene una URL (p. ej. Google Apps Script, Formspree), se envía ahí.
  // 2) Si no, se abre WhatsApp con el mensaje listo para enviar al número indicado.
  rsvp: {
    // URL de la "Aplicación web" de Google Apps Script (ver rsvp/Code.gs y README)
    endpoint: 'https://script.google.com/macros/s/AKfycbxaCxgaZLyL3L8pa5ZdYB5-Ui7QaZe3FWZqJEVcZpTwzHAnoswt9GahxUc430NYKJUd/exec',
    whatsapp: '', // ejemplo: '50212345678' (código de país + número, sin + ni espacios)
  },

  // Mesas de regalos: edita el texto que se muestra y pega el enlace de tu lista.
  // Si "enlace" está vacío, el texto se muestra sin enlace.
  regalos: [
    { texto: 'Bodas Cemaco', enlace: 'https://www.cemaco.com/list/BodaAzurdiaEstrada06032027' },
    { texto: 'Bodas Max',    enlace: '' },
    { texto: 'Bodas Sears',  enlace: '' },
    { texto: 'Bodas Simán',  enlace: '' },
  ],

  // Música de fondo. Empieza con el primer toque del invitado (el "Click Aquí" del sobre); hay un botón dorado para pausar.
  // Opción A: enlace de SoundCloud (se usa si está lleno).
  // Opción B: tu propio archivo mp3 en sitio/assets/ (se usa si soundcloud está vacío).
  musica: {
    soundcloud: 'https://soundcloud.com/m-b-43/beauty-and-the-beast-la-bella',
    archivo: 'assets/musica.mp3',
    volumen: 0.35,      // de 0 a 1
    titulo: 'Beauty and the Beast · La Bella y la Bestia (violín)',
  },

  // Detalles de La Bella y la Bestia (pétalos que caen y destellos dorados)
  magia: true,
};
