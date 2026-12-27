// Datos editables de la invitación a la boda civil.
// Lo que quede vacío ('') aparece como "por confirmar" o no se muestra.
window.CIVIL = {
  fecha: '',            // AAAA-MM-DD, ejemplo: '2027-02-20'
  hora: '',             // HH:MM en 24 horas (hora de Guatemala), ejemplo: '16:00'
  duracionHoras: 3,     // solo para el evento del calendario

  lugar: '',            // ejemplo: 'Casa de la familia Estrada'
  direccion: '',        // ejemplo: '5a avenida 10-20, zona 10, Ciudad de Guatemala'
  mapa: '',             // enlace de Google Maps; si está vacío se busca la dirección

  despues: '',          // ejemplo: 'Al terminar, brindamos y almorzamos juntos.'
  vestimenta: '',       // ejemplo: 'Semiformal'

  confirmarAntes: '',   // texto libre, ejemplo: '10 de febrero'
  whatsapp: '',         // código de país + número, ejemplo: '50212345678'
};
