/** Ambroli family registration backend.
 * Existing membership spreadsheet is READ-ONLY.
 * Run setupRegistrationDatabase() once, then deploy this project as a Web App.
 */
const CONFIG = {
  existingSpreadsheetId: '1fhEiDP6cwxiARZxfD5r8ubcQSJOiur0KvrQdesWYQ7U',
  databaseProperty: 'AMC_FAMILY_REGISTRATION_SPREADSHEET_ID',
  allowedOrigin: 'https://pop90leo.github.io'
};

function setupRegistrationDatabase() {
  const props = PropertiesService.getScriptProperties();
  let id = props.getProperty(CONFIG.databaseProperty);
  let ss;
  if (id) {
    ss = SpreadsheetApp.openById(id);
  } else {
    ss = SpreadsheetApp.create('Ambroli Church – Family Registration');
    id = ss.getId();
    props.setProperty(CONFIG.databaseProperty, id);
  }
  ensureTab_(ss, 'FamilyGroups', [
    'Family ID', 'Family Name', 'Coordinator Name', 'Contact Number',
    'Address', 'Submitted At', 'Source', 'Verification Status', 'Verified By', 'Verified At'
  ]);
  ensureTab_(ss, 'FamilyMembers', [
    'Record ID', 'Family ID', 'Full Name', 'Relationship', 'Existing Church Member',
    'Deceased', 'Birthday', 'Wedding Anniversary', 'Memorial Date', 'Notes', 'Verification Status', 'Verified By', 'Verified At'
  ]);
  Logger.log('NEW REGISTRATION SPREADSHEET: ' + ss.getUrl());
  return ss.getUrl();
}

function doGet(e) {
  const p = (e && e.parameter) || {};
  if (p.action !== 'search') return jsonp_({ ok: true, message: 'Ambroli registration service is running.' }, p.callback);
  const q = normalize_(p.q || '');
  if (q.length < 2) return jsonp_({ ok: true, results: [] }, p.callback);
  const names = getMemberNames_().filter(n => normalize_(n).includes(q)).slice(0, 12);
  return jsonp_({ ok: true, results: names }, p.callback);
}

function doPost(e) {
  try {
    const payload = JSON.parse(String((e && e.parameter && e.parameter.payload) || '{}'));
    const result = saveRegistration_(payload);
    return HtmlService.createHtmlOutput(
      '<!doctype html><meta charset="utf-8"><script>' +
      'parent.postMessage(' + JSON.stringify({ type: 'AMC_REGISTRATION_RESULT', ok: true, result: result }) + ',' +
      JSON.stringify(CONFIG.allowedOrigin) + ');</script><p>Registration submitted.</p>'
    ).setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
  } catch (err) {
    const message = String(err && err.message || 'Registration could not be saved.');
    return HtmlService.createHtmlOutput(
      '<!doctype html><meta charset="utf-8"><script>' +
      'parent.postMessage(' + JSON.stringify({ type: 'AMC_REGISTRATION_RESULT', ok: false, message: message }) + ',' +
      JSON.stringify(CONFIG.allowedOrigin) + ');</script><p>Submission failed.</p>'
    ).setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
  }
}

function saveRegistration_(data) {
  if (!data || !String(data.familyName || '').trim()) throw new Error('Enter a family name.');
  const coordinator = canonicalMember_(data.coordinatorName);
  const people = Array.isArray(data.people) ? data.people : [];
  if (!people.length) throw new Error('Add at least one family member.');
  const validPeople = people.map(function (p) {
    const name = String(p.name || '').trim();
    if (!name) throw new Error('Every family member needs a name.');
    const deceased = p.deceased === true;
    const canonical = deceased ? name : canonicalMember_(name);
    return {
      name: canonical,
      relationship: String(p.relationship || 'Other').slice(0, 60),
      existing: !deceased,
      deceased: deceased,
      birthday: validDate_(p.birthday, 'Birthday'),
      anniversary: validDate_(p.anniversary, 'Wedding anniversary'),
      memorial: validDate_(p.memorial, 'Memorial date'),
      notes: String(p.notes || '').slice(0, 500)
    };
  });
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const id = PropertiesService.getScriptProperties().getProperty(CONFIG.databaseProperty);
    if (!id) throw new Error('Registration database is not initialized. Contact the administrator.');
    const ss = SpreadsheetApp.openById(id);
    const familyId = 'AMC-FAM-' + Utilities.getUuid().slice(0, 8).toUpperCase();
    ss.getSheetByName('FamilyGroups').appendRow([
      familyId, String(data.familyName).trim(), coordinator,
      String(data.phone || '').trim(), String(data.address || '').trim(),
      new Date(), 'GitHub Pages', 'PENDING', '', ''
    ]);
    const sh = ss.getSheetByName('FamilyMembers');
    validPeople.forEach(function (p) {
      sh.appendRow([
        'AMC-PER-' + Utilities.getUuid().slice(0, 8).toUpperCase(),
        familyId, p.name, p.relationship, p.existing, p.deceased,
        p.birthday, p.anniversary, p.memorial, p.notes, 'PENDING', '', ''
      ]);
    });
    return { familyId: familyId };
  } finally {
    lock.releaseLock();
  }
}

function getMemberNames_() {
  const ss = SpreadsheetApp.openById(CONFIG.existingSpreadsheetId); // READ ONLY
  const names = {};
  const directory = ss.getSheetByName('MemberDirectory');
  if (directory && directory.getLastRow() > 1) {
    directory.getRange(2, 2, directory.getLastRow() - 1, 1).getDisplayValues().forEach(function (r) {
      const n = String(r[0] || '').trim(); if (n) names[normalize_(n)] = n;
    });
  }
  const members = ss.getSheetByName('Members');
  if (members && members.getLastRow() > 1) {
    members.getRange(2, 1, members.getLastRow() - 1, 8).getDisplayValues().forEach(function (r) {
      if (String(r[3] || '').toUpperCase() === 'APPROVED' && String(r[1] || '').trim()) {
        const n = String(r[1]).trim(); names[normalize_(n)] = n;
      }
    });
  }
  return Object.keys(names).map(function (k) { return names[k]; }).sort();
}

function canonicalMember_(name) {
  const target = normalize_(name);
  if (!target) throw new Error('Select a church member from the suggestions.');
  const found = getMemberNames_().find(function (n) { return normalize_(n) === target; });
  if (!found) throw new Error('“' + name + '” is not in the approved church membership list. Select a suggested name.');
  return found;
}

function validDate_(value, label) {
  const v = String(value || '').trim();
  if (!v) return '';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) throw new Error(label + ' is invalid.');
  return v;
}
function normalize_(s) {
  return String(s || '').trim().toLowerCase().replace(/\s+/g, ' ');
}
function ensureTab_(ss, name, headers) {
  let sh = ss.getSheetByName(name);
  if (!sh) sh = ss.insertSheet(name);
  if (sh.getLastRow() === 0) {
    sh.getRange(1, 1, 1, headers.length).setValues([headers]);
  } else {
    const existing = sh.getRange(1, 1, 1, Math.max(sh.getLastColumn(), 1)).getDisplayValues()[0];
    headers.forEach(function (header) {
      if (existing.indexOf(header) === -1) {
        const col = sh.getLastColumn() + 1;
        sh.getRange(1, col).setValue(header);
        existing.push(header);
      }
    });
  }
  const statusCol = headers.indexOf('Verification Status') + 1;
  if (statusCol > 0 && sh.getLastRow() > 1) {
    const range = sh.getRange(2, statusCol, sh.getLastRow() - 1, 1);
    const values = range.getValues();
    let changed = false;
    values.forEach(function (row) {
      if (!String(row[0] || '').trim()) { row[0] = 'PENDING'; changed = true; }
    });
    if (changed) range.setValues(values);
  }
  sh.setFrozenRows(1);
  return sh;
}
function jsonp_(obj, callback) {
  const cb = String(callback || '');
  const safe = /^[A-Za-z_$][\\w$]{0,80}$/.test(cb) ? cb : '';
  const body = JSON.stringify(obj);
  return ContentService.createTextOutput(safe ? safe + '(' + body + ');' : body)
    .setMimeType(safe ? ContentService.MimeType.JAVASCRIPT : ContentService.MimeType.JSON);
}
