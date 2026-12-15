// Fiesta Fest payment server (Google Apps Script, bound to a Google Sheet).
// Script Properties: PAYSTACK_SECRET_KEY and SITE_URL. Never put the secret key in the website.
const PRICES = { 'early-bird': 50, 'regular': 80, 'vip-lounge': 200 }; // keep equal to app.js
const RATE = 0.10, MIN_WITHDRAW = 100;
const HEADERS = {
  Reps: ['code', 'name', 'momo', 'pin'],
  Sales: ['reference', 'date', 'name', 'phone', 'items', 'total', 'rep', 'commission', 'status', 'passId'],
  Withdrawals: ['date', 'code', 'momo', 'amount', 'status']
};

function setup() { // run once
  const ss = SpreadsheetApp.getActive();
  Object.keys(HEADERS).forEach(n => {
    const s = ss.getSheetByName(n) || ss.insertSheet(n);
    s.getRange('A:J').setNumberFormat('@');
    s.getRange(1, 1, 1, HEADERS[n].length).setValues([HEADERS[n]]);
  });
}
const prop = k => PropertiesService.getScriptProperties().getProperty(k);
const sheet = n => SpreadsheetApp.getActive().getSheetByName(n);
const rows = n => sheet(n).getDataRange().getDisplayValues().slice(1);
const clean = v => String(v || '').replace(/^[=+\-@]+/, '').slice(0, 80);
const money = n => Math.round(n * 100) / 100;

function doPost(e) {
  let out;
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(20000);
    const b = JSON.parse(e.postData.contents);
    if (b.event) out = b.event === 'charge.success' ? confirm(b.data.reference) : {}; // Paystack webhook
    else if (b.action === 'pay') out = pay(b);
    else if (b.action === 'verify') out = confirm(b.reference);
    else if (b.action === 'rep') out = rep(b);
    else throw new Error('Unknown request');
  } catch (err) {
    out = { error: err.message };
  } finally {
    lock.releaseLock();
  }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}

function paystack(path, body) {
  const options = { headers: { Authorization: 'Bearer ' + prop('PAYSTACK_SECRET_KEY') }, muteHttpExceptions: true };
  if (body) Object.assign(options, { method: 'post', contentType: 'application/json', payload: JSON.stringify(body) });
  const res = JSON.parse(UrlFetchApp.fetch('https://api.paystack.co/' + path, options).getContentText());
  if (!res.status) throw new Error(res.message || 'Paystack error');
  return res.data;
}

function pay(b) {
  let total = 0;
  const items = (b.items || []).map(i => {
    const qty = Math.floor(Number(i.qty));
    if (!PRICES[i.tierId] || qty < 1 || qty > 10) throw new Error('Invalid ticket');
    total += PRICES[i.tierId] * qty;
    return qty + 'x ' + i.tierId;
  });
  if (!total) throw new Error('Your cart is empty');
  const code = String(b.rep || '').toUpperCase();
  const valid = rows('Reps').some(r => r[0].toUpperCase() === code) ? code : '';
  const reference = 'FF-' + Utilities.getUuid().replace(/-/g, '').slice(0, 20);
  const data = paystack('transaction/initialize', {
    email: b.email, amount: total * 100, currency: 'GHS', reference: reference, callback_url: prop('SITE_URL')
  });
  sheet('Sales').appendRow([reference, new Date().toISOString(), clean(b.name), clean(b.phone), items.join(', '),
    String(total), valid, String(valid ? money(total * RATE) : 0), 'Pending', '']);
  return { url: data.authorization_url };
}

function confirm(reference) {
  const all = rows('Sales'), i = all.findIndex(r => r[0] === reference);
  if (i < 0) throw new Error('Order not found');
  const r = all[i];
  if (r[8] !== 'Paid') {
    const t = paystack('transaction/verify/' + encodeURIComponent(reference));
    if (t.status !== 'success' || t.currency !== 'GHS' || t.amount !== Number(r[5]) * 100) throw new Error('Payment not completed');
    r[9] = 'PASS-' + Utilities.getUuid().slice(0, 8).toUpperCase();
    sheet('Sales').getRange(i + 2, 9, 1, 2).setValues([['Paid', r[9]]]);
  }
  return { passId: r[9], name: r[2], items: r[4], total: Number(r[5]) };
}

function rep(b) {
  const code = String(b.code || '').toUpperCase(), cache = CacheService.getScriptCache();
  const fails = Number(cache.get(code) || 0);
  if (fails >= 5) throw new Error('Too many attempts. Try again in 15 minutes.');
  const r = rows('Reps').find(x => x[0].toUpperCase() === code);
  if (!r || !r[3] || r[3] !== String(b.pin)) {
    cache.put(code, String(fails + 1), 900);
    throw new Error('Wrong code or PIN');
  }
  const sales = rows('Sales').filter(s => s[6] === code && s[8] === 'Paid');
  const earned = sales.reduce((a, s) => a + Number(s[7]), 0);
  const taken = rows('Withdrawals').filter(w => w[1] === code && w[4] !== 'Rejected').reduce((a, w) => a + Number(w[3]), 0);
  let balance = money(earned - taken);
  if (b.withdraw) {
    if (balance < MIN_WITHDRAW) throw new Error('You need at least GHS ' + MIN_WITHDRAW);
    sheet('Withdrawals').appendRow([new Date().toISOString(), code, r[2], String(balance), 'Requested']);
    balance = 0;
  }
  return { name: r[1], code: code, sales: sales.length, earned: money(earned), balance: balance };
}

// Adds a "Fiesta Fest" menu to your Google Sheet (reload the sheet to see it).
function onOpen() {
  SpreadsheetApp.getUi().createMenu('Fiesta Fest').addItem('Add a rep', 'addRep').addToUi();
}
function addRep() {
  const ui = SpreadsheetApp.getUi();
  const ask = title => {
    const r = ui.prompt(title, ui.ButtonSet.OK_CANCEL);
    return r.getSelectedButton() === ui.Button.OK ? r.getResponseText().trim() : '';
  };
  const name = clean(ask("Rep's name"));
  const momo = name && ask("Rep's MoMo number");
  if (!momo) return;
  const taken = rows('Reps').map(r => r[0]);
  let code;
  do { code = 'FF-' + Utilities.getUuid().slice(0, 6).toUpperCase(); } while (taken.indexOf(code) > -1);
  const pin = String(parseInt(Utilities.getUuid().slice(0, 8), 16) % 900000 + 100000);
  sheet('Reps').appendRow([code, name, momo, pin]);
  ui.alert('Send this to ' + name + ':\nCode: ' + code + '\nPIN: ' + pin + '\nPortal: ' + prop('SITE_URL') + '#rep-portal');
}
