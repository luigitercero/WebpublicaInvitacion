/* Pantalla de entrada: el toque para abrir es también el que permite a los navegadores iniciar la música (app.js) */
(() => {
  const gate = document.getElementById('entrada');
  if (!gate) return;
  const para = (new URLSearchParams(location.search).get('para') || '').trim().slice(0, 80);
  if (para) { const p = gate.querySelector('.en-para'); p.textContent = 'Para ' + para; p.hidden = false; }
  const rest = [...document.querySelectorAll('.topbar, .view')];
  rest.forEach(e => { e.inert = true; });
  document.documentElement.classList.add('en-cerrada');
  gate.addEventListener('click', () => {
    if (gate.classList.contains('abierta')) return;
    gate.classList.add('abierta');
    rest.forEach(e => { e.inert = false; });
    document.documentElement.classList.remove('en-cerrada');
    setTimeout(() => gate.remove(), 1500);
  });
})();
