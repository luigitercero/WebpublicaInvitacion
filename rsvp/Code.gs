/**
 * Confirmaciones de la boda de María José & Luis → hoja de cálculo + archivo Excel (.xlsx)
 *
 * Cada confirmación del sitio se guarda como una fila en esta hoja y, además, se actualiza
 * el archivo "Confirmaciones Boda.xlsx" en tu Google Drive (misma carpeta que la hoja).
 * Ese .xlsx se abre directo en Excel; también puedes sincronizarlo con Google Drive para escritorio.
 *
 * Instalación (una sola vez):
 *  1. Crea una Hoja de cálculo de Google, por ejemplo "Confirmaciones Boda".
 *  2. Extensiones → Apps Script → borra lo que haya, pega este código y guarda.
 *  3. Implementar → Nueva implementación → ⚙ Tipo: Aplicación web
 *       Ejecutar como: Yo · Quién tiene acceso: Cualquier persona → Implementar → Autorizar.
 *  4. Copia la URL que termina en /exec y pégala en sitio/config.js → rsvp.endpoint
 *  5. (Opcional) Ejecuta una vez la función "probar" para ver una fila de ejemplo y el .xlsx creado.
 */
// Deja '' si el programa se abrió desde la hoja (Extensiones → Apps Script); si no, pega aquí el ID de la hoja.
const HOJA_ID = '';
const NOMBRE_EXCEL = 'Confirmaciones Boda.xlsx';
const ENCABEZADOS = ['Fecha', 'Nombre', '¿Asistirá?', 'Personas', 'Nombres de asistentes', 'Pases en la invitación', 'Invitado (enlace)', 'Evento'];

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const d = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    guardarFila_(d);
    actualizarExcel_();
    return ContentService.createTextOutput(JSON.stringify({ ok: true })).setMimeType(ContentService.MimeType.JSON);
  } finally {
    lock.releaseLock();
  }
}

function libro_() {
  return HOJA_ID ? SpreadsheetApp.openById(HOJA_ID) : SpreadsheetApp.getActiveSpreadsheet();
}

function guardarFila_(d) {
  const libro = libro_();
  const hoja = libro.getSheets()[0];
  if (hoja.getLastRow() === 0) {
    hoja.appendRow(ENCABEZADOS);
    hoja.getRange(1, 1, 1, ENCABEZADOS.length).setFontWeight('bold').setBackground('#172A4A').setFontColor('#F7F2E8');
    hoja.setFrozenRows(1);
    hoja.setColumnWidths(1, ENCABEZADOS.length, 170);
  }
  // evita que un texto se interprete como fórmula
  const limpiar = v => String(v == null ? '' : v).replace(/^[=+\-@]/, "'$&").slice(0, 1000);
  hoja.appendRow([
    new Date(),
    limpiar(d.nombre),
    limpiar(d.asistira),
    Number(d.personas) || 0,
    limpiar(d.asistentes),
    limpiar(d.pases_invitacion),
    limpiar(d.invitado),
    limpiar(d.evento),
  ]);
  hoja.getRange(hoja.getLastRow(), 1).setNumberFormat('dd/mm/yyyy hh:mm');
  SpreadsheetApp.flush();
}

/** Exporta la hoja a .xlsx y reemplaza el archivo Excel en la misma carpeta de Drive. */
function actualizarExcel_() {
  const libro = libro_();
  const url = 'https://docs.google.com/spreadsheets/d/' + libro.getId() + '/export?format=xlsx';
  const blob = UrlFetchApp.fetch(url, { headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() } })
    .getBlob().setName(NOMBRE_EXCEL);
  const archivo = DriveApp.getFileById(libro.getId());
  const carpetas = archivo.getParents();
  const carpeta = carpetas.hasNext() ? carpetas.next() : DriveApp.getRootFolder();
  const previos = carpeta.getFilesByName(NOMBRE_EXCEL);
  while (previos.hasNext()) previos.next().setTrashed(true);
  carpeta.createFile(blob);
}

/** Prueba manual desde el editor de Apps Script. */
function probar() {
  doPost({ postData: { contents: JSON.stringify({ nombre: 'Prueba', asistira: 'Sí', personas: 2, asistentes: 'Ana, Juan', pases_invitacion: '2', invitado: 'Familia Prueba' }) } });
}
