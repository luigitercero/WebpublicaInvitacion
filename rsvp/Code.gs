/**
 * Confirmaciones de las bodas de María José & Luis → hoja de cálculo + archivo Excel (.xlsx)
 * Un solo libro con dos hojas: "Boda civil" y "Boda religiosa". Instalación: ver README.
 */
const NOMBRE_EXCEL = 'Confirmaciones Boda.xlsx';
const CIVIL = 'Boda civil';
const RELIGIOSA = 'Boda religiosa';
const ENCABEZADOS = ['Fecha', 'Nombre', '¿Asistirá?', 'Personas', 'Nombres de asistentes', 'Pases en la invitación', 'Invitado (enlace)', 'Evento'];

/** Ejecutar una vez: deja listas las dos hojas. No borra nada. */
function crearHojas() {
  SpreadsheetApp.getActiveSpreadsheet().setSpreadsheetTimeZone('America/Guatemala');
  hoja_(CIVIL);
  hoja_(RELIGIOSA);
  SpreadsheetApp.flush();
  actualizarExcel_();
}

function doPost(e) {
  const d = JSON.parse((e && e.postData && e.postData.contents) || '{}');
  if (!d.nombre) return responder_({ ok: false });
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    guardarFila_(d);
    actualizarExcel_();
    return responder_({ ok: true });
  } finally {
    lock.releaseLock();
  }
}

function responder_(r) {
  return ContentService.createTextOutput(JSON.stringify(r)).setMimeType(ContentService.MimeType.JSON);
}

/** Devuelve la hoja del evento y la crea si no existe. La primera hoja del libro es la de la boda civil. */
function hoja_(nombre) {
  const libro = SpreadsheetApp.getActiveSpreadsheet();
  let hoja = libro.getSheetByName(nombre);
  if (!hoja && nombre === CIVIL) hoja = libro.getSheets()[0].setName(CIVIL);
  if (!hoja) hoja = libro.insertSheet(nombre, libro.getSheets().length);
  if (hoja.getLastRow() === 0) hoja.appendRow(ENCABEZADOS);
  hoja.getRange(1, 1, 1, ENCABEZADOS.length).setFontWeight('bold').setBackground('#172A4A').setFontColor('#F7F2E8');
  hoja.setFrozenRows(1);
  return hoja;
}

function guardarFila_(d) {
  hoja_(CIVIL);   // primero la civil, para que siempre conserve la primera hoja
  const hoja = hoja_(d.evento === CIVIL ? CIVIL : RELIGIOSA);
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

/** Exporta el libro completo a .xlsx y reemplaza el archivo Excel en la misma carpeta de Drive. */
function actualizarExcel_() {
  const libro = SpreadsheetApp.getActiveSpreadsheet();
  const url = 'https://docs.google.com/spreadsheets/d/' + libro.getId() + '/export?format=xlsx';
  const blob = UrlFetchApp.fetch(url, { headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() } })
    .getBlob().setName(NOMBRE_EXCEL);
  const carpetas = DriveApp.getFileById(libro.getId()).getParents();
  const carpeta = carpetas.hasNext() ? carpetas.next() : DriveApp.getRootFolder();
  const previos = carpeta.getFilesByName(NOMBRE_EXCEL);
  while (previos.hasNext()) previos.next().setTrashed(true);
  carpeta.createFile(blob);
}
