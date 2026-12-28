// Configuración editable de la invitación a la boda civil
window.BODA = {
  evento: 'Boda civil',   // así se distingue en las confirmaciones

  // Fecha y hora de la ceremonia civil (hora de Guatemala, UTC-6)
  fecha: '2027-01-09T15:00:00-06:00',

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
  ],

  // Música de fondo. Empieza al tocar el sobre de Inicio ("Click Aquí"); hay un botón dorado para pausar.
  // Opción A: enlace de SoundCloud (se usa si está lleno).
  // Opción B: tu propio archivo mp3 en sitio/assets/ (se usa si soundcloud está vacío).
  musica: {
    siempreAlAbrir: true,   // tocar la pantalla del sobre la inicia aunque se haya apagado en otra visita
    soundcloud: 'https://soundcloud.com/m-b-43/beauty-and-the-beast-la-bella',
    archivo: 'assets/musica.mp3',
    volumen: 0.35,      // de 0 a 1
    titulo: 'Beauty and the Beast · La Bella y la Bestia (violín)',
  },

  // Detalles de La Bella y la Bestia (pétalos que caen y destellos dorados)
  magia: true,
};
