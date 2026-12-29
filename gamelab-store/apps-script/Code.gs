/**
 * Game Lab order receiver.
 * 1. Project Settings > Script properties: add ORDER_SECRET (same value as on Vercel).
 * 2. Run setup() once. 3. Deploy > New deployment > Web app.
 */
var SHEET_NAME = 'Orders';
var HEADERS = ['Order ID', 'Date', 'Full Name', 'Phone Number', 'Email', 'Wilaya', 'Commune', 'Delivery Address', 'Product', 'Status'];
var STATUSES = ['New', 'Confirmed', 'Shipped', 'Delivered', 'Cancelled'];

function setup() {
  var sheet = getSheet_();
  SpreadsheetApp.getActiveSpreadsheet().setSpreadsheetTimeZone('Africa/Algiers');
  var rule = SpreadsheetApp.newDataValidation().requireValueInList(STATUSES, true).build();
  sheet.getRange(2, HEADERS.length, sheet.getMaxRows() - 1, 1).setDataValidation(rule);
}

function doPost(e) {
  try {
    var data = JSON.parse(e.postData.contents);
    var secret = PropertiesService.getScriptProperties().getProperty('ORDER_SECRET');
    if (!secret || data.secret !== secret) return json_({ ok: false, error: 'unauthorized' });

    var required = ['submissionId', 'fullName', 'phone', 'wilaya', 'commune', 'address', 'product'];
    for (var i = 0; i < required.length; i++) {
      if (!data[required[i]]) return json_({ ok: false, error: 'missing_' + required[i] });
    }

    // One order at a time, so two customers can never write to the same row.
    var lock = LockService.getScriptLock();
    lock.waitLock(8000);
    try {
      var cache = CacheService.getScriptCache();

      // A retry of an order that was already saved returns the same ID and adds nothing.
      var saved = cache.get('sub_' + data.submissionId);
      if (saved) return json_({ ok: true, orderId: saved, duplicate: true });

      var count = Number(cache.get('tel_' + data.phone) || 0);
      if (count >= 3) return json_({ ok: false, error: 'rate_limit' });

      var now = new Date();
      var orderId = 'GL-' + Utilities.formatDate(now, 'Africa/Algiers', 'yyyyMMdd') + '-' +
                    Utilities.getUuid().slice(0, 6).toUpperCase();

      var sheet = getSheet_();
      var row = sheet.getLastRow() + 1; // always below the last record
      if (row > sheet.getMaxRows()) sheet.insertRowsAfter(sheet.getMaxRows(), 100);

      var range = sheet.getRange(row, 1, 1, HEADERS.length);
      range.setNumberFormat('@'); // keeps the leading 0 of phone numbers
      sheet.getRange(row, 2).setNumberFormat('yyyy-mm-dd hh:mm:ss');
      range.setValues([[orderId, now, safe_(data.fullName), safe_(data.phone), safe_(data.email),
        safe_(data.wilaya), safe_(data.commune), safe_(data.address), safe_(data.product), 'New']]);
      SpreadsheetApp.flush(); // make sure it is written before we say "ok"

      cache.put('sub_' + data.submissionId, orderId, 21600);
      cache.put('tel_' + data.phone, String(count + 1), 600);
      return json_({ ok: true, orderId: orderId });
    } finally {
      lock.releaseLock();
    }
  } catch (err) {
    console.error(err);
    return json_({ ok: false, error: 'server' });
  }
}

function getSheet_() {
  var book = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = book.getSheetByName(SHEET_NAME) || book.insertSheet(SHEET_NAME);
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS);
    sheet.setFrozenRows(1);
    sheet.getRange(1, 1, 1, HEADERS.length).setFontWeight('bold').setBackground('#0F4C81').setFontColor('#FFFFFF');
  }
  return sheet;
}

// Stops customer text such as "=IMPORTXML(...)" from running as a formula.
function safe_(value) {
  var text = String(value || '').slice(0, 300);
  return /^[=+\-@]/.test(text) ? "'" + text : text;
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
