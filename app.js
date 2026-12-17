import { Store } from './store.js';
import { barChart, lineChart, showTip, hideTip } from './charts.js';
import { COURSES, CALENDAR_2027, PAYMENT_METHODS, PAYMENT_STATUSES, SECURED, DOC_STATUSES, amountInWords, canonicalCourse } from './catalog.js';
import { seedLists } from './seed.js';

// ---------- helpers ----------
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = (v) => Number(v) || 0;
const RM = (v) => 'RM ' + Math.round(num(v)).toLocaleString('en-MY');
const RMk = (v) => v >= 1e6 ? 'RM ' + (v / 1e6).toFixed(v % 1e6 ? 1 : 0) + 'm' : v >= 1000 ? 'RM ' + Math.round(v / 1000) + 'k' : 'RM ' + Math.round(v);
const pct = (a, b) => b ? Math.round((a / b) * 100) : 0;
const todayISO = () => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
const parseD = (s) => { const [y, m, d] = String(s).slice(0, 10).split('-').map(Number); return new Date(y, (m || 1) - 1, d || 1); };
const isoD = (d) => new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
const addDays = (s, n) => { const d = parseD(s); d.setDate(d.getDate() + n); return isoD(d); };
const daysFrom = (s) => Math.round((parseD(s) - parseD(todayISO())) / 864e5);
const fmtDate = (s) => s ? parseD(s).toLocaleDateString('en-MY', { day: 'numeric', month: 'short', year: 'numeric' }) : '';
const fmtShort = (s) => s ? parseD(s).toLocaleDateString('en-MY', { day: 'numeric', month: 'short' }) : '';
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const SERIES = ['var(--series-1)', 'var(--series-2)', 'var(--series-3)', 'var(--series-4)', '#ee7fac', '#008a17', '#6a4ce2', '#ec4647'];
const sum = (arr, f) => arr.reduce((a, x) => a + num(f === undefined ? x : typeof f === 'function' ? f(x) : x[f]), 0);
const relDay = (s) => { const n = daysFrom(s); return n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : n === -1 ? 'Yesterday' : n < 0 ? `${-n} days ago` : `In ${n} days`; };

function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.remove('hidden'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.add('hidden'), 2600); }
const pill = (text, tone) => `<span class="pill ${tone || ''}">${esc(text)}</span>`;
const toneFor = {
  status: { Confirmed: 'info', Tentative: 'warning', Postponed: 'serious', Completed: 'good', Cancelled: 'critical' },
  payment: { Paid: 'good', Partial: 'warning', Pending: 'serious', 'Not invoiced': '' },
  catering: { Confirmed: 'good', Requested: 'warning', 'Not arranged': 'serious', 'Not needed': '' },
  receipt: { Submitted: 'good', Pending: 'serious' },
};

// ---------- form schemas ----------
const opts = (kind, key = 'name') => () => Store.list(kind).map(r => r[key]).sort();
const STAGES = ['New', 'Contacted', 'Quotation sent', 'Negotiation', 'Won', 'Lost'];
const FIELDS = {
  intakes: [
    ['course', 'Course', 'select', opts('courses')], ['client', 'Client / company (or Public)'], ['start', 'Start date', 'date'], ['end', 'End date', 'date'],
    ['venue', 'Venue'], ['trainer', 'Trainer', 'select', opts('trainers')], ['pic', 'Person in charge', 'select', opts('staff')],
    ['capacity', 'Capacity (max pax)', 'number'], ['registered', 'Registered pax', 'number'], ['attended', 'Attended pax', 'number'],
    ['status', 'Class status', 'select', () => Object.keys(toneFor.status)], ['payment', 'Payment', 'select', () => Object.keys(toneFor.payment)],
    ['catering', 'Catering', 'select', () => Object.keys(toneFor.catering)], ['postponedTo', 'Postponed to (if any)', 'date'], ['notes', 'Notes', 'textarea'],
  ],
  salesLines: [
    ['year', 'Year', 'number'], ['month', 'Month (1–12)', 'number'], ['part', 'Part', 'select', () => ['A', 'B']], ['course', 'Course / item', 'select', opts('courses')],
    ['fee', 'Cost fee / pax (RM)', 'number'], ['planClasses', 'Planned classes', 'number'], ['planPax', 'Planned pax', 'number'], ['planSales', 'Planned sales (RM)', 'number'],
    ['actClasses', 'Actual classes', 'number'], ['actPax', 'Actual pax', 'number'], ['actSales', 'Actual sales (RM)', 'number'], ['notes', 'Notes', 'textarea'],
  ],
  targets: [['year', 'Year', 'number'], ['part', 'Part', 'select', () => ['A', 'B']], ['month', 'Month (1–12)', 'number'], ['amount', 'Target (RM)', 'number']],
  leads: [
    ['company', 'Company'], ['contact', 'Contact person'], ['phone', 'Phone'], ['email', 'Email'], ['course', 'Course interested', 'select', opts('courses')],
    ['pax', 'Est. pax', 'number'], ['value', 'Est. value (RM)', 'number'], ['stage', 'Status', 'select', () => STAGES], ['owner', 'Owner', 'select', opts('staff')],
    ['source', 'Lead source', 'select', () => ['Website', 'Referral', 'WhatsApp', 'HRD Corp portal', 'Repeat client', 'Event', 'Cold call', 'Other']],
    ['nextAction', 'Next follow-up', 'date'], ['notes', 'Notes', 'textarea'],
  ],
  reminders: [['title', 'Title / particulars'], ['type', 'Type', 'select', () => ['Meeting', 'Event', 'Monthly slides', 'Payment', 'Catering', 'Postponement', 'Other']], ['due', 'Date', 'date'], ['time', 'Time'], ['venue', 'Venue'], ['owner', 'PIC / for'], ['done', 'Done', 'checkbox'], ['notes', 'Notes', 'textarea']],
  pettycash: [['date', 'Date spent', 'date'], ['staff', 'Staff', 'select', opts('staff')], ['purpose', 'Purpose'], ['amount', 'Amount (RM)', 'number'], ['receipt', 'Receipt', 'select', () => ['Pending', 'Submitted']], ['notes', 'Notes', 'textarea']],
  staff: [['name', 'Name'], ['role', 'Role / department'], ['email', 'Login email'], ['phone', 'WhatsApp number (e.g. 60123456789)']],
  trainers: [['name', 'Name'], ['phone', 'Phone'], ['expertise', 'Expertise']],
  courses: [['code', 'Course code (used in ref. no.)'], ['name', 'Course name'], ['days', 'Duration (days)', 'number'], ['category', 'Category', 'select', () => ['Scaffolding', 'Safety & Health', 'Others']],
    ['fee', 'Fee / pax, non-HRDC (RM, excl. SST)', 'number'], ['feeHRDC', 'Fee / pax, HRDC (RM, excl. SST)', 'number'], ['hrdf', 'HRDF programme no.'],
    ['dosh', 'DOSH notification needed? (blank = yes for Scaffolding)', 'select', () => ['Yes', 'No']], ['ccd', 'CIDB CCD points? (blank = yes)', 'select', () => ['Yes', 'No']]],
  compliance: [
    ['doshNotified', 'DOSH notified on (date)', 'date'], ['doshStatus', 'DOSH', 'select', () => ['Not needed']], ['doshRef', 'DOSH ref. no.'],
    ['ccdStatus', 'CIDB CCD application', 'select', () => ['Not applied', 'Submitted', 'Approved', 'Rejected', 'Not needed']], ['ccdSubmitted', 'CCD applied on', 'date'],
    ['ccdApproved', 'CCD approved on', 'date'], ['ccdPoints', 'CCD points', 'number'], ['ccdRef', 'CCD ref. / programme no.'], ['pic', 'PIC', 'select', opts('staff')],
    ['notes', 'Notes', 'textarea'],
  ],
  subscriptions: [
    ['name', 'Service (e.g. Claude, ChatGPT, Brevo)'], ['plan', 'Plan'], ['amount', 'Amount per bill', 'number'], ['currency', 'Currency', 'select', () => ['RM', 'USD']],
    ['cycle', 'Billing cycle', 'select', () => ['Monthly', 'Quarterly', 'Yearly']], ['nextDue', 'Next payment date', 'date'], ['paidBy', 'Paid by (PIC)', 'select', opts('staff')],
    ['method', 'Paid with (e.g. company card)'], ['status', 'Status', 'select', () => ['Active', 'Cancelled']], ['notes', 'Notes', 'textarea'],
  ],
  subpayments: [
    ['name', 'Service', 'select', () => Store.list('subscriptions').map(s => s.name)], ['period', 'Bill date', 'date'], ['amount', 'Amount', 'number'], ['currency', 'Currency', 'select', () => ['RM', 'USD']],
    ['paidOn', 'Paid on', 'date'], ['paidBy', 'Paid by', 'select', opts('staff')], ['receipt', 'Receipt', 'select', () => ['Pending', 'Shared']], ['notes', 'Notes', 'textarea'],
  ],
  tasks: [
    ['title', 'Task'], ['assignee', 'Assigned to', 'select', opts('staff')], ['due', 'Due date', 'date'], ['priority', 'Priority', 'select', () => ['High', 'Normal', 'Low']],
    ['status', 'Status', 'select', () => TASK_STATUS], ['assignedBy', 'Assigned by', 'select', opts('staff')], ['notes', 'Notes', 'textarea'],
  ],
};
const TITLES = { intakes: 'class intake', salesLines: 'monthly sales line', targets: 'target', leads: 'lead', reminders: 'reminder / diary entry', pettycash: 'petty cash claim', staff: 'staff', trainers: 'trainer', courses: 'course', compliance: 'DOSH & CIDB record', subscriptions: 'subscription', subpayments: 'subscription payment', tasks: 'task' };
function openModal(title, html) { $('#modalTitle').textContent = title; $('#modalBody').innerHTML = html; $('#modal').classList.remove('hidden'); }
function closeModal() { $('#modal').classList.add('hidden'); }
$('#modal').addEventListener('click', (e) => { if (e.target.id === 'modal' || e.target.closest('[data-close]')) closeModal(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeModal(); });

function openForm(kind, rec = {}, defaults = {}) {
  const r = { ...defaults, ...rec };
  const fields = FIELDS[kind].map(([k, label, type = 'text', options]) => {
    const v = r[k] ?? '';
    const full = type === 'textarea' ? ' full' : '';
    if (type === 'select') {
      const list = [...new Set([...(options ? options() : []), ...(v ? [v] : [])])];
      return `<label class="${full}">${label}<select name="${k}"><option value=""></option>${list.map(o => `<option ${o == v ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select></label>`;
    }
    if (type === 'textarea') return `<label class="full">${label}<textarea name="${k}">${esc(v)}</textarea></label>`;
    if (type === 'checkbox') return `<label style="flex-direction:row;align-items:center;gap:8px"><input type="checkbox" name="${k}" ${v ? 'checked' : ''} style="width:auto">${label}</label>`;
    return `<label>${label}<input type="${type}" name="${k}" value="${esc(v)}" ${type === 'number' ? 'step="any"' : ''}></label>`;
  }).join('');
  openModal((rec.id ? 'Edit ' : 'Add ') + TITLES[kind], `<form id="recForm"><div class="form-grid">${fields}</div>
    <div class="form-actions"><div>${rec.id ? '<button type="button" class="btn danger" id="delBtn">Delete</button>' : ''}</div>
    <div style="display:flex;gap:8px"><button type="button" class="btn" data-close>Cancel</button><button class="btn primary">Save</button></div></div></form>`);
  $('#recForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const out = { ...r };
    FIELDS[kind].forEach(([k, , type]) => {
      const inp = e.target.elements[k];
      out[k] = type === 'checkbox' ? inp.checked : type === 'number' ? (inp.value === '' ? '' : Number(inp.value)) : inp.value.trim();
    });
    try { await Store.save(kind, out); closeModal(); toast('Saved'); } catch (err) { alertErr(err); }
  });
  $('#delBtn')?.addEventListener('click', async () => {
    if (!await ask('Delete this ' + TITLES[kind] + '?')) return;
    try { await Store.remove(kind, rec.id); closeModal(); toast('Deleted'); } catch (err) { alertErr(err); }
  });
}
// In-page confirm dialog (works inside installed apps and sandboxed previews)
function ask(msg) {
  return new Promise(res => {
    const d = document.createElement('div'); d.className = 'modal'; d.style.zIndex = 70;
    d.innerHTML = `<div class="modal-card" style="width:min(420px,100%)"><div style="padding:20px"><p style="margin:0 0 18px">${esc(msg)}</p><div style="display:flex;justify-content:flex-end;gap:8px"><button class="btn" data-a="0">Cancel</button><button class="btn primary" data-a="1">OK</button></div></div></div>`;
    d.onclick = (e) => { const b = e.target.closest('[data-a]'); if (b || e.target === d) { d.remove(); res(b?.dataset.a === '1'); } };
    document.body.appendChild(d); d.querySelector('[data-a="1"]').focus();
  });
}
const alertErr = (err) => { console.error(err); toast('Could not save: ' + (err.message || err)); };

// ---------- derived data ----------
const linesOf = (year, part) => Store.list('salesLines').filter(l => num(l.year) === num(year) && (!part || l.part === part));
const byMonth = (rows, field) => { const m = Array(12).fill(0); rows.forEach(r => { const i = num(r.month) - 1; if (i >= 0 && i < 12) m[i] += num(r[field]); }); return m; };
const actualByMonth = (year, part) => byMonth(linesOf(year, part), 'actSales');
const targetByMonth = (year, part) => byMonth(Store.list('targets').filter(t => num(t.year) === num(year) && (!part || t.part === part)), 'amount');
const targetTotal = (year, part) => sum(targetByMonth(year, part));
function lastMonthWithData(year) { const a = actualByMonth(year); let last = -1; a.forEach((v, i) => { if (v) last = i; }); const now = new Date(); return year === now.getFullYear() ? Math.max(last, now.getMonth() - 1) : year < now.getFullYear() ? 11 : last; }
function activeIntakes() { return Store.list('intakes').filter(i => !['Cancelled'].includes(i.status)); }
function upcomingIntakes(days = 60) { return activeIntakes().filter(i => i.status !== 'Postponed' && daysFrom(i.start) >= 0 && daysFrom(i.start) <= days).sort((a, b) => a.start.localeCompare(b.start)); }
function years() { const ys = new Set(Store.list('salesLines').map(s => num(s.year)).filter(Boolean)); Store.list('targets').forEach(t => num(t.year) && ys.add(num(t.year))); ys.add(new Date().getFullYear()); return [...ys].sort(); }

function payInfo(d) {
  const status = d.payStatus || '';
  const secured = SECURED.includes(status);
  const days = d.trainingStart ? daysFrom(d.trainingStart) : null;
  let level = 'ok';
  if (d.status === 'Cancelled') level = 'cancelled';
  else if (!status) level = 'unset';
  else if (!secured) level = days === null ? 'pending' : days <= 7 ? 'urgent' : days <= 14 ? 'warn' : 'pending';
  return { status, secured, days, level };
}
const proformas = () => Store.list('documents').filter(d => d.type === 'Proforma Invoice');

function autoReminders() {
  const out = [];
  const tdy = todayISO();
  for (const i of activeIntakes()) {
    if (['Completed', 'Postponed'].includes(i.status)) continue;
    const d = daysFrom(i.start);
    if (d < 0) continue;
    if (d <= 21) out.push({ auto: true, type: 'Postponement', due: addDays(i.start, -7), title: `Postpone decision deadline: ${i.course}`, detail: `Class ${fmtShort(i.start)} · ${i.registered || 0}/${i.capacity || '?'} pax · ${d < 7 ? 'past the 7-day cut-off' : 'last day to postpone is 7 days before class'}`, intake: i.id, owner: i.pic });
    if (i.catering !== 'Confirmed' && i.catering !== 'Not needed' && d <= 10) out.push({ auto: true, type: 'Catering', due: addDays(i.start, -5) < tdy ? tdy : addDays(i.start, -5), title: `Catering ${i.catering || 'not arranged'}: ${i.course}`, detail: `${i.registered || 0} pax · ${fmtShort(i.start)}`, intake: i.id, owner: i.pic });
  }
  for (const d of proformas()) {
    const p = payInfo(d);
    if (!['urgent', 'warn', 'unset'].includes(p.level) || (p.days !== null && p.days < -30)) continue;
    const due = p.days === null ? tdy : (addDays(d.trainingStart, -14) < tdy ? tdy : addDays(d.trainingStart, -14));
    out.push({ auto: true, type: 'Payment', due, title: `Payment ${p.status || 'not set'}: ${d.client}`, detail: `${d.course} · class ${fmtShort(d.trainingStart)} · ${RM(d.total)} · ${d.ref}`, doc: d.id, owner: d.preparedBy, level: p.level });
  }
  const pend = pendingReceiptsByStaff();
  for (const p of pend) if (p.oldest >= 3) out.push({ auto: true, type: 'Petty cash', due: tdy, title: `${p.staff}: ${p.count} receipt${p.count > 1 ? 's' : ''} not submitted`, detail: `${RM(p.amount)} · oldest ${p.oldest} days`, owner: p.staff, petty: true });
  return out;
}
// ---------- DOSH & CIDB CCD compliance ----------
const cpCourse = (name) => Store.list('courses').find(c => c.name === name) || COURSES.find(c => c.name === name) || {};
const doshApplies = (i) => { const c = cpCourse(i.course); return c.dosh ? c.dosh === 'Yes' : c.category === 'Scaffolding'; };
const ccdApplies = (i) => cpCourse(i.course).ccd !== 'No';
const cpRule = (k, def) => num(Store.setting(k, def)) || def;
const cpOf = (i) => Store.get('compliance', 'cp-' + i.id) || { id: 'cp-' + i.id, intake: i.id };
function cpInfo(i) {
  const c = cpOf(i);
  const out = { rec: c, dosh: null, ccd: null };
  if (doshApplies(i) && c.doshStatus !== 'Not needed') {
    const due = addDays(i.start, -cpRule('doshNotifyDays', 14));
    if (c.doshNotified) out.dosh = { label: 'Notified ' + fmtShort(c.doshNotified), tone: 'good', open: false };
    else {
      const left = daysFrom(due), past = daysFrom(i.start) < 0;
      out.dosh = { due, open: !past, label: past ? 'Not notified' : left < 0 ? 'Notify overdue' : 'Notify by ' + fmtShort(due), tone: left < 0 ? 'critical' : left <= 7 ? 'serious' : 'warning' };
    }
  }
  if (ccdApplies(i) && c.ccdStatus !== 'Not needed') {
    const st = c.ccdStatus || 'Not applied';
    const due = addDays(i.start, -cpRule('ccdApplyDays', 21));
    if (st === 'Not applied') {
      const left = daysFrom(due), past = daysFrom(i.start) < 0;
      out.ccd = { due, open: !past, label: past ? 'Not applied' : left < 0 ? 'Apply overdue' : 'Apply by ' + fmtShort(due), tone: left < 0 ? 'critical' : left <= 7 ? 'serious' : 'warning' };
    } else out.ccd = { label: st + (st === 'Approved' && c.ccdPoints ? ` · ${c.ccdPoints} pts` : ''), tone: { Submitted: 'info', Approved: 'good', Rejected: 'critical' }[st], open: false };
  }
  return out;
}
const cpIntakes = () => Store.list('intakes').filter(i => !['Cancelled', 'Postponed'].includes(i.status) && i.start && (doshApplies(i) || ccdApplies(i)));
function cpReminders() {
  const out = [];
  for (const i of cpIntakes()) {
    const x = cpInfo(i), where = `Class ${fmtShort(i.start)} · ${i.registered || 0} pax`;
    if (x.dosh?.open && daysFrom(x.dosh.due) <= 14) out.push({ auto: true, type: 'DOSH', due: x.dosh.due, title: `Notify DOSH: ${i.course}`, detail: where, cp: i.id, owner: x.rec.pic || i.pic });
    if (x.ccd?.open && daysFrom(x.ccd.due) <= 14) out.push({ auto: true, type: 'CIDB CCD', due: x.ccd.due, title: `Apply CIDB CCD points: ${i.course}`, detail: where, cp: i.id, owner: x.rec.pic || i.pic });
  }
  return out;
}
function openCompliance(intakeId) {
  const i = Store.get('intakes', intakeId); if (!i) return;
  openForm('compliance', cpOf(i));
  $('#modalTitle').textContent = `DOSH & CIDB: ${i.course} (${fmtShort(i.start)})`;
}
document.addEventListener('click', (e) => { const b = e.target.closest('[data-cp]'); if (b) openCompliance(b.dataset.cp); });

// ---------- subscriptions ----------
const addCycle = (s, cycle) => { const d = parseD(s); if (cycle === 'Yearly') d.setFullYear(d.getFullYear() + 1); else if (cycle === 'Quarterly') d.setMonth(d.getMonth() + 3); else d.setMonth(d.getMonth() + 1); return isoD(d); };
const money = (amt, cur) => `${cur || 'RM'} ${num(amt).toLocaleString('en-MY', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const activeSubs = () => Store.list('subscriptions').filter(s => s.status !== 'Cancelled');
const subReceiptsPending = () => Store.list('subpayments').filter(p => p.receipt !== 'Shared');
function subReminders() {
  const out = [], tdy = todayISO();
  for (const s of activeSubs()) if (s.nextDue && daysFrom(s.nextDue) <= 7)
    out.push({ auto: true, type: 'Subscription', due: s.nextDue, title: `Pay ${s.name}${s.plan ? ' (' + s.plan + ')' : ''}`, detail: `${money(s.amount, s.currency)} · ${s.cycle || 'Monthly'}`, sub: s.id, owner: s.paidBy });
  for (const p of subReceiptsPending()) if (-daysFrom(p.paidOn) >= 2)
    out.push({ auto: true, type: 'Receipt', due: tdy, title: `Share receipt: ${p.name}`, detail: `Paid ${fmtShort(p.paidOn)} · ${money(p.amount, p.currency)}`, subpay: p.id, owner: p.paidBy });
  return out;
}
async function markSubPaid(id) {
  const s = Store.get('subscriptions', id); if (!s) return;
  const due = s.nextDue || todayISO();
  await Store.save('subpayments', { sub: s.id, name: s.name, period: due, amount: s.amount, currency: s.currency, paidOn: todayISO(), paidBy: s.paidBy || myStaff()?.name || '', receipt: 'Pending' });
  await Store.save('subscriptions', { ...s, nextDue: addCycle(due, s.cycle) });
  toast(`${s.name} marked paid. Next due ${fmtDate(addCycle(due, s.cycle))}`);
}
document.addEventListener('click', async (e) => {
  const p = e.target.closest('[data-subpaid]'); if (p) { markSubPaid(p.dataset.subpaid).catch(alertErr); return; }
  const r = e.target.closest('[data-subrcpt]'); if (r) { const x = Store.get('subpayments', r.dataset.subrcpt); if (x) { await Store.save('subpayments', { ...x, receipt: 'Shared', sharedOn: todayISO() }).catch(alertErr); toast('Receipt marked as shared'); } }
});

// ---------- tasks ----------
const TASK_STATUS = ['To do', 'In progress', 'Done'];
const openTasks = () => Store.list('tasks').filter(t => t.status !== 'Done');
document.addEventListener('click', async (e) => {
  const b = e.target.closest('[data-tdone]'); if (!b) return;
  const t = Store.get('tasks', b.dataset.tdone); if (t) { await Store.save('tasks', { ...t, status: 'Done', doneOn: todayISO() }).catch(alertErr); toast('Task done 👍'); }
});
function allReminders() {
  const manual = Store.list('reminders').filter(r => !r.done).map(r => ({ ...r, detail: [r.time, r.venue, r.notes].filter(Boolean).join(' · ') }));
  return [...manual, ...autoReminders(), ...cpReminders(), ...subReminders()].sort((a, b) => String(a.due).localeCompare(String(b.due)));
}
function pendingReceiptsByStaff() {
  const m = {};
  for (const c of Store.list('pettycash').filter(c => c.receipt !== 'Submitted')) {
    const p = m[c.staff] ||= { staff: c.staff, count: 0, amount: 0, oldest: 0, items: [] };
    p.count++; p.amount += num(c.amount); p.oldest = Math.max(p.oldest, -daysFrom(c.date)); p.items.push(c);
  }
  return Object.values(m).sort((a, b) => b.oldest - a.oldest);
}

// ---------- views ----------
const VIEWS = {};
let state = { year: new Date().getFullYear(), calMonth: todayISO().slice(0, 7), trainer: '', owner: '', intakeFilter: 'upcoming', docType: 'Quotation' };
const kpi = (label, value, sub = '', extra = '') => `<div class="card kpi">${extra}<div class="label">${label}</div><div class="value">${value}</div><div class="sub">${sub}</div></div>`;
const delta = (a, b, unit = '%') => { if (!b) return ''; const d = Math.round(((a - b) / b) * 100); return `<span class="${d >= 0 ? 'delta-up' : 'delta-down'}">${d >= 0 ? '▲' : '▼'} ${Math.abs(d)}${unit}</span>`; };

function paxCell(i, field) {
  return `<span class="pax"><button data-pax="${i.id}" data-f="${field}" data-d="-1" aria-label="minus">−</button><b>${num(i[field])}</b><button data-pax="${i.id}" data-f="${field}" data-d="1" aria-label="plus">+</button></span>`;
}
async function bumpPax(id, field, d) {
  const i = Store.get('intakes', id); if (!i) return;
  const v = Math.max(0, num(i[field]) + d);
  if (field === 'registered' && i.capacity && v > num(i.capacity) && !await ask('This exceeds the class capacity. Continue?')) return;
  await Store.save('intakes', { ...i, [field]: v });
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-pax]'); if (b) { e.stopPropagation(); bumpPax(b.dataset.pax, b.dataset.f, Number(b.dataset.d)).catch(alertErr); return; }
  const ed = e.target.closest('[data-edit]'); if (ed) { const [kind, id] = ed.dataset.edit.split(':'); openForm(kind, Store.get(kind, id)); return; }
  const add = e.target.closest('[data-add]'); if (add) { openForm(add.dataset.add, {}, JSON.parse(add.dataset.def || '{}')); }
});

function intakeRow(i, cols = 'full') {
  const fill = pct(i.registered, i.capacity);
  return `<tr>
    <td>${fmtShort(i.start)}${i.end && i.end !== i.start ? ' – ' + fmtShort(i.end) : ''}<div class="small muted">${relDay(i.start)}</div></td>
    <td><b>${esc(i.course)}</b><div class="small muted">${esc(i.client || '')}</div></td>
    <td>${esc(i.trainer || '')}</td>
    <td>${paxCell(i, 'registered')}</td>
    ${cols === 'full' ? `<td>${paxCell(i, 'attended')}</td>` : ''}
    <td><div style="display:flex;align-items:center;gap:8px"><div class="bar"><span style="width:${Math.min(100, fill)}%"></span></div><span class="small">${num(i.registered)}/${num(i.capacity) || '?'}</span></div></td>
    <td>${pill(i.status || '—', toneFor.status[i.status])}</td>
    ${cols === 'full' ? `<td>${pill(i.payment || '—', toneFor.payment[i.payment])}</td><td>${pill(i.catering || '—', toneFor.catering[i.catering])}</td>` : ''}
    <td><button class="btn sm" data-edit="intakes:${i.id}">Edit</button></td></tr>`;
}

VIEWS.overview = {
  title: 'Overview',
  render(v) {
    const y = new Date().getFullYear(), m = lastMonthWithData(y);
    const act = actualByMonth(y), tgtM = targetByMonth(y);
    const ytd = sum(act), tgt = targetTotal(y);
    const lastAct = actualByMonth(y - 1), lastYtd = sum(lastAct.slice(0, m + 1));
    const tgtToDate = sum(tgtM.slice(0, m + 1));
    const yearIntakes = Store.list('intakes').filter(i => String(i.start).startsWith(y) && i.status === 'Completed');
    const reg = sum(yearIntakes, 'registered'), att = sum(yearIntakes, 'attended');
    const up = upcomingIntakes(30);
    const upReg = sum(up, 'registered'), upCap = sum(up, 'capacity');
    const openLeads = Store.list('leads').filter(l => !['Won', 'Lost'].includes(l.stage));
    const rems = allReminders().filter(r => daysFrom(r.due) <= 7);
    const pend = pendingReceiptsByStaff();
    const payAlerts = proformas().map(payInfo).filter(p => p.level === 'urgent' || p.level === 'warn');
    v.innerHTML = `
      <div class="grid kpis">
        ${kpi(`Sales ${y} (Part A + B)`, RM(ytd), `${pct(ytd, tgt)}% of ${RMk(tgt)} KPI · ${pct(ytd, tgtToDate)}% of target to date${lastYtd ? ' · ' + delta(ytd, lastYtd) + ' vs ' + (y - 1) : ''}`)}
        ${kpi(`Registered vs attended ${y}`, `${reg.toLocaleString()} / ${att.toLocaleString()}`, `${pct(att, reg)}% attendance across ${yearIntakes.length} completed classes`)}
        ${kpi('<span class="live-dot"></span>Live pax, next 30 days', upReg.toLocaleString(), `${up.length} classes · ${pct(upReg, upCap)}% of ${upCap} seats filled`)}
        ${kpi('Payments to chase', payAlerts.length, `${payAlerts.filter(p => p.level === 'urgent').length} urgent (class within 7 days)`)}
        ${kpi('Open CRM leads', openLeads.length, `${RM(sum(openLeads, 'value'))} pipeline value`)}
        ${kpi('Reminders due ≤ 7 days', rems.length, `${rems.filter(r => daysFrom(r.due) < 0).length} overdue`)}
        ${kpi('Petty cash receipts pending', sum(pend, 'count'), `${RM(sum(pend, 'amount'))} from ${pend.length} staff`)}
      </div>
      <div class="grid two">
        <div class="card"><header><div><h3>Monthly sales vs target, ${y}</h3><p>Part A + Part B actual sales against the monthly KPI target</p></div><a href="#sales" class="btn sm">Sales details</a></header><div id="ovSales"></div></div>
        <div class="card"><header><div><h3>Reminders this week</h3><p>Class, payment, catering, receipt alerts and diary</p></div><a href="#reminders" class="btn sm">All reminders</a></header>
          ${rems.length ? rems.slice(0, 8).map(remRow).join('') : '<div class="empty">Nothing due this week</div>'}</div>
      </div>
      <div class="card"><header><div><h3><span class="live-dot"></span>Upcoming classes and live pax</h3><p>Tap + or − to update registrations. Everyone sees the change straight away.</p></div><a href="#intakes" class="btn sm">All intakes</a></header>
        <div class="table-wrap"><table><thead><tr><th>Date</th><th>Course</th><th>Trainer</th><th>Registered</th><th>Seats filled</th><th>Status</th><th></th></tr></thead>
        <tbody>${up.slice(0, 10).map(i => intakeRow(i, 'short')).join('') || '<tr><td colspan="7" class="empty">No classes in the next 30 days</td></tr>'}</tbody></table></div></div>`;
    barChart($('#ovSales'), { labels: MONTHS, series: [
      { name: 'Actual sales', values: act.map((x, i) => i <= m ? x : null), color: SERIES[0] },
      { name: 'Monthly target', values: tgtM.map(x => x || null), type: 'line', dash: true },
    ], fmt: RM, axisFmt: RMk });
  },
};

function remRow(r) {
  const d = daysFrom(r.due);
  const tone = r.level === 'urgent' || d < 0 ? 'critical' : d <= 2 ? 'serious' : d <= 7 ? 'warning' : 'info';
  const action = r.auto ? (r.intake ? `<button class="btn sm" data-edit="intakes:${r.intake}">Update class</button>` : r.doc ? `<button class="btn sm" data-pay="${r.doc}">Update payment</button>` : r.petty ? '<a class="btn sm" href="#pettycash">View</a>' : r.cp ? `<button class="btn sm" data-cp="${r.cp}">Update</button>` : r.sub ? `<button class="btn sm" data-subpaid="${r.sub}">Mark paid</button>` : r.subpay ? `<button class="btn sm" data-subrcpt="${r.subpay}">Receipt shared</button>` : '')
    : `<button class="btn sm" data-done="${r.id}">Mark done</button>`;
  return `<div class="rem"><div class="when"><b>${fmtShort(r.due)}</b><br>${relDay(r.due)}</div>
    <div class="body"><b>${esc(r.title)}</b><span>${pill(r.type, tone)} ${esc(r.detail || '')}${r.owner ? ' · ' + esc(r.owner) : ''}</span></div>${action}</div>`;
}
document.addEventListener('click', async (e) => {
  const b = e.target.closest('[data-done]'); if (!b) return;
  const r = Store.get('reminders', b.dataset.done); if (r) { await Store.save('reminders', { ...r, done: true }).catch(alertErr); toast('Marked done'); }
});

VIEWS.reminders = {
  title: 'Reminders',
  actions: `<button class="btn" id="genMonthly">Add next month's slides &amp; meeting</button><button class="btn primary" data-add="reminders" data-def='{"type":"Meeting"}'>+ Reminder</button>`,
  render(v) {
    const all = allReminders();
    const groups = [['Overdue', r => daysFrom(r.due) < 0], ['Today', r => daysFrom(r.due) === 0], ['Next 7 days', r => daysFrom(r.due) > 0 && daysFrom(r.due) <= 7], ['Later', r => daysFrom(r.due) > 7 && daysFrom(r.due) <= 60]];
    const done = Store.list('reminders').filter(r => r.done).sort((a, b) => b.due.localeCompare(a.due)).slice(0, 10);
    v.innerHTML = `<div class="card small muted">Automatic rules: <b>postponement</b> must be decided at least 7 days before class (shown 3 weeks ahead), <b>payment</b> chased 3 days before class and after completion, <b>catering</b> confirmed 5 days before class, <b>petty cash</b> receipts flagged after 3 days. Manual reminders cover monthly slides, meetings and anything else.</div>
      ${groups.map(([name, f]) => { const list = all.filter(f); return `<div class="card"><header><h3>${name} <span class="muted">(${list.length})</span></h3></header>${list.map(remRow).join('') || '<div class="empty">Nothing here</div>'}</div>`; }).join('')}
      <div class="card"><header><h3>Recently done</h3></header>${done.map(r => `<div class="rem"><div class="when">${fmtShort(r.due)}</div><div class="body"><b>${esc(r.title)}</b><span>${esc(r.type)}</span></div><button class="btn sm" data-edit="reminders:${r.id}">Edit</button></div>`).join('') || '<div class="empty">None yet</div>'}</div>`;
  },
  mount() {
    $('#genMonthly')?.addEventListener('click', async () => {
      const d = new Date(); const first = new Date(d.getFullYear(), d.getMonth() + 1, 1); const last = new Date(d.getFullYear(), d.getMonth() + 2, 0);
      const label = first.toLocaleDateString('en-MY', { month: 'long', year: 'numeric' });
      const slides = isoD(new Date(last.getFullYear(), last.getMonth(), last.getDate() - 2));
      const meet = isoD(new Date(first.getFullYear(), first.getMonth(), 5));
      const exists = (t, due) => Store.list('reminders').some(r => r.type === t && r.due.slice(0, 7) === due.slice(0, 7));
      const add = [];
      if (!exists('Monthly slides', slides)) add.push({ title: `Submit monthly slides (${label})`, type: 'Monthly slides', due: slides, owner: 'All staff', done: false, notes: '' });
      if (!exists('Meeting', meet)) add.push({ title: `Monthly management meeting (${label})`, type: 'Meeting', due: meet, owner: 'All staff', done: false, notes: '' });
      if (add.length) { await Store.saveMany('reminders', add); toast(`Added ${add.length} reminder(s) for ${label}`); } else toast(`${label} reminders already exist`);
    });
  },
};

VIEWS.intakes = {
  title: 'Intakes & live pax',
  actions: `<button class="btn primary" data-add="intakes" data-def='{"status":"Confirmed","payment":"Pending","catering":"Not arranged","capacity":25,"registered":0,"attended":0}'>+ Class intake</button>`,
  render(v) {
    const f = state.intakeFilter;
    let list = Store.list('intakes').slice();
    if (f === 'upcoming') list = list.filter(i => daysFrom(i.start) >= 0).sort((a, b) => a.start.localeCompare(b.start));
    else if (f === 'past') list = list.filter(i => daysFrom(i.start) < 0).sort((a, b) => b.start.localeCompare(a.start));
    else list.sort((a, b) => b.start.localeCompare(a.start));
    if (state.course) list = list.filter(i => i.course === state.course);
    const y = new Date().getFullYear();
    const done = Store.list('intakes').filter(i => i.status === 'Completed' && String(i.start).startsWith(y));
    const up = upcomingIntakes(90);
    // last 12 months registered vs attended
    const labels = [], regV = [], attV = [];
    const now = new Date();
    for (let k = 11; k >= 0; k--) {
      const d = new Date(now.getFullYear(), now.getMonth() - k, 1); const key = isoD(d).slice(0, 7);
      const inM = Store.list('intakes').filter(i => String(i.start).startsWith(key) && i.status !== 'Cancelled');
      labels.push(MONTHS[d.getMonth()] + (d.getMonth() === 0 || k === 11 ? ' ' + String(d.getFullYear()).slice(2) : ''));
      regV.push(sum(inM, 'registered')); attV.push(sum(inM.filter(i => i.status === 'Completed'), 'attended'));
    }
    v.innerHTML = `
      <div class="grid kpis">
        ${kpi(`Total registered ${y}`, sum(done, 'registered').toLocaleString(), `${done.length} completed classes`)}
        ${kpi(`Total attended ${y}`, sum(done, 'attended').toLocaleString(), `${pct(sum(done, 'attended'), sum(done, 'registered'))}% attendance rate`)}
        ${kpi('<span class="live-dot"></span>Live intake, next 90 days', sum(up, 'registered').toLocaleString() + ' pax', `${up.length} classes · ${sum(up, 'capacity') - sum(up, 'registered')} seats still open`)}
        ${kpi('Postponed classes', Store.list('intakes').filter(i => i.status === 'Postponed').length, 'Check new dates in the schedule')}
      </div>
      <div class="card"><header><div><h3>Registered vs attended, last 12 months</h3><p>Attended counts only completed classes</p></div></header><div id="raChart"></div></div>
      <div class="card"><header><div class="filters">
          <div class="seg">${['upcoming', 'past', 'all'].map(k => `<button data-if="${k}" class="${f === k ? 'on' : ''}">${k[0].toUpperCase() + k.slice(1)}</button>`).join('')}</div>
          <label>Course<select id="courseF"><option value="">All courses</option>${Store.list('courses').map(c => `<option ${state.course === c.name ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label>
        </div><button class="btn sm" id="csvIntakes">Export to Excel (CSV)</button></header>
        <div class="table-wrap"><table><thead><tr><th>Date</th><th>Course</th><th>Trainer</th><th>Registered</th><th>Attended</th><th>Seats filled</th><th>Status</th><th>Payment</th><th>Catering</th><th></th></tr></thead>
        <tbody>${list.slice(0, 200).map(i => intakeRow(i)).join('') || '<tr><td colspan="10" class="empty">No classes</td></tr>'}</tbody></table></div></div>`;
    barChart($('#raChart'), { labels, series: [{ name: 'Registered', values: regV, color: SERIES[0] }, { name: 'Attended', values: attV, color: SERIES[1] }], height: 240 });
  },
  mount(v) {
    $$('[data-if]', v).forEach(b => b.onclick = () => { state.intakeFilter = b.dataset.if; render(); });
    $('#courseF').onchange = (e) => { state.course = e.target.value; render(); };
    $('#csvIntakes').onclick = () => downloadCSV('intakes.csv', Store.list('intakes'), FIELDS.intakes.map(f => f[0]));
  },
};

VIEWS.schedule = {
  title: 'Trainer schedule',
  actions: `<button class="btn primary" data-add="intakes" data-def='{"status":"Confirmed","payment":"Pending","catering":"Not arranged","capacity":25,"registered":0,"attended":0}'>+ Class</button>`,
  render(v) {
    const [Y, M] = state.calMonth.split('-').map(Number);
    const first = new Date(Y, M - 1, 1), last = new Date(Y, M, 0);
    const startGrid = new Date(first); startGrid.setDate(1 - ((first.getDay() + 6) % 7));
    const trainers = Store.list('trainers').map(t => t.name);
    const colorOf = (name) => trainers.includes(name) ? SERIES[trainers.indexOf(name) % SERIES.length] : '#7b8494';
    let ints = Store.list('intakes').filter(i => i.status !== 'Cancelled' && (!state.trainer || i.trainer === state.trainer));
    // clash detection: same trainer, overlapping dates, both active
    const active = Store.list('intakes').filter(i => !['Cancelled', 'Postponed'].includes(i.status));
    const clash = new Set();
    for (let a = 0; a < active.length; a++) for (let b = a + 1; b < active.length; b++) {
      const x = active[a], y = active[b];
      if (x.trainer && x.trainer === y.trainer && x.start <= (y.end || y.start) && y.start <= (x.end || x.start)) { clash.add(x.id); clash.add(y.id); }
    }
    const tdy = todayISO();
    let cells = '';
    for (let k = 0; k < 42; k++) {
      const d = new Date(startGrid); d.setDate(startGrid.getDate() + k);
      if (k >= 35 && d > last) break;
      const key = isoD(d);
      const evs = ints.filter(i => key >= i.start && key <= (i.end || i.start));
      cells += `<div class="day ${d.getMonth() !== M - 1 ? 'out' : ''} ${key === tdy ? 'today' : ''}"><span class="dnum">${d.getDate()}</span>${evs.map(i => `<div class="ev ${clash.has(i.id) ? 'clash' : ''} ${i.status === 'Postponed' ? 'postponed' : ''}" style="background:${colorOf(i.trainer)}" data-edit="intakes:${i.id}" data-tip="${esc(`<b>${i.course}</b>${i.trainer || 'No trainer'} · ${i.venue || ''}<br>${i.registered || 0}/${i.capacity || '?'} pax · ${i.status}${clash.has(i.id) ? '<br>⚠ Trainer double-booked' : ''}`)}">${esc(i.trainer ? i.trainer.split(' ').slice(-1)[0] + ': ' : '')}${esc(i.course)}</div>`).join('')}</div>`;
    }
    const monthInts = Store.list('intakes').filter(i => i.status !== 'Cancelled' && i.status !== 'Postponed' && (i.start.startsWith(state.calMonth) || (i.end || '').startsWith(state.calMonth)));
    const load = trainers.map(t => { const l = monthInts.filter(i => i.trainer === t); return { t, classes: l.length, days: sum(l, i => Math.round((parseD(i.end || i.start) - parseD(i.start)) / 864e5) + 1), pax: sum(l, 'registered') }; });
    v.innerHTML = `
      <div class="card"><header>
        <div class="filters"><button class="btn" id="calPrev">‹</button><h3 style="min-width:150px;text-align:center">${first.toLocaleDateString('en-MY', { month: 'long', year: 'numeric' })}</h3><button class="btn" id="calNext">›</button><button class="btn sm" id="calToday">Today</button>
          <label>Trainer<select id="trF"><option value="">All trainers</option>${trainers.map(t => `<option ${state.trainer === t ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label></div>
        <div class="legend">${trainers.map(t => `<span><i style="background:${colorOf(t)}"></i>${esc(t)}</span>`).join('')}<span><i style="background:#7b8494"></i>No trainer yet</span></div></header>
        ${clash.size ? `<p>${pill(`${clash.size} classes have a trainer double-booked (red outline)`, 'critical')}</p>` : ''}
        <div class="cal">${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(d => `<div class="dow">${d}</div>`).join('')}${cells}</div></div>
      <div class="card"><header><h3>Trainer load this month</h3><button class="btn sm" id="csvSched">Export month to Excel (CSV)</button></header>
        <div class="table-wrap"><table><thead><tr><th>Trainer</th><th class="num">Classes</th><th class="num">Training days</th><th class="num">Registered pax</th></tr></thead>
        <tbody>${load.map(l => `<tr><td>${esc(l.t)}</td><td class="num">${l.classes}</td><td class="num">${l.days}</td><td class="num">${l.pax}</td></tr>`).join('')}</tbody></table></div></div>`;
  },
  mount(v) {
    const shift = (n) => { const [Y, M] = state.calMonth.split('-').map(Number); state.calMonth = isoD(new Date(Y, M - 1 + n, 1)).slice(0, 7); render(); };
    $('#calPrev').onclick = () => shift(-1); $('#calNext').onclick = () => shift(1);
    $('#calToday').onclick = () => { state.calMonth = todayISO().slice(0, 7); render(); };
    $('#trF').onchange = (e) => { state.trainer = e.target.value; render(); };
    $('#csvSched').onclick = () => downloadCSV(`schedule-${state.calMonth}.csv`, Store.list('intakes').filter(i => i.start.startsWith(state.calMonth)).sort((a, b) => a.start.localeCompare(b.start)), ['start', 'end', 'course', 'trainer', 'venue', 'client', 'registered', 'capacity', 'status']);
    $$('.ev[data-tip]', v).forEach(e => { e.onmousemove = (ev) => showTip(ev, e.dataset.tip); e.onmouseleave = hideTip; });
  },
};

VIEWS.sales = {
  title: 'Sales vs target',
  actions: `<button class="btn" id="setTargets">Set targets</button><button class="btn primary" data-add="salesLines">+ Sales line</button>`,
  render(v) {
    const y = state.year, ys = years(), part = state.part || '';
    const m = lastMonthWithData(y);
    const act = actualByMonth(y, part), tgtM = targetByMonth(y, part);
    const tot = sum(act), tgt = sum(tgtM), tgtToDate = sum(tgtM.slice(0, m + 1));
    const prevAct = actualByMonth(y - 1, part), prevSame = sum(prevAct.slice(0, m + 1));
    const A = sum(actualByMonth(y, 'A')), B = sum(actualByMonth(y, 'B')), tA = targetTotal(y, 'A'), tB = targetTotal(y, 'B');
    const linesA = linesOf(y, 'A'), linesB = linesOf(y, 'B');
    const courseRows = [...new Set(linesA.map(l => l.course))].map(c => { const l = linesA.filter(x => x.course === c); return { c, planPax: sum(l, 'planPax'), actPax: sum(l, 'actPax'), plan: sum(l, 'planSales'), act: sum(l, 'actSales'), cls: sum(l, 'actClasses'), prev: sum(linesOf(y - 1, 'A').filter(x => x.course === c), 'actSales') }; }).sort((a, b) => b.act - a.act);
    const bRows = [...new Set(linesB.map(l => l.course))].map(c => { const l = linesB.filter(x => x.course === c); return { c, pax: sum(l, 'actPax'), act: sum(l, 'actSales') }; }).sort((a, b) => b.act - a.act);
    const q = [0, 1, 2, 3].map(k => ({ t: sum(tgtM.slice(k * 3, k * 3 + 3)), a: sum(act.slice(k * 3, k * 3 + 3)) }));
    const yearRows = ys.map(yy => ({ yy, a: sum(actualByMonth(yy, part)), t: targetTotal(yy, part) }));
    const monthLines = Store.list('salesLines').filter(l => num(l.year) === y && num(l.month) === num(state.salesMonth || m + 1) && (!part || l.part === part));
    v.innerHTML = `
      <div class="filters"><div class="seg">${ys.map(yy => `<button data-y="${yy}" class="${yy === y ? 'on' : ''}">${yy}</button>`).join('')}</div>
        <div class="seg">${[['', 'Part A + B'], ['A', 'Part A (public courses)'], ['B', 'Part B (MAIWP & others)']].map(([k, l]) => `<button data-part="${k}" class="${part === k ? 'on' : ''}">${l}</button>`).join('')}</div></div>
      <div class="grid kpis">
        ${kpi(`Achieved ${y}`, RM(tot), `${pct(tot, tgt)}% of ${RM(tgt)} target${prevSame ? ' · ' + delta(tot, prevSame) + ' vs ' + (y - 1) + ' same months' : ''}`)}
        ${kpi('Target to date', pct(tot, tgtToDate) + '%', `${RM(tot)} of ${RM(tgtToDate)} (Jan–${MONTHS[Math.max(0, m)]})`)}
        ${kpi('Part A', pct(A, tA) + '%', `${RM(A)} of ${RM(tA)}`)}
        ${kpi('Part B', pct(B, tB) + '%', `${RM(B)} of ${RM(tB)}`)}
        ${kpi('Pax trained', sum(linesOf(y, part), 'actPax').toLocaleString(), `${sum(linesOf(y, part), 'actClasses')} classes run`)}
      </div>
      <div class="grid two">
        <div class="card"><header><div><h3>Monthly sales vs target, ${y}</h3><p>Dashed line is the monthly target</p></div></header><div id="mChart"></div></div>
        <div class="card"><header><div><h3>Year-on-year cumulative sales</h3><p>Running total from January, each year</p></div></header><div id="yoyChart"></div></div>
      </div>
      <div class="grid two">
        <div class="card"><header><h3>Quarterly achievement ${y}</h3></header><div class="table-wrap"><table><thead><tr><th>Quarter</th><th class="num">Target</th><th class="num">Achieved</th><th>%</th></tr></thead>
          <tbody>${q.map((r, k) => `<tr><td>Q${k + 1}</td><td class="num">${RM(r.t)}</td><td class="num">${RM(r.a)}</td><td><div style="display:flex;gap:8px;align-items:center"><div class="bar"><span style="width:${Math.min(100, pct(r.a, r.t))}%"></span></div>${pct(r.a, r.t)}%</div></td></tr>`).join('')}</tbody></table></div></div>
        <div class="card"><header><h3>Achievement by year</h3></header><div class="table-wrap"><table><thead><tr><th>Year</th><th class="num">Achieved</th><th class="num">Target</th><th>%</th><th class="num">Growth</th></tr></thead>
          <tbody>${yearRows.map((r, i) => `<tr><td>${r.yy}</td><td class="num">${RM(r.a)}</td><td class="num">${RM(r.t)}</td><td><div style="display:flex;gap:8px;align-items:center"><div class="bar"><span style="width:${Math.min(100, pct(r.a, r.t))}%"></span></div>${pct(r.a, r.t)}%</div></td><td class="num">${i && yearRows[i - 1].a ? delta(r.a, yearRows[i - 1].a) : '–'}</td></tr>`).join('')}</tbody></table></div></div>
      </div>
      <div class="card"><header><div><h3>Part A: each course, planned vs actual (${y})</h3><p>Achievement compares actual sales with the monthly planning</p></div></header><div class="table-wrap"><table>
        <thead><tr><th>Course</th><th class="num">Classes</th><th class="num">Planned pax</th><th class="num">Actual pax</th><th class="num">Planned sales</th><th class="num">Actual sales</th><th>vs plan</th><th class="num">${y - 1}</th></tr></thead>
        <tbody>${courseRows.map(r => `<tr><td>${esc(r.c)}</td><td class="num">${r.cls}</td><td class="num">${r.planPax}</td><td class="num">${r.actPax}</td><td class="num">${RM(r.plan)}</td><td class="num">${RM(r.act)}</td>
          <td><div style="display:flex;gap:8px;align-items:center"><div class="bar"><span style="width:${Math.min(100, pct(r.act, r.plan))}%"></span></div>${pct(r.act, r.plan)}%</div></td><td class="num">${r.prev ? RM(r.prev) : '–'}</td></tr>`).join('') || '<tr><td colspan="8" class="empty">No Part A lines for this year. Import your sales report in Settings & data.</td></tr>'}
        ${courseRows.length ? `<tr><td><b>Total</b></td><td class="num"><b>${sum(courseRows, 'cls')}</b></td><td class="num"><b>${sum(courseRows, 'planPax')}</b></td><td class="num"><b>${sum(courseRows, 'actPax')}</b></td><td class="num"><b>${RM(sum(courseRows, 'plan'))}</b></td><td class="num"><b>${RM(sum(courseRows, 'act'))}</b></td><td><b>${pct(sum(courseRows, 'act'), sum(courseRows, 'plan'))}%</b></td><td></td></tr>` : ''}</tbody></table></div></div>
      <div class="card"><header><h3>Part B: MAIWP, in-house &amp; others (${y})</h3></header><div class="table-wrap"><table><thead><tr><th>Item</th><th class="num">Pax</th><th class="num">Sales</th></tr></thead>
        <tbody>${bRows.map(r => `<tr><td>${esc(r.c)}</td><td class="num">${r.pax}</td><td class="num">${RM(r.act)}</td></tr>`).join('') || '<tr><td colspan="3" class="empty">No Part B lines</td></tr>'}</tbody></table></div></div>
      <div class="card"><header><div class="filters"><h3>Monthly lines</h3><label>Month<select id="salesMonth">${MONTHS.map((n, i) => `<option value="${i + 1}" ${num(state.salesMonth || m + 1) === i + 1 ? 'selected' : ''}>${n} ${y}</option>`).join('')}</select></label></div><button class="btn sm" id="csvSales">Export CSV</button></header>
        <div class="table-wrap"><table><thead><tr><th>Part</th><th>Course / item</th><th class="num">Fee</th><th class="num">Plan pax</th><th class="num">Plan sales</th><th class="num">Actual classes</th><th class="num">Actual pax</th><th class="num">Actual sales</th><th>Notes</th><th></th></tr></thead>
        <tbody>${monthLines.map(l => `<tr><td>${esc(l.part)}</td><td>${esc(l.course)}</td><td class="num">${num(l.fee).toLocaleString('en-MY')}</td><td class="num">${num(l.planPax) || ''}</td><td class="num">${l.planSales ? RM(l.planSales) : ''}</td><td class="num">${num(l.actClasses)}</td><td class="num">${num(l.actPax)}</td><td class="num">${RM(l.actSales)}</td><td>${esc(l.notes || '')}</td><td><button class="btn sm" data-edit="salesLines:${l.id}">Edit</button></td></tr>`).join('') || '<tr><td colspan="10" class="empty">No lines for this month</td></tr>'}</tbody></table></div></div>`;
    barChart($('#mChart'), { labels: MONTHS, series: [{ name: 'Actual sales', values: act.map((x, i) => i <= m ? x : null), color: SERIES[0] }, { name: 'Monthly target', values: tgtM.map(x => x || null), type: 'line', dash: true }], fmt: RM, axisFmt: RMk });
    const yoyYears = ys.filter(yy => sum(actualByMonth(yy, part))).slice(-3);
    if (yoyYears.length) lineChart($('#yoyChart'), { labels: MONTHS, series: yoyYears.map((yy, k) => {
      let c = 0; const lim = lastMonthWithData(yy);
      return { name: String(yy), values: actualByMonth(yy, part).map((x, i) => (c += x, i <= lim ? c : null)), color: SERIES[k] };
    }), fmt: RM, axisFmt: RMk });
    else $('#yoyChart').innerHTML = '<div class="empty">No sales yet</div>';
  },
  mount(v) {
    $$('[data-y]', v).forEach(b => b.onclick = () => { state.year = Number(b.dataset.y); state.salesMonth = null; render(); });
    $$('[data-part]', v).forEach(b => b.onclick = () => { state.part = b.dataset.part; render(); });
    $('#salesMonth').onchange = (e) => { state.salesMonth = Number(e.target.value); render(); };
    $('#csvSales').onclick = () => downloadCSV(`sales-${state.year}.csv`, linesOf(state.year), FIELDS.salesLines.map(f => f[0]));
    $('#setTargets').onclick = () => targetsEditor(state.year);
  },
};

function targetsEditor(year) {
  const row = (part) => targetByMonth(year, part);
  openModal(`Targets ${year}`, `<p class="small muted">Monthly targets in RM. Part A = public courses, Part B = MAIWP, in-house and others.</p>
    <div class="table-wrap"><table><thead><tr><th>Month</th><th>Part A</th><th>Part B</th></tr></thead><tbody>
    ${MONTHS.map((n, i) => `<tr><td>${n}</td><td><input type="number" step="any" data-t="A" data-m="${i + 1}" value="${row('A')[i] || ''}"></td><td><input type="number" step="any" data-t="B" data-m="${i + 1}" value="${row('B')[i] || ''}"></td></tr>`).join('')}
    </tbody></table></div><div class="filters" style="margin-top:10px"><label>Spread a yearly Part A target<input id="spreadA" type="number" placeholder="e.g. 2750000"></label><label>Spread a yearly Part B target<input id="spreadB" type="number" placeholder="e.g. 2250000"></label></div>
    <div class="form-actions"><span></span><div style="display:flex;gap:8px"><button class="btn" data-close>Cancel</button><button class="btn primary" id="saveT">Save targets</button></div></div>`);
  ['A', 'B'].forEach(p => $('#spread' + p).oninput = (e) => $$(`[data-t="${p}"]`).forEach(inp => inp.value = Math.round(num(e.target.value) / 12 * 100) / 100));
  $('#saveT').onclick = async () => {
    try {
      const old = Store.list('targets').filter(t => num(t.year) === year);
      await Store.removeMany('targets', old.map(t => t.id));
      await Store.saveMany('targets', $$('[data-t]').filter(i => i.value !== '').map(i => ({ year, part: i.dataset.t, month: Number(i.dataset.m), amount: Number(i.value) })));
      closeModal(); toast('Targets saved');
    } catch (e) { alertErr(e); }
  };
}

VIEWS.crm = {
  title: 'CRM leads',
  actions: `<button class="btn primary" data-add="leads" data-def='{"stage":"New"}'>+ Lead</button>`,
  render(v) {
    let leads = Store.list('leads');
    if (state.owner) leads = leads.filter(l => l.owner === state.owner);
    const owners = [...new Set(Store.list('leads').map(l => l.owner).filter(Boolean))];
    const won = leads.filter(l => l.stage === 'Won'), lost = leads.filter(l => l.stage === 'Lost'), open = leads.filter(l => !['Won', 'Lost'].includes(l.stage));
    const overdue = open.filter(l => l.nextAction && daysFrom(l.nextAction) < 0);
    v.innerHTML = `
      <div class="grid kpis">
        ${kpi('Open leads', open.length, RM(sum(open, 'value')) + ' pipeline')}
        ${kpi('Won', won.length, RM(sum(won, 'value')))}
        ${kpi('Win rate', pct(won.length, won.length + lost.length) + '%', `${won.length} won / ${lost.length} lost`)}
        ${kpi('Follow-ups overdue', overdue.length, overdue.length ? 'Shown with a red dot on the board' : 'All on track')}
      </div>
      <div class="filters"><label>Owner<select id="ownF"><option value="">Everyone</option>${owners.map(o => `<option ${state.owner === o ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select></label><span class="muted small" style="align-self:center">Drag a card to change its status, or click it to edit.</span></div>
      <div class="kanban">${STAGES.map(st => { const l = leads.filter(x => (x.stage || 'New') === st); return `<div class="col" data-stage="${st}"><h4><span>${st}</span><span class="muted">${l.length} · ${RMk(sum(l, 'value'))}</span></h4>
        ${l.map(x => `<div class="lead" draggable="true" data-lead="${x.id}"><b>${esc(x.company)}</b><div class="small muted">${esc(x.course || '')}</div>
          <div class="meta"><span>${RM(x.value)} · ${num(x.pax)} pax</span><span>${esc(x.owner || '')}</span></div>
          ${x.nextAction && !['Won', 'Lost'].includes(st) ? `<div class="meta"><span>${daysFrom(x.nextAction) < 0 ? pill('Follow up ' + relDay(x.nextAction).toLowerCase(), 'critical') : '📞 ' + fmtShort(x.nextAction)}</span><span>${esc(x.source || '')}</span></div>` : ''}</div>`).join('')}</div>`; }).join('')}</div>`;
  },
  mount(v) {
    $('#ownF').onchange = (e) => { state.owner = e.target.value; render(); };
    $$('.lead', v).forEach(c => {
      c.ondragstart = (e) => e.dataTransfer.setData('text/plain', c.dataset.lead);
      c.onclick = () => openForm('leads', Store.get('leads', c.dataset.lead));
    });
    $$('.col', v).forEach(col => {
      col.ondragover = (e) => { e.preventDefault(); col.classList.add('drag-over'); };
      col.ondragleave = () => col.classList.remove('drag-over');
      col.ondrop = async (e) => { e.preventDefault(); col.classList.remove('drag-over'); const l = Store.get('leads', e.dataTransfer.getData('text/plain')); if (l && l.stage !== col.dataset.stage) await Store.save('leads', { ...l, stage: col.dataset.stage }).catch(alertErr); };
    });
  },
};

VIEWS.pettycash = {
  title: 'Petty cash',
  actions: `<button class="btn primary" data-add="pettycash" data-def='{"receipt":"Pending"}'>+ Claim</button>`,
  render(v) {
    const pend = pendingReceiptsByStaff();
    const all = Store.list('pettycash').slice().sort((a, b) => b.date.localeCompare(a.date));
    const month = todayISO().slice(0, 7);
    const mClaims = all.filter(c => c.date.startsWith(month));
    v.innerHTML = `
      <div class="grid kpis">
        ${kpi('Receipts pending', sum(pend, 'count'), `${pend.length} staff haven't submitted`)}
        ${kpi('Amount without receipt', RM(sum(pend, 'amount')), 'Needed for the petty cash report')}
        ${kpi('Spent this month', RM(sum(mClaims, 'amount')), `${mClaims.length} claims`)}
        ${kpi('Oldest pending', (pend[0]?.oldest || 0) + ' days', pend[0] ? esc(pend[0].staff) : '')}
      </div>
      <div class="card"><header><div><h3>Staff who still owe receipts</h3><p>Send a WhatsApp reminder with one click (staff numbers are set in Settings)</p></div></header>
        <div class="table-wrap"><table><thead><tr><th>Staff</th><th class="num">Receipts</th><th class="num">Amount</th><th>Oldest</th><th></th></tr></thead>
        <tbody>${pend.map(p => { const st = Store.list('staff').find(s => s.name === p.staff); const msg = `Hi ${p.staff}, reminder to submit ${p.count} petty cash receipt(s) totalling ${RM(p.amount)} for the petty cash report:\n` + p.items.map(i => `- ${fmtShort(i.date)} ${i.purpose} ${RM(i.amount)}`).join('\n') + '\nThank you!';
          return `<tr><td><b>${esc(p.staff)}</b></td><td class="num">${p.count}</td><td class="num">${RM(p.amount)}</td><td>${pill(p.oldest + ' days', p.oldest > 14 ? 'critical' : p.oldest > 7 ? 'serious' : 'warning')}</td>
          <td><a class="btn sm" target="_blank" rel="noopener" href="https://wa.me/${esc((st?.phone || '').replace(/\D/g, ''))}?text=${encodeURIComponent(msg)}">WhatsApp reminder</a> <button class="btn sm" data-copy="${esc(msg)}">Copy message</button></td></tr>`; }).join('') || '<tr><td colspan="5" class="empty">Everyone has submitted their receipts 🎉</td></tr>'}</tbody></table></div></div>
      <div class="card"><header><h3>All claims</h3><button class="btn sm" id="csvPc">Export report (CSV)</button></header>
        <div class="table-wrap" style="max-height:480px"><table><thead><tr><th>Date</th><th>Staff</th><th>Purpose</th><th class="num">Amount</th><th>Receipt</th><th></th></tr></thead>
        <tbody>${all.map(c => `<tr><td>${fmtDate(c.date)}</td><td>${esc(c.staff)}</td><td>${esc(c.purpose)}</td><td class="num">${RM(c.amount)}</td><td>${pill(c.receipt, toneFor.receipt[c.receipt])}</td>
          <td>${c.receipt !== 'Submitted' ? `<button class="btn sm" data-rcv="${c.id}">Mark received</button> ` : ''}<button class="btn sm" data-edit="pettycash:${c.id}">Edit</button></td></tr>`).join('') || '<tr><td colspan="6" class="empty">No claims yet</td></tr>'}</tbody></table></div></div>`;
  },
  mount(v) {
    $$('[data-rcv]', v).forEach(b => b.onclick = async () => { const c = Store.get('pettycash', b.dataset.rcv); await Store.save('pettycash', { ...c, receipt: 'Submitted' }).catch(alertErr); toast('Receipt marked as received'); });
    $$('[data-copy]', v).forEach(b => b.onclick = () => navigator.clipboard.writeText(b.dataset.copy).then(() => toast('Message copied')));
    $('#csvPc').onclick = () => downloadCSV('petty-cash.csv', Store.list('pettycash'), FIELDS.pettycash.map(f => f[0]));
  },
};

VIEWS.compliance = {
  title: 'DOSH & CIDB CCD',
  actions: `<button class="btn" id="cpRules">Deadline rules</button><button class="btn" id="cpCsv">Export (CSV)</button>`,
  render(v) {
    const f = state.cpFilter || 'action';
    const rows = cpIntakes().map(i => ({ i, x: cpInfo(i) })).sort((a, b) => a.i.start.localeCompare(b.i.start));
    const yr = String(new Date().getFullYear());
    const due30 = (o) => o?.open && daysFrom(o.due) <= 30;
    const shown = rows.filter(({ i, x }) => f === 'all' ? true : f === 'action' ? due30(x.dosh) || due30(x.ccd) : f === 'upcoming' ? daysFrom(i.start) >= 0 : daysFrom(i.end || i.start) < 0);
    const late = (k) => rows.filter(r => r.x[k]?.open && daysFrom(r.x[k].due) < 0).length;
    const soon = (k) => rows.filter(r => r.x[k]?.open && daysFrom(r.x[k].due) >= 0 && daysFrom(r.x[k].due) <= 14).length;
    const ccdOk = rows.filter(r => r.x.rec.ccdStatus === 'Approved' && r.i.start.startsWith(yr));
    v.innerHTML = `
      <div class="grid kpis">
        ${kpi('DOSH: notify overdue', late('dosh'), `Scaffold classes, notify ${cpRule('doshNotifyDays', 14)} days before`)}
        ${kpi('DOSH: notify in 14 days', soon('dosh'))}
        ${kpi('CCD: apply overdue', late('ccd'), `All courses, apply ${cpRule('ccdApplyDays', 21)} days before`)}
        ${kpi('CCD: apply in 14 days', soon('ccd'))}
        ${kpi(`CCD approved ${yr}`, ccdOk.length, `${sum(ccdOk, r => r.x.rec.ccdPoints)} points in total`)}
      </div>
      <div class="card"><header><div><h3>Classes from the schedule</h3><p>DOSH covers Scaffolding courses. CIDB CCD covers every course (set a course to "No" in Settings › Courses to skip it).</p></div>
        <div class="seg">${[['action', 'Action needed'], ['upcoming', 'Upcoming'], ['past', 'Past'], ['all', 'All']].map(([k, l]) => `<button data-cpf="${k}" class="${f === k ? 'on' : ''}">${l}</button>`).join('')}</div></header>
        <div class="table-wrap"><table><thead><tr><th>Class date</th><th>Course</th><th>Trainer</th><th class="num">Pax</th><th>DOSH</th><th>DOSH ref.</th><th>CIDB CCD</th><th>CCD ref.</th><th>PIC</th><th></th></tr></thead>
        <tbody>${shown.map(({ i, x }) => `<tr><td>${fmtDate(i.start)}${i.end && i.end !== i.start ? ' – ' + fmtShort(i.end) : ''}</td><td>${esc(i.course)}${i.client && i.client !== 'Public' ? `<br><span class="small muted">${esc(i.client)}</span>` : ''}</td><td>${esc(i.trainer || '')}</td><td class="num">${num(i.registered)}</td>
          <td>${x.dosh ? pill(x.dosh.label, x.dosh.tone) : '<span class="muted">n/a</span>'}</td><td>${esc(x.rec.doshRef || '')}</td>
          <td>${x.ccd ? pill(x.ccd.label, x.ccd.tone) : '<span class="muted">n/a</span>'}</td><td>${esc(x.rec.ccdRef || '')}</td><td>${esc(x.rec.pic || i.pic || '')}</td>
          <td><button class="btn sm" data-cp="${i.id}">Update</button></td></tr>`).join('') || `<tr><td colspan="10" class="empty">${f === 'action' ? 'Nothing due in the next 30 days 🎉' : 'No classes'}</td></tr>`}</tbody></table></div></div>`;
  },
  mount(v) {
    $$('[data-cpf]', v).forEach(b => b.onclick = () => { state.cpFilter = b.dataset.cpf; render(); });
    const cols = ['start', 'end', 'course', 'client', 'venue', 'trainer', 'registered', 'doshNotified', 'doshRef', 'ccdStatus', 'ccdSubmitted', 'ccdApproved', 'ccdRef', 'ccdPoints', 'pic', 'notes'];
    $('#cpCsv').onclick = () => downloadCSV('dosh-cidb.csv', cpIntakes().map(i => { const c = cpOf(i); return { ...i, ...c, id: undefined, ccdStatus: c.ccdStatus || (ccdApplies(i) ? 'Not applied' : ''), pic: c.pic || i.pic }; }), cols);
    $('#cpRules').onclick = () => {
      openModal('Deadline rules', `<form id="ruleForm"><div class="form-grid">
        <label>DOSH: notify how many days before class<input type="number" name="doshNotifyDays" value="${cpRule('doshNotifyDays', 14)}"></label>
        <label>CIDB: apply CCD points how many days before class<input type="number" name="ccdApplyDays" value="${cpRule('ccdApplyDays', 21)}"></label></div>
        <div class="form-actions"><div></div><div style="display:flex;gap:8px"><button type="button" class="btn" data-close>Cancel</button><button class="btn primary">Save</button></div></div></form>`);
      $('#ruleForm').onsubmit = async (e) => { e.preventDefault(); const f = Object.fromEntries([...new FormData(e.target)].map(([k, val]) => [k, Number(val) || 0])); await Store.save('settings', { ...(Store.get('settings', 'app') || {}), ...f, id: 'app' }).catch(alertErr); closeModal(); toast('Deadline rules saved'); };
    };
  },
};

VIEWS.subscriptions = {
  title: 'Subscriptions',
  actions: `<button class="btn" data-add="subpayments" data-def='{"receipt":"Pending","currency":"USD"}'>+ Past payment</button><button class="btn primary" data-add="subscriptions" data-def='{"cycle":"Monthly","currency":"USD","status":"Active"}'>+ Subscription</button>`,
  render(v) {
    const subs = activeSubs().slice().sort((a, b) => String(a.nextDue || '9').localeCompare(String(b.nextDue || '9')));
    const pend = subReceiptsPending().sort((a, b) => String(a.paidOn).localeCompare(String(b.paidOn)));
    const pays = Store.list('subpayments').slice().sort((a, b) => String(b.paidOn).localeCompare(String(a.paidOn)));
    const monthly = (cur) => sum(subs.filter(s => (s.currency || 'RM') === cur), s => num(s.amount) / (s.cycle === 'Yearly' ? 12 : s.cycle === 'Quarterly' ? 3 : 1));
    const dueTone = (s) => { const d = daysFrom(s.nextDue); return d < 0 ? ['Overdue ' + -d + ' days', 'critical'] : d <= 3 ? [relDay(s.nextDue), 'serious'] : d <= 7 ? [relDay(s.nextDue), 'warning'] : [relDay(s.nextDue), 'info']; };
    const lastPay = (s) => pays.find(p => p.sub === s.id || p.name === s.name);
    v.innerHTML = `
      <div class="grid kpis">
        ${kpi('Active subscriptions', subs.length)}
        ${kpi('Due in 7 days', subs.filter(s => s.nextDue && daysFrom(s.nextDue) <= 7).length, 'Including overdue')}
        ${kpi('Receipts not shared', pend.length, pend.length ? 'Share to finance for claims' : 'All shared')}
        ${kpi('Cost per month', [['USD', monthly('USD')], ['RM', monthly('RM')]].filter(x => x[1]).map(x => money(x[1], x[0])).join(' + ') || 'RM 0', 'Yearly plans divided by 12')}
      </div>
      <div class="card"><header><div><h3>Subscriptions</h3><p>Press "Mark paid" after paying. The next payment date moves forward and the receipt is added to the list below.</p></div></header>
        <div class="table-wrap"><table><thead><tr><th>Service</th><th>Plan</th><th class="num">Amount</th><th>Cycle</th><th>Next payment</th><th>Last paid</th><th>Receipt</th><th>PIC</th><th></th></tr></thead>
        <tbody>${subs.map(s => { const [lbl, tone] = s.nextDue ? dueTone(s) : ['No date', '']; const lp = lastPay(s); return `<tr><td><b>${esc(s.name)}</b></td><td>${esc(s.plan || '')}</td><td class="num">${money(s.amount, s.currency)}</td><td>${esc(s.cycle || 'Monthly')}</td>
          <td>${s.nextDue ? fmtDate(s.nextDue) + ' ' : ''}${pill(lbl, tone)}</td><td>${lp ? fmtDate(lp.paidOn) : '<span class="muted">never</span>'}</td><td>${lp ? pill(lp.receipt === 'Shared' ? 'Shared' : 'Not shared', lp.receipt === 'Shared' ? 'good' : 'serious') : ''}</td><td>${esc(s.paidBy || '')}</td>
          <td style="white-space:nowrap"><button class="btn sm primary" data-subpaid="${s.id}">Mark paid</button> <button class="btn sm" data-edit="subscriptions:${s.id}">Edit</button></td></tr>`; }).join('') || '<tr><td colspan="9" class="empty">No subscriptions yet. <button class="btn sm primary" id="subStarter">Add Claude, ChatGPT &amp; Brevo</button></td></tr>'}</tbody></table></div></div>
      <div class="card"><header><div><h3>Receipts not shared yet</h3><p>Download the receipt from the service's billing page and share it with finance, then mark it shared</p></div></header>
        <div class="table-wrap"><table><thead><tr><th>Service</th><th>Paid on</th><th class="num">Amount</th><th>Paid by</th><th>Waiting</th><th></th></tr></thead>
        <tbody>${pend.map(p => { const st = Store.list('staff').find(x => x.name === p.paidBy); const msg = `Hi ${p.paidBy || ''}, please share the ${p.name} receipt (paid ${fmtDate(p.paidOn)}, ${money(p.amount, p.currency)}). Thank you!`; const w = -daysFrom(p.paidOn);
          return `<tr><td><b>${esc(p.name)}</b></td><td>${fmtDate(p.paidOn)}</td><td class="num">${money(p.amount, p.currency)}</td><td>${esc(p.paidBy || '')}</td><td>${pill(w + ' days', w > 7 ? 'critical' : w >= 2 ? 'serious' : 'warning')}</td>
          <td style="white-space:nowrap"><button class="btn sm primary" data-subrcpt="${p.id}">Receipt shared</button> ${st?.phone ? `<a class="btn sm" target="_blank" rel="noopener" href="https://wa.me/${esc(st.phone.replace(/\D/g, ''))}?text=${encodeURIComponent(msg)}">WhatsApp</a>` : ''}</td></tr>`; }).join('') || '<tr><td colspan="6" class="empty">All receipts shared 🎉</td></tr>'}</tbody></table></div></div>
      <div class="card"><header><h3>Payment history</h3><button class="btn sm" id="csvSub">Export (CSV)</button></header>
        <div class="table-wrap" style="max-height:420px"><table><thead><tr><th>Paid on</th><th>Service</th><th>Bill date</th><th class="num">Amount</th><th>Paid by</th><th>Receipt</th><th></th></tr></thead>
        <tbody>${pays.map(p => `<tr><td>${fmtDate(p.paidOn)}</td><td>${esc(p.name)}</td><td>${fmtDate(p.period)}</td><td class="num">${money(p.amount, p.currency)}</td><td>${esc(p.paidBy || '')}</td><td>${pill(p.receipt === 'Shared' ? 'Shared' : 'Not shared', p.receipt === 'Shared' ? 'good' : 'serious')}</td><td><button class="btn sm" data-edit="subpayments:${p.id}">Edit</button></td></tr>`).join('') || '<tr><td colspan="7" class="empty">No payments yet</td></tr>'}</tbody></table></div></div>`;
  },
  mount(v) {
    $('#subStarter')?.addEventListener('click', async () => { await Store.saveMany('subscriptions', seedLists().subscriptions.map(({ id, ...r }) => r)).catch(alertErr); toast('Added. Press Edit to fill in the amount and next payment date'); });
    $('#csvSub').onclick = () => downloadCSV('subscription-payments.csv', Store.list('subpayments'), FIELDS.subpayments.map(f => f[0])); },
};

// ---------- personal home ----------
const forMe = (r, me) => !me || !r.owner || /^all/i.test(r.owner) || r.owner === me;
function homeItems(me) {
  const mine = (n) => !me || n === me;
  const items = [];
  for (const t of Store.list('tasks')) if (t.due && mine(t.assignee)) items.push({ date: t.due, kind: 'task', label: t.title, done: t.status === 'Done', tip: `<b>Task</b>${esc(t.title)}<br>${esc(t.assignee || '')} · ${t.status || 'To do'}`, edit: `tasks:${t.id}` });
  for (const i of activeIntakes()) if (i.status !== 'Postponed' && (!me || i.trainer === me || i.pic === me)) {
    for (let d = i.start; d <= (i.end || i.start); d = addDays(d, 1)) items.push({ date: d, kind: 'class', label: i.course, tip: `<b>${esc(i.course)}</b>${esc(i.trainer || 'No trainer')} · ${esc(i.venue || '')}<br>${i.registered || 0} pax`, edit: `intakes:${i.id}` });
  }
  for (const r of allReminders()) if (r.due && forMe(r, me)) items.push({ date: r.due, kind: r.auto ? 'alert' : 'rem', label: r.title, tip: `<b>${esc(r.type)}</b>${esc(r.title)}${r.detail ? '<br>' + esc(r.detail) : ''}`, edit: r.auto ? '' : `reminders:${r.id}` });
  return items;
}
VIEWS.home = {
  title: 'Home',
  actions: `<button class="btn" data-openlook title="Choose your colours">🎨 My colours</button><button class="btn" data-add="reminders" data-def='{"type":"Meeting"}'>+ Reminder</button><button class="btn primary" id="addTask">+ Task</button>`,
  render(v) {
    const meRec = myStaff();
    if (state.homeWho === undefined) state.homeWho = meRec?.name || '';
    const me = state.homeWho;
    const tdy = todayISO(), wk = addDays(tdy, 7);
    const tasks = Store.list('tasks').filter(t => t.status !== 'Done' && (!me || t.assignee === me)).sort((a, b) => String(a.due || '9').localeCompare(String(b.due || '9')));
    const rems = allReminders().filter(r => forMe(r, me));
    const classes = activeIntakes().filter(i => i.status !== 'Postponed' && (!me || i.trainer === me || i.pic === me) && (i.end || i.start) >= tdy && i.start <= wk).sort((a, b) => a.start.localeCompare(b.start));
    const doneRecent = Store.list('tasks').filter(t => t.status === 'Done' && (!me || t.assignee === me)).sort((a, b) => String(b.doneOn).localeCompare(String(a.doneOn))).slice(0, 5);
    // calendar
    const [Y, M] = state.homeMonth ? state.homeMonth.split('-').map(Number) : tdy.split('-').map(Number);
    const first = new Date(Y, M - 1, 1), last = new Date(Y, M, 0);
    const startGrid = new Date(first); startGrid.setDate(1 - ((first.getDay() + 6) % 7));
    const items = homeItems(me);
    const COL = { task: 'var(--series-1)', class: 'var(--series-3)', rem: 'var(--series-2)', alert: 'var(--critical)' };
    let cells = '';
    for (let k = 0; k < 42; k++) {
      const d = new Date(startGrid); d.setDate(startGrid.getDate() + k);
      if (k >= 35 && d > last) break;
      const key = isoD(d), evs = items.filter(x => x.date === key);
      cells += `<div class="day ${d.getMonth() !== M - 1 ? 'out' : ''} ${key === tdy ? 'today' : ''}"><span class="dnum">${d.getDate()}</span>${evs.slice(0, 4).map(x => `<div class="ev ${x.done ? 'postponed' : ''}" style="background:${COL[x.kind]}" ${x.edit ? `data-edit="${x.edit}"` : ''} data-tip="${esc(x.tip)}">${esc(x.label)}</div>`).join('')}${evs.length > 4 ? `<span class="small muted">+${evs.length - 4} more</span>` : ''}</div>`;
    }
    const staffNames = Store.list('staff').map(s => s.name).sort();
    const hello = new Date().getHours() < 12 ? 'Selamat pagi' : new Date().getHours() < 18 ? 'Selamat petang' : 'Selamat malam';
    v.innerHTML = `
      <div class="card"><header><div><h3>${hello}${me ? ', ' + esc(me) : ''} 👋</h3><p>${me ? 'Your tasks, classes and reminders' : 'Everyone\'s tasks, classes and reminders'}${!meRec && Store.backend === 'supabase' ? '. Tip: add your login email to your name in Settings › Staff so this page opens as you.' : ''}</p></div>
        <label>Showing<select id="homeWho"><option value="">Whole team</option>${staffNames.map(n => `<option ${n === me ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></label></header></div>
      <div class="grid kpis">
        ${kpi('Open tasks', tasks.length, `${tasks.filter(t => t.due && t.due < tdy).length} overdue`)}
        ${kpi('Due today', tasks.filter(t => t.due === tdy).length + rems.filter(r => r.due <= tdy).length, 'Tasks and reminders')}
        ${kpi('Classes in the next 7 days', classes.length, me ? 'As trainer or PIC' : '')}
        ${kpi('Reminders in 7 days', rems.filter(r => r.due <= wk).length)}
      </div>
      <div class="grid two">
        <div class="card"><header><h3>${me ? 'My tasks' : 'Team tasks'}</h3></header>
          ${tasks.map(t => { const d = t.due ? daysFrom(t.due) : null; const tone = d === null ? '' : d < 0 ? 'critical' : d === 0 ? 'serious' : d <= 3 ? 'warning' : 'info';
            return `<div class="rem"><div class="when">${t.due ? `<b>${fmtShort(t.due)}</b><br>${relDay(t.due)}` : '<span class="muted">No date</span>'}</div><div class="body"><b>${esc(t.title)}</b><span>${t.priority === 'High' ? pill('High', 'critical') + ' ' : ''}${pill(t.status || 'To do', tone)}${!me && t.assignee ? ' · ' + esc(t.assignee) : ''}${t.assignedBy && t.assignedBy !== t.assignee ? ' · from ' + esc(t.assignedBy) : ''}${t.notes ? ' · ' + esc(t.notes) : ''}</span></div>
            <div style="display:flex;gap:4px"><button class="btn sm primary" data-tdone="${t.id}">Done</button><button class="btn sm" data-edit="tasks:${t.id}">Edit</button></div></div>`; }).join('') || '<div class="empty">No open tasks 🎉</div>'}
          ${doneRecent.length ? `<p class="small muted" style="margin:12px 0 4px">Recently done</p>${doneRecent.map(t => `<div class="small muted">✓ ${esc(t.title)}${!me && t.assignee ? ' · ' + esc(t.assignee) : ''}</div>`).join('')}` : ''}</div>
        <div class="card"><header><h3>Reminders &amp; deadlines</h3><a class="btn sm" href="#reminders">All reminders</a></header>
          ${rems.filter(r => r.due <= addDays(tdy, 14)).slice(0, 12).map(remRow).join('') || '<div class="empty">Nothing in the next 2 weeks</div>'}</div>
      </div>
      <div class="card"><header>
        <div class="filters"><button class="btn" id="hPrev">‹</button><h3 style="min-width:150px;text-align:center">${first.toLocaleDateString('en-MY', { month: 'long', year: 'numeric' })}</h3><button class="btn" id="hNext">›</button><button class="btn sm" id="hToday">Today</button></div>
        <div class="legend"><span><i style="background:${COL.task}"></i>Task</span><span><i style="background:${COL.class}"></i>Class</span><span><i style="background:${COL.rem}"></i>Meeting / reminder</span><span><i style="background:${COL.alert}"></i>Deadline alert</span></div></header>
        <div class="cal">${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(d => `<div class="dow">${d}</div>`).join('')}${cells}</div></div>`;
  },
  mount(v) {
    $('#homeWho').onchange = (e) => { state.homeWho = e.target.value; render(); };
    const mv = (n) => { const base = state.homeMonth || todayISO().slice(0, 7); const [y, m] = base.split('-').map(Number); const d = new Date(y, m - 1 + n, 1); state.homeMonth = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; render(); };
    $('#hPrev').onclick = () => mv(-1); $('#hNext').onclick = () => mv(1); $('#hToday').onclick = () => { state.homeMonth = ''; render(); };
    $('#addTask').onclick = () => openForm('tasks', {}, { assignee: state.homeWho || myStaff()?.name || '', assignedBy: myStaff()?.name || '', status: 'To do', priority: 'Normal', due: todayISO() });
  },
};

// ---------- quotation & proforma (replaces PinkDesk) ----------
const money2 = (n) => num(n).toLocaleString('en-MY', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const longDate = (s) => s ? parseD(s).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : '';
function trainingDateText(a, b) {
  if (!a) return '';
  if (!b || b === a) return longDate(a);
  const A = parseD(a), B = parseD(b);
  const mon = (d) => d.toLocaleDateString('en-GB', { month: 'long' });
  if (A.getFullYear() === B.getFullYear() && A.getMonth() === B.getMonth()) return `${A.getDate()} – ${B.getDate()} ${mon(B)} ${B.getFullYear()}`;
  if (A.getFullYear() === B.getFullYear()) return `${A.getDate()} ${mon(A)} – ${B.getDate()} ${mon(B)} ${B.getFullYear()}`;
  return `${longDate(a)} – ${longDate(b)}`;
}
const courseOf = (name) => Store.list('courses').find(c => c.name === name);
function priceFor(course, method) { const c = courseOf(course); if (!c) return 0; return method === 'HRDC / HRDF' && num(c.feeHRDC) ? num(c.feeHRDC) : num(c.fee); }
function nextRef(course) {
  const used = Store.list('documents').map(d => Number(String(d.ref || '').split('/').pop())).filter(n => !isNaN(n));
  const n = Math.max(num(Store.setting('lastRefNo', 806)), ...used) + 1;
  const code = courseOf(course)?.code || 'GEN';
  return `${Store.setting('refPrefix', 'MKRS(B)/MTI/GE')}/${code}/${todayISO().slice(0, 7)}/${n}`;
}
function calcDoc(d) {
  const names = String(d.participants || '').split(/\r?\n|;/).map(s => s.trim()).filter(Boolean);
  const pax = num(d.pax) || names.length;
  const subtotal = pax * num(d.price), sstAmount = subtotal * num(d.sst) / 100;
  return { names, pax, subtotal, sstAmount, total: subtotal + sstAmount };
}
const myStaff = () => Store.list('staff').find(s => s.email && Store.user?.email && s.email.toLowerCase() === Store.user.email.toLowerCase());

function newDocDraft(type = 'Quotation') {
  return { type, date: todayISO(), validity: '30 Days', client: '', address: '', contact: '', participants: '', email: '', phone: '', course: '', hrdf: '',
    payMethod: PAYMENT_METHODS[0], trainingStart: '', trainingEnd: '', venue: Store.setting('venue'), pax: '', price: '', sst: num(Store.setting('sstRate', 8)), ref: '', status: 'Draft', preparedBy: myStaff()?.name || '' };
}

function docHTML(d) {
  const s = (k) => Store.setting(k, '');
  const c = calcDoc(d);
  const when = trainingDateText(d.trainingStart, d.trainingEnd);
  const head = `<div class="doc-head"><div class="doc-co"><b>${esc(s('company'))} (${esc(s('companyReg'))})</b><div>${esc(s('companyAddress'))}</div><div>${esc(s('companyContact'))}</div>${d.type !== 'Quotation' && s('sstNo') ? `<div>Service Tax No.: ${esc(s('sstNo'))}</div>` : ''}</div>
    <div class="doc-title">${d.type === 'Quotation' ? 'QUOTATION' : 'PROFORMA INVOICE'}</div></div>`;
  const prep = Store.list('staff').find(x => x.name === d.preparedBy);
  if (d.type === 'Quotation') return `<div class="doc">${head}
    <table class="doc-meta"><tr><td>Our Ref.</td><td><b>${esc(d.ref || '(assigned when saved)')}</b></td></tr><tr><td>Date</td><td>${esc(parseD(d.date).toLocaleDateString('en-GB'))}</td></tr><tr><td>Validity</td><td>${esc(d.validity)}</td></tr></table>
    <div class="doc-to">${[['Company Name', `<b>${esc(d.client)}</b>`], ['Address', esc(d.address)], ['Email', esc(d.email)], ['Phone', esc(d.phone)], ['Attn / PIC', esc(d.contact)], ["Participant's Name", c.names.map((n, i) => esc(c.names.length > 1 ? `${i + 1}. ${n}` : n)).join('<br>')]].filter(r => r[1]).map(([l, h]) => `<div class="row"><span>${l}</span><div class="pre">${h}</div></div>`).join('')}</div>
    <table class="doc-items"><thead><tr><th>No.</th><th>Product description</th><th class="num">Unit price (RM)</th><th class="num">Total pax</th><th class="num">Total price (RM)</th></tr></thead>
    <tbody><tr><td>1</td><td><b>${esc(d.course)}</b>${d.hrdf ? `<br><b>HRDF Programme No.: ${esc(d.hrdf)}</b>` : ''}${when ? `<br>Date: ${esc(when)}` : ''}${d.venue ? `<br>Venue: ${esc(d.venue)}` : ''}<div class="pre small">${esc(s('quoteInclusive'))}</div></td><td class="num">${money2(d.price)}</td><td class="num">${c.pax}</td><td class="num">${money2(c.subtotal)}</td></tr></tbody></table>
    <table class="doc-totals"><tr><td>Subtotal</td><td class="num">${money2(c.subtotal)}</td></tr><tr><td>Total SST ${num(d.sst)}%</td><td class="num">${money2(c.sstAmount)}</td></tr><tr class="grand"><td>Total (RM)</td><td class="num">${money2(c.total)}</td></tr></table>
    <div class="doc-box"><b>TERMS AND CONDITIONS</b><div class="pre">${esc(s('quoteTerms'))}</div></div>
    <p class="small"><i><b>Disclaimer:</b> ${esc(s('quoteDisclaimer'))}</i></p>
    <p>Please do not hesitate to contact me if you need further assistance.</p>
    <div class="doc-sign"><div><b>${esc(d.preparedBy || '')}</b>${prep?.email ? '<br>' + esc(prep.email) : ''}${prep?.phone ? '<br>' + esc(prep.phone) : ''}<br>Thank you for your interest and consideration.</div><div><b>ACCEPTED AND AGREED BY:</b><br><br><br>..........................................................<br><b>Signature &amp; Company Stamp</b></div></div></div>`;
  return `<div class="doc">${head}
    <div class="doc-to doc-pi"><div><b>${esc(d.client)}</b><div class="pre">${esc(d.address)}</div></div><div class="right"><b>Date: ${esc(parseD(d.date).toLocaleDateString('en-GB'))}</b><br><b>Proforma Invoice No:</b><br>${esc(d.ref || '(assigned when saved)')}</div></div>
    <table class="doc-items"><thead><tr><th>Item</th><th>Particular</th><th class="num">Unit price (RM) / pax</th><th class="num">Total pax</th><th class="num">Amount (RM)</th></tr></thead>
    <tbody><tr><td>1</td><td>Training for “<b>${esc(d.course)}</b>”${when ? ` on <b>${esc(when)}</b>` : ''}${d.venue ? ` at <b>${esc(d.venue)}</b>` : ''}${d.hrdf ? `<br>HRDF Programme No.: ${esc(d.hrdf)}` : ''}
      ${d.contact || c.names.length ? `<br><b>Participant(s) / ATTN :</b> ${c.names.length ? c.names.map((n, i) => esc(c.names.length > 1 ? `${i + 1}. ${n}` : n)).join('<br>') : esc(d.contact)}` : ''}
      <br><br>All payments must be made payable to:<br>${esc(s('bankName'))}<br><b>${esc(s('company'))}</b><br>Account No.: <b>${esc(s('bankAccount'))}</b></td>
      <td class="num">${money2(d.price)}</td><td class="num">${c.pax}</td><td class="num">${money2(c.subtotal)}</td></tr></tbody></table>
    <table class="doc-totals"><tr><td>SUB-TOTAL</td><td class="num">${money2(c.subtotal)}</td></tr><tr><td>SERVICE TAX ${num(d.sst)}%</td><td class="num">${money2(c.sstAmount)}</td></tr><tr class="grand"><td>AMOUNT PAYABLE</td><td class="num">${money2(c.total)}</td></tr></table>
    <p class="doc-words"><b>TOTAL:</b> ${esc(amountInWords(c.total))}</p>
    <p>Issued by:<br><b>TRAINING ADMIN,<br>${esc(s('company'))}</b><br><i class="small">**This is a computer-generated document. No signature is required**</i></p>
    <div class="doc-box small"><b>*Note</b><div class="pre">${esc(s('proformaNotes'))}</div></div></div>`;
}

const PAY_TONE = { urgent: 'critical', warn: 'serious', unset: 'warning', pending: 'info', ok: 'good', cancelled: '' };
const PAY_LABEL = { urgent: 'Urgent: class ≤ 7 days', warn: 'Follow up: class ≤ 14 days', unset: 'Status not set', pending: 'Pending', ok: 'Secured', cancelled: 'Cancelled' };

VIEWS.documents = {
  title: 'Quotation & proforma',
  render(v) {
    const tab = state.docTab || 'new';
    const tabs = `<div class="seg">${[['new', state.draft?.id ? 'Edit document' : 'New document'], ['records', 'Document records'], ['payments', 'Payment tracker']].map(([k, l]) => `<button data-dtab="${k}" class="${tab === k ? 'on' : ''}">${l}</button>`).join('')}</div>`;
    if (tab === 'records') return this.records(v, tabs);
    if (tab === 'payments') return this.payments(v, tabs);
    const gen = Store.setting('pinkdeskUrl', '');
    if (!state.builtin && !state.draft?.id) {
      v.innerHTML = `${tabs}
        <div class="card"><header><div><h3>Create quotations and proforma invoices in MTI Docs</h3><p>Your own Google Docs templates and Apps Script stay the generator. Each document is saved as a PDF and an editable Google Doc in Drive, and appears here automatically with its payment status.</p></div></header>
          ${gen ? `<a class="btn primary" href="${esc(gen)}" target="_blank" rel="noopener">Open MTI Docs generator ↗</a>` : `<p class="small">Add the generator's web app link in <a href="#settings">Settings &amp; data</a> to get a button here.</p>`}
          <p class="small muted" style="margin-top:14px">Need a quick one without Google Docs? <button class="btn sm" id="useBuiltin">Use the backup generator</button></p></div>
        <div class="grid kpis">${kpi('Documents synced', Store.list('documents').filter(x => x.source === 'pinkdesk').length, 'From MTI Docs')}${kpi('Payments to chase', proformas().map(payInfo).filter(x => ['urgent', 'warn'].includes(x.level)).length, 'Proforma, class within 14 days')}</div>`;
      return;
    }
    const d = state.draft ||= newDocDraft();
    const courses = Store.list('courses').slice().sort((a, b) => a.name.localeCompare(b.name));
    const f = (k, label, type = 'text', extra = '') => `<label${type === 'textarea' ? ' class="full"' : ''}>${label}${type === 'textarea' ? `<textarea data-k="${k}" ${extra}>${esc(d[k])}</textarea>` : `<input type="${type}" data-k="${k}" value="${esc(d[k])}" ${extra}>`}</label>`;
    const c = calcDoc(d);
    v.innerHTML = `${tabs}
      <div class="doc-layout">
      <div class="card"><header><div class="seg">${['Quotation', 'Proforma Invoice'].map(t => `<button data-type="${t}" class="${d.type === t ? 'on' : ''}">${t}</button>`).join('')}</div>
        <label style="min-width:220px">Fill from a class (optional)<select id="fromIntake"><option value="">—</option>${Store.list('intakes').filter(i => daysFrom(i.start) > -60).sort((a, b) => a.start.localeCompare(b.start)).slice(0, 300).map(i => `<option value="${i.id}">${fmtShort(i.start)} · ${esc(i.course)}</option>`).join('')}</select></label></header>
        <div class="form-grid">
          ${f('client', 'Client / company name *')}${f('contact', 'Contact person (PIC)')}
          ${f('address', 'Client address', 'textarea')}
          ${f('email', 'Email', 'email')}${f('phone', 'Phone')}
          <label class="full">Course / training *<select data-k="course"><option value="">Select course</option>${['Scaffolding', 'Safety & Health', 'Others'].map(g => `<optgroup label="${g}">${courses.filter(x => (x.category || 'Others') === g).map(x => `<option ${x.name === d.course ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</optgroup>`).join('')}${courses.filter(x => !['Scaffolding', 'Safety & Health', 'Others'].includes(x.category || 'Others')).map(x => `<option ${x.name === d.course ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select></label>
          <label>Payment method<select data-k="payMethod">${PAYMENT_METHODS.map(m => `<option ${m === d.payMethod ? 'selected' : ''}>${m}</option>`).join('')}</select></label>${f('hrdf', 'HRDF programme no.')}
          ${f('trainingStart', 'Training start date', 'date')}${f('trainingEnd', 'Training end date (blank if 1 day)', 'date')}
          ${f('venue', 'Venue', 'textarea', 'rows="2"')}
          ${f('participants', 'Participant name(s), one per line', 'textarea')}
          ${f('pax', `Number of participants${c.names.length ? ` (blank = ${c.names.length} names)` : ''}`, 'number')}${f('price', 'Price per participant (RM, excl. SST)', 'number', 'step="any"')}
          ${f('sst', 'SST (%)', 'number', 'step="any"')}${f('validity', 'Validity (quotation)')}
          ${f('date', 'Document date', 'date')}<label>Prepared by<select data-k="preparedBy"><option value=""></option>${Store.list('staff').map(x => `<option ${x.name === d.preparedBy ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select></label>
          ${f('ref', 'Reference no. (blank = next MKRS number)', 'text', `placeholder="${esc(nextRef(d.course))}"`)}
        </div>
        <div class="doc-sum"><span>Subtotal <b>${RM(c.subtotal)}</b></span><span>SST <b>${RM(c.sstAmount)}</b></span><span>Total <b>RM ${money2(c.total)}</b></span></div>
        <div class="form-actions"><button class="btn" id="docReset">Clear form</button><div style="display:flex;gap:8px;flex-wrap:wrap">${d.id && d.type === 'Quotation' ? '<button class="btn" id="toPI">Make proforma from this</button>' : ''}<button class="btn" id="docSave">${d.id ? 'Save changes' : 'Save'}</button><button class="btn primary" id="docPrint">Save &amp; print / PDF</button></div></div>
      </div>
      <div class="doc-preview" id="docPreview">${docHTML(d)}</div></div>`;
  },
  records(v, tabs) {
    let docs = Store.list('documents').slice().sort((a, b) => String(b.created || b.date).localeCompare(String(a.created || a.date)));
    const qq = (state.docSearch || '').toLowerCase();
    if (qq) docs = docs.filter(d => [d.ref, d.client, d.course, d.contact].join(' ').toLowerCase().includes(qq));
    if (state.docFilter) docs = docs.filter(d => d.type === state.docFilter);
    const all = Store.list('documents');
    v.innerHTML = `${tabs}
      <div class="grid kpis">${kpi('Total documents', all.length)}${kpi('Quotations', all.filter(d => d.type === 'Quotation').length)}${kpi('Proforma invoices', all.filter(d => d.type === 'Proforma Invoice').length)}${kpi('Pending follow-up', all.filter(d => ['Draft', 'Follow-up', 'Revised'].includes(d.status)).length, 'Draft, Follow-up or Revised')}${kpi('Emailed', all.filter(d => d.status === 'Emailed').length)}</div>
      <div class="card"><header><div class="filters"><label>Search<input id="docSearch" value="${esc(state.docSearch || '')}" placeholder="Client, course, ref no."></label>
        <div class="seg">${[['', 'All'], ['Quotation', 'Quotations'], ['Proforma Invoice', 'Proforma']].map(([k, l]) => `<button data-dfilter="${k}" class="${(state.docFilter || '') === k ? 'on' : ''}">${l}</button>`).join('')}</div></div><button class="btn sm" id="csvDocs">Export CSV</button></header>
        <div class="table-wrap"><table><thead><tr><th>Ref no.</th><th>Type</th><th>Date</th><th>Client</th><th>Course</th><th>Training</th><th class="num">Pax</th><th class="num">Total</th><th>Status</th><th>Payment</th><th></th></tr></thead>
        <tbody>${docs.map(d => { const p = payInfo(d); return `<tr><td><b>${esc(d.ref)}</b></td><td>${d.type === 'Quotation' ? 'QT' : 'PI'}</td><td>${fmtDate(d.date)}</td><td>${esc(d.client)}</td><td>${esc(d.course)}</td><td>${fmtShort(d.trainingStart)}</td><td class="num">${calcDoc(d).pax}</td><td class="num">${RM(d.total)}</td>
          <td>${pill(d.status || 'Draft', { Emailed: 'info', Confirmed: 'good', Cancelled: '', 'Follow-up': 'warning', Revised: 'warning', Draft: '' }[d.status])}</td><td>${d.type === 'Proforma Invoice' ? pill(d.payStatus || 'Not set', PAY_TONE[p.level]) : ''}</td>
          <td style="display:flex;gap:4px">${d.source === 'pinkdesk' ? `${d.pdfUrl ? `<a class="btn sm" target="_blank" rel="noopener" href="${esc(d.pdfUrl)}">PDF ↗</a>` : ''}${d.docUrl ? `<a class="btn sm" target="_blank" rel="noopener" href="${esc(d.docUrl)}">Edit Doc ↗</a>` : ''}` : `<button class="btn sm" data-open="${d.id}">Open</button><button class="btn sm" data-dstatus="${d.id}">Status</button>`}${d.type === 'Proforma Invoice' ? `<button class="btn sm" data-pay="${d.id}">Payment</button>` : ''}</td></tr>`; }).join('') || '<tr><td colspan="11" class="empty">No documents yet</td></tr>'}</tbody></table></div></div>`;
  },
  payments(v, tabs) {
    const rank = { urgent: 0, warn: 1, unset: 2, pending: 3, ok: 4, cancelled: 5 };
    let list = proformas().map(d => ({ d, p: payInfo(d) })).sort((a, b) => (rank[a.p.level] - rank[b.p.level]) || ((a.p.days ?? 9999) - (b.p.days ?? 9999)));
    const count = (l) => list.filter(x => x.p.level === l).length;
    if (state.payFilter) list = list.filter(x => x.p.level === state.payFilter);
    v.innerHTML = `${tabs}
      <div class="card small muted">Payment is tracked from the proforma invoice onwards. A proforma whose payment is not secured (grant approved, LOU/PO received or paid) is flagged <b>urgent</b> when the class starts within 7 days and <b>follow up</b> within 14 days. These also appear in Reminders.</div>
      <div class="filters"><div class="seg">${[['', 'All'], ['urgent', `Urgent (${count('urgent')})`], ['warn', `Follow up (${count('warn')})`], ['unset', `Not set (${count('unset')})`], ['pending', `Pending (${count('pending')})`], ['ok', `Secured (${count('ok')})`]].map(([k, l]) => `<button data-pfilter="${k}" class="${(state.payFilter || '') === k ? 'on' : ''}">${l}</button>`).join('')}</div></div>
      <div class="card"><div class="table-wrap"><table><thead><tr><th>Alert</th><th>Ref no.</th><th>Client</th><th>Course</th><th>Class</th><th class="num">Total</th><th>Method</th><th>Status</th><th>Date received</th><th></th></tr></thead>
      <tbody>${list.map(({ d, p }) => `<tr><td>${pill(PAY_LABEL[p.level], PAY_TONE[p.level])}</td><td>${esc(d.ref)}</td><td><b>${esc(d.client)}</b></td><td>${esc(d.course)}</td><td>${fmtShort(d.trainingStart)}${p.days !== null ? `<div class="small muted">${relDay(d.trainingStart)}</div>` : ''}</td><td class="num">${RM(d.total)}</td><td>${esc(d.payMethod || '')}</td><td>${esc(d.payStatus || '–')}</td><td>${fmtShort(d.payDate)}</td><td><button class="btn sm" data-pay="${d.id}">Update</button></td></tr>`).join('') || '<tr><td colspan="10" class="empty">No proforma invoices</td></tr>'}</tbody></table></div></div>`;
  },
  mount(v) {
    $$('[data-dtab]', v).forEach(b => b.onclick = () => { state.docTab = b.dataset.dtab; render(); });
    $$('[data-open]', v).forEach(b => b.onclick = () => { state.draft = { ...Store.get('documents', b.dataset.open) }; state.docTab = 'new'; render(); });
    $$('[data-dstatus]', v).forEach(b => b.onclick = () => docStatusForm(Store.get('documents', b.dataset.dstatus)));
    $$('[data-dfilter]', v).forEach(b => b.onclick = () => { state.docFilter = b.dataset.dfilter; render(); });
    $$('[data-pfilter]', v).forEach(b => b.onclick = () => { state.payFilter = b.dataset.pfilter; render(); });
    $('#docSearch')?.addEventListener('change', (e) => { state.docSearch = e.target.value; render(); });
    $('#useBuiltin')?.addEventListener('click', () => { state.builtin = true; render(); });
    $('#csvDocs')?.addEventListener('click', () => downloadCSV('documents.csv', Store.list('documents').map(d => ({ ...d, ...calcDoc(d), names: undefined })), ['ref', 'type', 'date', 'client', 'contact', 'email', 'phone', 'course', 'trainingStart', 'trainingEnd', 'pax', 'price', 'sst', 'total', 'status', 'payMethod', 'payStatus', 'payDate', 'preparedBy']));
    if ((state.docTab || 'new') !== 'new' || !$('#docPreview')) return;
    editing = true;
    const d = state.draft;
    const refresh = () => { const c = calcDoc(d); $('#docPreview').innerHTML = docHTML(d); $('.doc-sum').innerHTML = `<span>Subtotal <b>${RM(c.subtotal)}</b></span><span>SST <b>${RM(c.sstAmount)}</b></span><span>Total <b>RM ${money2(c.total)}</b></span>`; };
    $$('[data-k]', v).forEach(inp => inp.addEventListener('input', () => {
      const k = inp.dataset.k; d[k] = inp.value;
      if (k === 'course' || k === 'payMethod') { const co = courseOf(d.course); d.price = priceFor(d.course, d.payMethod) || d.price; if (k === 'course') d.hrdf = co?.hrdf || ''; const pr = $('[data-k="price"]'); if (pr) pr.value = d.price; const h = $('[data-k="hrdf"]'); if (h) h.value = d.hrdf; const rf = $('[data-k="ref"]'); if (rf) rf.placeholder = nextRef(d.course); }
      refresh();
    }));
    $$('[data-type]', v).forEach(b => b.onclick = () => { d.type = b.dataset.type; render(); });
    $('#fromIntake').onchange = (e) => { const i = Store.get('intakes', e.target.value); if (!i) return; Object.assign(d, { course: i.course, trainingStart: i.start, trainingEnd: i.end !== i.start ? i.end : '', hrdf: courseOf(i.course)?.hrdf || '', price: priceFor(i.course, d.payMethod), intake: i.id, client: d.client || (i.client !== 'Public' ? i.client : '') }); render(); };
    $('#docReset').onclick = () => { state.draft = newDocDraft(d.type); render(); };
    const save = async () => {
      if (!d.client || !d.course) { toast('Please fill in client and course'); return null; }
      const c = calcDoc(d);
      const now = new Date().toISOString();
      const rec = { ...d, ref: (d.ref || '').trim() || nextRef(d.course), pax: c.pax, subtotal: c.subtotal, sstAmount: c.sstAmount, total: c.total, created: d.created || now, createdBy: d.createdBy || Store.user?.email || '' };
      if (rec.type === 'Proforma Invoice' && !rec.payStatus) rec.payStatus = PAYMENT_STATUSES[rec.payMethod]?.[0] || '';
      rec.log = [...(d.log || []), { at: now, action: d.id ? 'Edited' : 'Created', by: Store.user?.email || '' }];
      const saved = await Store.save('documents', rec);
      state.draft = { ...saved };
      toast(`Saved ${saved.ref}`);
      return saved;
    };
    $('#docSave').onclick = () => save().then(() => render()).catch(alertErr);
    $('#docPrint').onclick = () => save().then((r) => { if (r) { render(); setTimeout(() => window.print(), 100); } }).catch(alertErr);
    $('#toPI')?.addEventListener('click', () => { const { id, log, created, createdBy, status, ...rest } = d; state.draft = { ...rest, type: 'Proforma Invoice', status: 'Draft', date: todayISO(), fromQuotation: id }; toast('Proforma ready with the same reference no. Check and save.'); render(); });
  },
};

function docStatusForm(d) {
  openModal(`Status: ${d.ref}`, `<div class="form-grid"><label>Status<select id="dsS">${DOC_STATUSES.map(s => `<option ${s === d.status ? 'selected' : ''}>${s}</option>`).join('')}</select></label><label class="full">Note<textarea id="dsN"></textarea></label></div>
    <h4 style="margin:14px 0 6px">History</h4>${(d.log || []).slice().reverse().map(l => `<div class="small">${fmtDate(String(l.at).slice(0, 10))} · ${esc(l.action)}${l.notes ? ' · ' + esc(l.notes) : ''}${l.by ? ' · ' + esc(l.by) : ''}</div>`).join('') || '<div class="small muted">No history</div>'}
    <div class="form-actions"><span></span><div style="display:flex;gap:8px"><button class="btn" data-close>Cancel</button><button class="btn primary" id="dsSave">Save</button></div></div>`);
  $('#dsSave').onclick = async () => { const st = $('#dsS').value, n = $('#dsN').value.trim(); await Store.save('documents', { ...d, status: st, log: [...(d.log || []), { at: new Date().toISOString(), action: 'Status: ' + st, notes: n, by: Store.user?.email || '' }] }).catch(alertErr); closeModal(); toast('Status updated'); };
}
function payForm(d) {
  if (d.source === 'pinkdesk') {
    const gen = Store.setting('pinkdeskUrl', '');
    openModal(`Payment: ${d.client}`, `<p>${esc(d.ref)} · ${esc(d.course)} · ${RM(d.total)}</p><p>Status now: <b>${esc(d.payStatus || 'Not set')}</b>${d.payDate ? ' (' + fmtDate(d.payDate) + ')' : ''}</p>
      <p class="small muted">This proforma was made in MTI Docs, so its payment is updated there (Payments page). The change shows here within a few seconds.</p>
      <div class="form-actions"><span>${d.pdfUrl ? `<a class="btn sm" target="_blank" rel="noopener" href="${esc(d.pdfUrl)}">PDF ↗</a>` : ''}</span><div style="display:flex;gap:8px"><button class="btn" data-close>Close</button>${gen ? `<a class="btn primary" target="_blank" rel="noopener" href="${esc(gen)}">Update in MTI Docs ↗</a>` : ''}</div></div>`);
    return;
  }
  const method = d.payMethod || PAYMENT_METHODS[0];
  openModal(`Payment: ${d.client}`, `<p class="small muted">${esc(d.ref)} · ${esc(d.course)} · ${RM(d.total)}</p><div class="form-grid">
    <label>Payment method<select id="pmM">${PAYMENT_METHODS.map(m => `<option ${m === method ? 'selected' : ''}>${m}</option>`).join('')}</select></label>
    <label>Status<select id="pmS"></select></label><label>Date received / approved<input type="date" id="pmD" value="${esc(d.payDate || '')}"></label><span></span>
    <label class="full">Notes (receipt, grant approval no., PO no.)<textarea id="pmN">${esc(d.payNotes || '')}</textarea></label></div>
    <div class="form-actions"><span></span><div style="display:flex;gap:8px"><button class="btn" data-close>Cancel</button><button class="btn primary" id="pmSave">Save</button></div></div>`);
  const fill = () => { const m = $('#pmM').value; $('#pmS').innerHTML = PAYMENT_STATUSES[m].map(s => `<option ${s === d.payStatus ? 'selected' : ''}>${s}</option>`).join(''); };
  $('#pmM').onchange = fill; fill();
  $('#pmSave').onclick = async () => {
    const m = $('#pmM').value, st = $('#pmS').value;
    const date = $('#pmD').value || (SECURED.includes(st) ? todayISO() : '');
    await Store.save('documents', { ...d, payMethod: m, payStatus: st, payDate: date, payNotes: $('#pmN').value.trim(), log: [...(d.log || []), { at: new Date().toISOString(), action: 'Payment: ' + st, notes: $('#pmN').value.trim(), by: Store.user?.email || '' }] }).catch(alertErr);
    closeModal(); toast('Payment updated');
  };
}
document.addEventListener('click', (e) => { const b = e.target.closest('[data-pay]'); if (b && !b.closest('.doc-layout')) { const d = Store.get('documents', b.dataset.pay); if (d) payForm(d); } });
let editing = false;

// ---------- settings & data ----------
VIEWS.settings = {
  title: 'Settings & data',
  render(v) {
    const s = Store.get('settings', 'app') || {};
    const val = (k) => esc(Store.setting(k, ''));
    const listCard = (kind, title, cols) => `<div class="card"><header><h3>${title} <span class="muted">(${Store.list(kind).length})</span></h3><button class="btn sm" data-add="${kind}">+ Add</button></header><div class="table-wrap" style="max-height:320px"><table><thead><tr>${cols.map(c => `<th>${c[1]}</th>`).join('')}<th></th></tr></thead>
      <tbody>${Store.list(kind).map(r => `<tr>${cols.map(c => `<td>${esc(r[c[0]])}</td>`).join('')}<td><button class="btn sm" data-edit="${kind}:${r.id}">Edit</button></td></tr>`).join('') || `<tr><td colspan="${cols.length + 1}" class="empty">None</td></tr>`}</tbody></table></div></div>`;
    const has2027 = Store.list('intakes').some(i => String(i.start).startsWith('2027') && i.source === 'calendar2027');
    v.innerHTML = `
      ${s.demo ? `<div class="card"><header><div><h3>You are looking at sample data</h3><p>Clear it before entering real records. Courses, staff and trainers are kept.</p></div><button class="btn danger" id="clearDemo">Clear sample records</button></header></div>` : ''}
      ${!Store.list('courses').length ? `<div class="card"><header><div><h3>Start with the MKRS course list, staff and trainers</h3><p>Loads ${COURSES.length} courses with codes, HRDC / non-HRDC fees and HRDF numbers, plus staff and trainer names.</p></div><button class="btn primary" id="loadLists">Load starter lists</button></header></div>` : ''}
      <div class="card"><header><div><h3>Import sales report (Excel)</h3><p>Choose the yearly "Sales Report" workbook as it is (monthly sheets JAN–DEC + SUMMARY). Part A, Part B and monthly targets are read automatically. Importing a year again replaces that year.</p></div></header>
        <div class="filters"><label>Sales report .xlsx<input type="file" id="xlsxFile" accept=".xlsx,.xls"></label></div><p id="xlsxMsg" class="small muted">${esc(state.importMsg || '')}</p></div>
      <div class="card"><header><div><h3>Training calendar 2027</h3><p>Adds every public class in the 2027 calendar (${CALENDAR_2027.length} classes) to Intakes and the trainer schedule, without trainers. Classes already added are skipped.</p></div><button class="btn ${has2027 ? '' : 'primary'}" id="load2027">${has2027 ? 'Add missing 2027 classes' : 'Add 2027 calendar'}</button></header></div>
      <div class="card"><header><div><h3>Import other lists from Excel (CSV)</h3><p>In Excel: File › Save As › CSV. First row must be column names.</p></div></header>
        <div class="filters"><label>Import into<select id="impKind"><option value="intakes">Class intakes (start, end, course, trainer, venue, client, capacity, registered, attended, status)</option><option value="leads">CRM leads (company, contact, phone, course, pax, value, stage, owner)</option><option value="pettycash">Petty cash (date, staff, purpose, amount, receipt)</option><option value="reminders">Diary / meetings (date, time, particulars, venue, PIC)</option></select></label>
          <label>CSV file<input type="file" id="impFile" accept=".csv,text/csv"></label></div><p id="impMsg" class="small muted"></p></div>
      <div class="card"><header><div><h3>Company details for quotations &amp; proforma invoices</h3><p>Pre-filled from your current Google Docs templates</p></div></header><form id="coForm" class="form-grid">
        <label>Company name<input name="company" value="${val('company')}"></label><label>Registration no.<input name="companyReg" value="${val('companyReg')}"></label>
        <label class="full">Address<textarea name="companyAddress">${val('companyAddress')}</textarea></label>
        <label class="full">Phone / email / website line<textarea name="companyContact">${val('companyContact')}</textarea></label>
        <label>Service tax no.<input name="sstNo" value="${val('sstNo')}"></label><label>SST rate (%)<input name="sstRate" type="number" step="any" value="${val('sstRate')}"></label>
        <label>Bank<input name="bankName" value="${val('bankName')}"></label><label>Account no.<input name="bankAccount" value="${val('bankAccount')}"></label>
        <label class="full">Default venue<textarea name="venue">${val('venue')}</textarea></label>
        <label class="full">MTI Docs generator link (Apps Script web app URL)<input name="pinkdeskUrl" value="${val('pinkdeskUrl')}" placeholder="https://script.google.com/macros/s/.../exec"></label>
        <label>Reference prefix (backup generator)<input name="refPrefix" value="${val('refPrefix')}"></label><label>Last reference no. used (backup generator)<input name="lastRefNo" type="number" value="${val('lastRefNo')}"></label>
        <label class="full">Quotation: "Inclusive of" text<textarea name="quoteInclusive" rows="6">${val('quoteInclusive')}</textarea></label>
        <label class="full">Quotation: terms and conditions<textarea name="quoteTerms" rows="7">${val('quoteTerms')}</textarea></label>
        <label class="full">Quotation: disclaimer<textarea name="quoteDisclaimer">${val('quoteDisclaimer')}</textarea></label>
        <label class="full">Proforma: notes<textarea name="proformaNotes" rows="10">${val('proformaNotes')}</textarea></label>
        <div class="full"><button class="btn primary">Save company details</button></div></form></div>
      ${listCard('courses', 'Courses', [['code', 'Code'], ['name', 'Course'], ['days', 'Days'], ['fee', 'Non-HRDC'], ['feeHRDC', 'HRDC'], ['hrdf', 'HRDF no.']])}
      <div class="grid two">${listCard('staff', 'Staff', [['name', 'Name'], ['role', 'Role'], ['email', 'Login email'], ['phone', 'WhatsApp']])}${listCard('trainers', 'Trainers', [['name', 'Name'], ['expertise', 'Expertise']])}</div>
      <div class="card"><header><h3>Backup &amp; app</h3></header>
        <p class="small muted">Data is stored ${Store.backend === 'supabase' ? 'in your shared cloud database (Supabase). Everyone signed in sees the same data live.' : '<b>only in this browser</b>. Connect the shared database (see the setup guide) so all staff see the same data.'}</p>
        <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" id="expAll">Download full backup</button><label class="btn" style="flex-direction:row">Restore backup<input type="file" id="impAll" accept=".json" hidden></label>
        <button class="btn" data-openlook>🎨 My colours / dark mode</button>${Store.backend === 'local' ? '<button class="btn danger" id="resetDemo">Reset sample data</button>' : '<button class="btn" id="logout">Sign out</button>'}</div></div>`;
  },
  mount(v) {
    $('#coForm').onsubmit = async (e) => { e.preventDefault(); const f = Object.fromEntries(new FormData(e.target)); f.sstRate = Number(f.sstRate) || 0; f.lastRefNo = Number(f.lastRefNo) || 0; await Store.save('settings', { ...(Store.get('settings', 'app') || {}), ...f, id: 'app' }).catch(alertErr); toast('Company details saved'); };
    $('#clearDemo')?.addEventListener('click', async () => {
      if (!await ask('Remove all sample sales, targets, classes, leads, reminders, petty cash and documents?')) return;
      for (const k of ['salesLines', 'targets', 'intakes', 'leads', 'reminders', 'pettycash', 'documents']) await Store.clearKind(k);
      await Store.save('settings', { ...(Store.get('settings', 'app') || {}), id: 'app', demo: false }); toast('Sample records cleared');
    });
    $('#loadLists')?.addEventListener('click', async () => { const l = seedLists(); for (const k of ['courses', 'staff', 'trainers', 'subscriptions']) if (!Store.list(k).length) await Store.saveMany(k, l[k].map(({ id, ...r }) => r)); toast('Starter lists loaded'); });
    $('#load2027').onclick = async () => {
      const have = new Set(Store.list('intakes').map(i => i.course + '|' + i.start));
      const rows = CALENDAR_2027.map(([code, a, b]) => { const c = Store.list('courses').find(x => x.code === code) || COURSES.find(x => x.code === code); return { course: c.name, client: 'Public', start: '2027-' + a, end: '2027-' + b, venue: 'MKRS Training Institute, Bangi', trainer: '', pic: '', capacity: code === 'WAH' ? 25 : 16, registered: 0, attended: 0, status: 'Confirmed', payment: 'Not invoiced', catering: 'Not arranged', source: 'calendar2027' }; }).filter(r => !have.has(r.course + '|' + r.start));
      if (!rows.length) { toast('All 2027 classes are already in'); return; }
      if (!await ask(`Add ${rows.length} classes from the 2027 training calendar?`)) return;
      await Store.saveMany('intakes', rows); toast(`Added ${rows.length} classes for 2027`);
    };
    $('#xlsxFile').onchange = async (e) => {
      const file = e.target.files[0]; if (!file) return;
      const msg = $('#xlsxMsg'); msg.textContent = 'Reading workbook…';
      try {
        const XLSX = await loadXLSX();
        const wb = XLSX.read(await file.arrayBuffer(), { type: 'array' });
        const r = parseSalesReport(XLSX, wb);
        if (!r.lines.length) throw new Error('No monthly sales sheets found (expected sheets titled like "JANUARY 2026 SALES").');
        const year = r.year;
        const A = sum(r.lines.filter(l => l.part === 'A'), 'actSales'), B = sum(r.lines.filter(l => l.part === 'B'), 'actSales');
        if (!await ask(`${year}: ${r.lines.length} lines from ${r.months} months, Part A ${RM(A)}, Part B ${RM(B)}, ${r.targets.length} monthly targets. Replace all ${year} sales and targets with this?`)) { msg.textContent = 'Cancelled.'; return; }
        await Store.removeMany('salesLines', linesOf(year).map(l => l.id));
        await Store.saveMany('salesLines', r.lines);
        if (r.targets.length) { await Store.removeMany('targets', Store.list('targets').filter(t => num(t.year) === year).map(t => t.id)); await Store.saveMany('targets', r.targets); }
        state.year = year;
        state.importMsg = `Imported ${year}: ${r.lines.length} lines, Part A ${RM(A)}, Part B ${RM(B)}, total ${RM(A + B)}.`; toast('Sales report imported'); render();
      } catch (err) { console.error(err); msg.textContent = 'Import failed: ' + err.message; }
      e.target.value = '';
    };
    $('#impFile').onchange = async (e) => {
      const file = e.target.files[0]; if (!file) return;
      const kind = $('#impKind').value;
      try { const rows = mapRows(kind, parseCSV(await file.text())); if (!rows.length) throw new Error('No rows recognised. Check the column names.'); if (!await ask(`Import ${rows.length} ${kind} rows?`)) return; await Store.saveMany(kind, rows); addMissingLists(rows); $('#impMsg').textContent = `Imported ${rows.length} rows into ${kind}.`; toast('Import complete'); }
      catch (err) { $('#impMsg').textContent = 'Import failed: ' + err.message; }
      e.target.value = '';
    };
    $('#expAll').onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(Store.exportAll(), null, 1)], { type: 'application/json' })); a.download = `mti-dashboard-backup-${todayISO()}.json`; a.click(); };
    $('#impAll').onchange = async (e) => { const f = e.target.files[0]; if (!f || !await ask('Replace ALL data with this backup?')) return; try { await Store.importAll(JSON.parse(await f.text())); toast('Backup restored'); } catch (err) { alertErr(err); } };
    $('#resetDemo')?.addEventListener('click', () => ask('Reset this browser back to the sample data?').then(ok => ok && Store.resetDemo()));
    $('#logout')?.addEventListener('click', () => Store.logout());
  },
};

// Excel sales report reader (format: monthly sheets "JANUARY 2026 SALES" with PART A planning/actual and PART B, plus SUMMARY targets)
async function loadXLSX() {
  if (window.XLSX) return window.XLSX;
  const load = (src) => new Promise((res, rej) => { const sc = document.createElement('script'); sc.src = src; sc.onload = res; sc.onerror = rej; document.head.appendChild(sc); });
  try { await load('vendor/xlsx.full.min.js'); } catch { try { await load('https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js'); } catch { throw new Error('Could not load the Excel reader. Check the internet connection.'); } }
  return window.XLSX;
}
function parseSalesReport(XLSX, wb) {
  const MN = ['JANUARY', 'FEBRUARY', 'MARCH', 'APRIL', 'MAY', 'JUNE', 'JULY', 'AUGUST', 'SEPTEMBER', 'OCTOBER', 'NOVEMBER', 'DECEMBER'];
  const lines = [], targets = []; let year = null, months = 0;
  const txt = (v) => (v == null ? '' : String(v)).trim();
  for (const name of wb.SheetNames) {
    const ws = wb.Sheets[name]; if (!ws['!ref']) continue;
    const off = XLSX.utils.decode_range(ws['!ref']).s.c;
    const rows = XLSX.utils.sheet_to_json(ws, { header: 1, defval: null, raw: true }).map(r => Array(off).fill(null).concat(r));
    let month = null;
    for (const r of rows.slice(0, 6)) for (const c of r) { const m = txt(c).toUpperCase().match(/^(JANUARY|FEBRUARY|MARCH|APRIL|MAY|JUNE|JULY|AUGUST|SEPTEMBER|OCTOBER|NOVEMBER|DECEMBER)\s+(\d{4})\s+SALES/); if (m) { month = MN.indexOf(m[1]) + 1; year = Number(m[2]); } }
    if (month) {
      months++;
      let part = 'A', inTable = false;
      for (const r of rows) {
        const b = txt(r[1]);
        if (b.toUpperCase() === 'PART B') { part = 'B'; inTable = false; continue; }
        if (r.some(c => txt(c) === 'No of Class')) { inTable = true; continue; }
        if (r.some(c => txt(c) === 'Total')) { inTable = false; continue; }
        if (!inTable || !b) continue;
        const course = canonicalCourse(b);
        if (part === 'A') lines.push({ year, month, part, course, fee: num(r[2]), planClasses: num(r[3]), planPax: num(r[4]), planSales: Math.round(num(r[5]) * 100) / 100, actClasses: num(r[6]), actPax: num(r[7]), actSales: Math.round(num(r[8]) * 100) / 100, notes: txt(r[9]) });
        else lines.push({ year, month, part, course, fee: num(r[2]), actClasses: num(r[3]), actPax: num(r[4]), actSales: Math.round(num(r[5]) * 100) / 100, notes: '' });
      }
    } else if (/SUMMARY/i.test(name)) {
      let part = null; const seen = {};
      for (const r of rows) {
        const a = txt(r[0]).toUpperCase();
        const t = rows.length && txt(rows[0][0]).match(/(\d{4})/); if (t && !year) year = Number(t[1]);
        if (a === 'PART A') part = 'A'; else if (a === 'PART B') part = 'B'; else if (a === 'A + B') part = null;
        if (a === 'TARGET' && part && !seen[part]) { seen[part] = true; for (let m = 1; m <= 12; m++) if (num(r[m])) targets.push({ year: null, part, month: m, amount: Math.round(num(r[m]) * 100) / 100 }); }
      }
    }
  }
  targets.forEach(t => t.year = year);
  return { year, lines, targets, months };
}

// CSV import
function parseCSV(text) {
  const rows = []; let row = [], f = '', q = false;
  text = text.replace(/^﻿/, '');
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
    else if (c === '"') q = true;
    else if (c === ',') { row.push(f); f = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(f); rows.push(row); row = []; f = ''; }
    else f += c;
  }
  if (f || row.length) { row.push(f); rows.push(row); }
  return rows.filter(r => r.some(x => x.trim()));
}
const ALIASES = { date: ['date', 'invoice date', 'tarikh', 'sales date'], start: ['start', 'start date', 'date', 'from'], end: ['end', 'end date', 'to'], course: ['course', 'course name', 'programme', 'program', 'training', 'title'], client: ['client', 'company', 'customer', 'client name'], company: ['company', 'client', 'organisation', 'organization'], pax: ['pax', 'participants', 'no of pax', 'qty'], amount: ['amount', 'total', 'sales', 'value', 'amount (rm)', 'rm'], value: ['value', 'amount', 'est. value', 'deal value'], by: ['by', 'sales person', 'salesperson', 'pic'], trainer: ['trainer', 'facilitator'], registered: ['registered', 'register', 'registration'], attended: ['attended', 'attend', 'attendance'], capacity: ['capacity', 'max pax', 'seats'], stage: ['stage', 'status'], status: ['status'], owner: ['owner', 'pic', 'sales person'], staff: ['staff', 'name', 'claimant'], receipt: ['receipt', 'receipt status'], year: ['year'], contact: ['contact', 'contact person', 'name'], due: ['date', 'date / day', 'tarikh', 'due'], title: ['particulars', 'title', 'event', 'meeting'], time: ['time', 'masa'], venue: ['venue', 'tempat', 'location'] };
function parseDateAny(v) {
  v = String(v).trim(); if (!v) return '';
  if (/^\d{4}-\d{1,2}-\d{1,2}/.test(v)) { const [y, m, d] = v.slice(0, 10).split('-'); return `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`; }
  let m = v.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})$/); // Malaysian DD/MM/YYYY
  if (m) { const y = m[3].length === 2 ? '20' + m[3] : m[3]; return `${y}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`; }
  if (/^\d{5}$/.test(v)) return isoD(new Date(Date.UTC(1899, 11, 30) + Number(v) * 864e5)); // Excel serial
  const d = new Date(v); return isNaN(d) ? '' : isoD(d);
}
function mapRows(kind, rows) {
  const head = rows[0].map(h => h.trim().toLowerCase());
  const keys = FIELDS[kind].map(f => f[0]);
  const idx = {};
  for (const k of keys) { const names = [k.toLowerCase(), ...(ALIASES[k] || [])]; const i = head.findIndex(h => names.includes(h)); if (i >= 0) idx[k] = i; }
  if (!Object.keys(idx).length) throw new Error('None of the column names matched. Expected: ' + keys.join(', '));
  return rows.slice(1).map(r => {
    const o = {};
    for (const [k, label, type] of FIELDS[kind]) if (k in idx) {
      let v = (r[idx[k]] ?? '').trim();
      if (type === 'number') v = Number(v.replace(/[^\d.-]/g, '')) || 0;
      if (type === 'date') v = parseDateAny(v);
      o[k] = v;
    }
    if (kind === 'intakes') { o.end ||= o.start; o.status ||= daysFrom(o.start) < 0 ? 'Completed' : 'Confirmed'; }
    if (kind === 'leads') o.stage ||= 'New';
    if (kind === 'pettycash') o.receipt ||= 'Pending';
    if (kind === 'reminders') { o.type ||= 'Meeting'; o.done = daysFrom(o.due || todayISO()) < 0; }
    return o;
  }).filter(o => Object.values(o).some(Boolean));
}
function addMissingLists(rows) {
  const add = (kind, names) => { const have = new Set(Store.list(kind).map(x => x.name)); const n = [...new Set(names.filter(Boolean))].filter(x => !have.has(x)).map(name => ({ name })); if (n.length) Store.saveMany(kind, n); };
  add('courses', rows.map(r => r.course)); add('trainers', rows.map(r => r.trainer));
}
function downloadCSV(name, rows, cols) {
  const q = (v) => /[",\n]/.test(String(v ?? '')) ? `"${String(v).replace(/"/g, '""')}"` : String(v ?? '');
  const csv = '﻿' + [cols.join(','), ...rows.map(r => cols.map(c => q(r[c])).join(','))].join('\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = name; a.click();
}

// ---------- router ----------
// ---------- personal look (colour theme per staff) ----------
const LOOKS = {
  Navy: ['#0e3d7e', '#1b64be', '#e8f1fd', '#84b9f3', '#519ced', '#1d2a3d'],
  Teal: ['#0b5c57', '#0f7f76', '#e3f5f3', '#7fd6cc', '#2fb3a6', '#16302d'],
  Green: ['#1d5e2a', '#2b7d3c', '#e8f5ea', '#8fd49b', '#4cb860', '#1a2e1d'],
  Purple: ['#4b2a8a', '#6040c8', '#efeafd', '#b9a6f5', '#8c74ec', '#2a2240'],
  Pink: ['#8a1f57', '#b8327a', '#fcebf4', '#f3a6cd', '#e06aa5', '#3a1f2e'],
  Maroon: ['#7d1d1d', '#a82e2e', '#fbeaea', '#f0a3a3', '#e06464', '#3a1f1f'],
  Orange: ['#8a3c0b', '#b5520e', '#fdf0e6', '#f5b98c', '#e8863f', '#3a2a1d'],
  Charcoal: ['#1f2937', '#374151', '#eef0f3', '#d1d5db', '#9ca3af', '#2a2d33'],
};
const lsGet = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
function currentLook() { const me = myStaff(); return { accent: me?.accent || lsGet('mti-accent') || 'Navy', mode: me?.mode || lsGet('mti-theme') || 'auto', tint: (me?.tint ?? lsGet('mti-tint')) !== 'off' }; }
function applyLook(look = currentLook()) {
  const r = document.documentElement;
  if (look.mode === 'dark' || look.mode === 'light') r.dataset.theme = look.mode; else r.removeAttribute('data-theme');
  const dark = r.dataset.theme === 'dark' || (!r.dataset.theme && matchMedia('(prefers-color-scheme: dark)').matches);
  const c = LOOKS[look.accent] || LOOKS.Navy, o = dark ? 3 : 0;
  r.style.setProperty('--brand', c[o]); r.style.setProperty('--brand-2', c[o + 1]); r.style.setProperty('--accent-soft', c[o + 2]);
  const mix = (a, b, t) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.substr(i, 2), 16) * t + parseInt(b.substr(i, 2), 16) * (1 - t)).toString(16).padStart(2, '0')).join('');
  const tint = c[o + 1], k = look.tint === false ? 0 : 1;
  const set = dark ? { '--bg': mix(tint, '#111214', .07 * k), '--surface-2': mix(tint, '#202124', .08 * k), '--border': mix(tint, '#2c2f34', .15 * k), '--sidebar-bg': mix(tint, '#191919', .08 * k) }
    : { '--bg': mix(tint, '#f7f8fb', .14 * k), '--surface-2': mix(tint, '#f8f9fc', .07 * k), '--border': mix(tint, '#e3e7ef', .14 * k), '--sidebar-bg': mix(tint, '#ffffff', .09 * k) };
  for (const [key, val] of Object.entries(set)) r.style.setProperty(key, val);
}
matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', () => applyLook());
function openLook() {
  const look = currentLook();
  let saved = false;
  const draw = () => {
    $('#modalBody').innerHTML = `<p class="small muted" style="margin-top:0">Only changes how the dashboard looks for you${myStaff() ? ` (${esc(myStaff().name)}), on every device you sign in on` : ' on this device'}.</p>
      <p><b>Colour</b></p><div class="swatches">${Object.entries(LOOKS).map(([n, c]) => `<button type="button" data-look="${n}" class="${look.accent === n ? 'on' : ''}"><i style="background:${c[1]}"></i>${n}</button>`).join('')}</div>
      <p><b>Light or dark</b></p><div class="seg">${[['auto', 'Follow device'], ['light', 'Light'], ['dark', 'Dark']].map(([k, l]) => `<button type="button" data-mode="${k}" class="${look.mode === k ? 'on' : ''}">${l}</button>`).join('')}</div>
      <p><b>Background</b></p><div class="seg">${[[true, 'Tinted with my colour'], [false, 'Plain grey']].map(([k, l]) => `<button type="button" data-tint="${k}" class="${look.tint === k ? 'on' : ''}">${l}</button>`).join('')}</div>
      <div class="form-actions"><div></div><div style="display:flex;gap:8px"><button class="btn" data-close>Cancel</button><button class="btn primary" id="lookSave">Save</button></div></div>`;
    $$('[data-look]').forEach(b => b.onclick = () => { look.accent = b.dataset.look; applyLook(look); draw(); });
    $$('[data-mode]').forEach(b => b.onclick = () => { look.mode = b.dataset.mode; applyLook(look); draw(); });
    $$('[data-tint]').forEach(b => b.onclick = () => { look.tint = b.dataset.tint === 'true'; applyLook(look); draw(); });
    $('#lookSave').onclick = async () => {
      saved = true;
      lsSet('mti-accent', look.accent); lsSet('mti-theme', look.mode); lsSet('mti-tint', look.tint ? 'on' : 'off');
      const me = myStaff(); if (me) await Store.save('staff', { ...me, accent: look.accent, mode: look.mode, tint: look.tint ? 'on' : 'off' }).catch(alertErr);
      closeModal(); toast('Your colours are saved'); render();
    };
  };
  openModal('My colours', ''); draw();
  const obs = new MutationObserver(() => { if ($('#modal').classList.contains('hidden')) { obs.disconnect(); if (!saved) applyLook(); } });
  obs.observe($('#modal'), { attributes: true, attributeFilter: ['class'] });
}
document.addEventListener('click', (e) => { if (e.target.closest('[data-openlook]')) openLook(); });

let route = 'home';
function render() {
  editing = false;
  const view = VIEWS[route] || VIEWS.home;
  $('#pageTitle').textContent = view.title;
  $('#pageActions').innerHTML = view.actions || '';
  $$('#nav a').forEach(a => a.classList.toggle('active', a.dataset.route === route));
  const v = $('#view');
  view.render(v);
  view.mount?.(v);
  $('#demoBanner').classList.toggle('hidden', !Store.setting('demo', false));
  const rc = allReminders().filter(r => daysFrom(r.due) <= 0).length;
  $('#remBadge').textContent = rc; $('#remBadge').classList.toggle('hidden', !rc);
  const pc = sum(pendingReceiptsByStaff(), 'count');
  const cpc = cpReminders().filter(r => daysFrom(r.due) <= 7).length;
  $('#cpBadge').textContent = cpc; $('#cpBadge').classList.toggle('hidden', !cpc);
  const sbc = subReminders().filter(r => daysFrom(r.due) <= 0).length;
  $('#subBadge').textContent = sbc; $('#subBadge').classList.toggle('hidden', !sbc);
  $('#pcBadge').textContent = pc; $('#pcBadge').classList.toggle('hidden', !pc);
}
function go() { route = (location.hash || '#home').slice(1); $('#sidebar').classList.remove('open'); hideTip(); render(); window.scrollTo(0, 0); }
window.addEventListener('hashchange', go);
$('#menuBtn').onclick = () => $('#sidebar').classList.toggle('open');
let rt; window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => !editing && render(), 200); });

async function start() {
  applyLook({ accent: lsGet('mti-accent') || 'Navy', mode: lsGet('mti-theme') || 'auto', tint: lsGet('mti-tint') !== 'off' });
  const { needsLogin } = await Store.init();
  if (needsLogin) {
    $('#login').classList.remove('hidden');
    $('#loginForm').onsubmit = async (e) => {
      e.preventDefault(); const f = new FormData(e.target);
      try { await Store.login(f.get('email'), f.get('password')); $('#login').classList.add('hidden'); await boot(); }
      catch (err) { $('#loginError').textContent = err.message; }
    };
    return;
  }
  await boot();
}
async function boot() {
  await Store.load();
  applyLook();
  $('#app').classList.remove('hidden');
  $('#syncState').textContent = Store.backend === 'supabase' ? 'Live · shared database' : 'This device only';
  $('#syncState').classList.toggle('local', Store.backend !== 'supabase');
  $('#who').textContent = Store.user?.email || '';
  Store.onChange(() => { if (!editing && $('#modal').classList.contains('hidden')) render(); else if (!editing) setTimeout(() => $('#modal').classList.contains('hidden') && render(), 0); });
  $('#modal').addEventListener('transitionend', () => {});
  go();
}
// re-render after a modal closes so changes from others appear
new MutationObserver(() => { if ($('#modal').classList.contains('hidden') && !editing) render(); }).observe($('#modal'), { attributes: true, attributeFilter: ['class'] });
if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
start().catch(err => { document.body.innerHTML = `<div class="login"><div class="login-card"><h1>Could not start</h1><p class="error">${esc(err.message)}</p></div></div>`; });
