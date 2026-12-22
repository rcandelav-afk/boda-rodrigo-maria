/**
 * Backend RSVP — Rodrigo & María · 08/05/2027
 *
 * 1) Ejecuta setup() una sola vez desde el editor de Apps Script.
 * 2) Despliega como Aplicación web: ejecutar como tú; acceso: cualquiera.
 * 3) La hoja creada queda en tu Google Drive privado. No compartas su URL.
 */

const CONFIG = {
  spreadsheetProperty: "WEDDING_RSVP_SPREADSHEET_ID",
  spreadsheetName: "Boda Rodrigo y María — Confirmaciones",
  maxPeoplePerSubmission: 10,
  rateLimitSeconds: 30
};

const HEADERS = [
  "Fecha de recepción", "ID de grupo", "Nombre del contacto", "Email de contacto",
  "Asistencia", "Nombre del asistente", "Relación", "Necesidades alimentarias", "Preferencia de menú",
  "Canción", "Comentarios"
];

function setup() {
  const props = PropertiesService.getScriptProperties();
  let id = props.getProperty(CONFIG.spreadsheetProperty);
  let spreadsheet;
  if (id) {
    spreadsheet = SpreadsheetApp.openById(id);
  } else {
    spreadsheet = SpreadsheetApp.create(CONFIG.spreadsheetName);
    id = spreadsheet.getId();
    props.setProperty(CONFIG.spreadsheetProperty, id);
  }

  let sheet = spreadsheet.getSheetByName("Respuestas");
  if (!sheet) sheet = spreadsheet.getSheets()[0].setName("Respuestas");
  if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]);
    sheet.setFrozenRows(1);
    sheet.getRange(1, 1, 1, HEADERS.length).setFontWeight("bold");
    sheet.autoResizeColumns(1, HEADERS.length);
  }
  let summary = spreadsheet.getSheetByName("Resumen");
  if (!summary) {
    summary = spreadsheet.insertSheet("Resumen");
    summary.getRange("A1:B5").setValues([
      ["Indicador", "Total"],
      ["Personas registradas", '=COUNTA(Respuestas!F2:F)'],
      ["Grupos que han respondido", '=IFERROR(COUNTA(UNIQUE(FILTER(Respuestas!B2:B,Respuestas!B2:B<>""))),0)'],
      ["Asistentes confirmados", '=COUNTIF(Respuestas!E2:E,"Sí, allí estaré")'],
      ["No asistirán", '=COUNTIF(Respuestas!E2:E,"No podré asistir")']
    ]);
    summary.getRange("A1:B1").setFontWeight("bold");
    summary.autoResizeColumns(1, 2);
  }
  Logger.log("Hoja privada creada: " + spreadsheet.getUrl());
  return spreadsheet.getUrl();
}

function doPost(e) {
  let nonce = "";
  try {
    const raw = e && e.parameter && e.parameter.payload;
    if (!raw || raw.length > 20000) return finish_("error", nonce);
    const data = JSON.parse(raw);
    nonce = clean_(data.nonce, 80);
    if (!/^[a-f0-9-]{32,40}$/i.test(nonce)) return response_("error", "");
    if (data.website) return finish_("success", nonce); // honeypot
    if (data.privacy !== true) return response_("error", nonce);
    const mainName = clean_(data.mainName, 100);
    const email = clean_(data.email, 150).toLowerCase();
    const attendance = clean_(data.attendance, 40);
    const attendees = Array.isArray(data.attendees) ? data.attendees : [];
    if (!mainName || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return response_("error", nonce);
    if (!["Sí, allí estaré", "No podré asistir"].includes(attendance)) return response_("error", nonce);
    if (!attendees.length || attendees.length > CONFIG.maxPeoplePerSubmission) return response_("error", nonce);
    if (!attendance.startsWith("Sí") && attendees.length !== 1) return response_("error", nonce);
    if (attendees.some(person => !person || !clean_(person.name, 100))) return response_("error", nonce);

    const lock = LockService.getScriptLock();
    lock.waitLock(10000);
    try {
      const cache = CacheService.getScriptCache();
      const emailKey = Utilities.base64EncodeWebSafe(
        Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, email)
      ).slice(0, 40);
      const cacheKey = "rsvp_" + emailKey;
      if (cache.get(cacheKey)) return response_("error", nonce);
      cache.put(cacheKey, "1", CONFIG.rateLimitSeconds);

      const id = PropertiesService.getScriptProperties().getProperty(CONFIG.spreadsheetProperty);
      if (!id) throw new Error("Ejecuta setup() antes de recibir respuestas.");
      const sheet = SpreadsheetApp.openById(id).getSheetByName("Respuestas");
      if (!sheet) throw new Error("No existe la hoja Respuestas.");
      const groupId = Utilities.getUuid();
      const now = new Date();
      const song = clean_(data.song, 180);
      const notes = clean_(data.notes, 1000);
      const rows = attendees.map((person, index) => [
        now, groupId, safeCell_(mainName), safeCell_(email), attendance,
        safeCell_(clean_(person.name, 100)),
        safeCell_(clean_(person.relationship, 60) || (index === 0 ? "Invitado principal" : "")),
        safeCell_(clean_(person.dietary, 500)),
        safeCell_(clean_(person.menu, 120)),
        safeCell_(song), safeCell_(notes)
      ]);
      sheet.getRange(sheet.getLastRow() + 1, 1, rows.length, HEADERS.length).setValues(rows);
    } finally {
      lock.releaseLock();
    }
    return finish_("success", nonce);
  } catch (err) {
    console.error(err);
    return response_("error", nonce);
  }
}

function doGet(e) {
  const nonce = clean_(e && e.parameter && e.parameter.check, 80);
  const prefix = clean_(e && e.parameter && e.parameter.prefix, 40);
  if (!nonce || !/^[a-f0-9-]{32,40}$/i.test(nonce) || prefix !== "weddingRsvpJsonp") {
    return ContentService.createTextOutput("Solicitud no válida.");
  }
  const status = CacheService.getScriptCache().get("rsvp_result_" + nonce) || "pending";
  const body = prefix + "(" + JSON.stringify({ nonce: nonce, status: status }) + ");";
  return ContentService.createTextOutput(body).setMimeType(ContentService.MimeType.JAVASCRIPT);
}

function finish_(status, nonce) {
  if (nonce) CacheService.getScriptCache().put("rsvp_result_" + nonce, status, 600);
  return response_(status, nonce);
}

function clean_(value, max) {
  return String(value == null ? "" : value).replace(/[\u0000-\u001F\u007F]/g, " ").trim().slice(0, max);
}

function safeCell_(value) {
  return /^[=+\-@]/.test(String(value)) ? "'" + value : value;
}

function response_(status, nonce) {
  return ContentService.createTextOutput("OK");
}
