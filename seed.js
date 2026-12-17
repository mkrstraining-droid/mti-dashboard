// Starting lists (real course catalogue, staff and trainer names) plus made-up sample records
// so every screen has something to show before real data is imported.
import { COURSES } from './catalog.js';

let s = 42;
const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
const pick = (a) => a[Math.floor(rnd() * a.length)];
const id = () => 'demo-' + Math.floor(rnd() * 1e12).toString(36);
const iso = (d) => { const x = new Date(d.getTime() - d.getTimezoneOffset() * 6e4); return x.toISOString().slice(0, 10); };
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };

export function seedLists() {
  return {
    courses: COURSES.map(c => ({ ...c, id: id() })),
    staff: [
      ['Juliza', 'Training Admin'], ['Iskandar', 'Marketing'], ['Fatin', 'Contract & Certification'], ['Amalina', 'Admin & Finance'], ['Farhan', 'Sales & Business Development'],
      ['Zul Fikry', 'Trainer'], ['Vinix', 'Trainer'], ['Anis Fadhli', 'Director'], ['Fazlin', 'Trainer'],
    ].map(([name, role]) => ({ id: id(), name, role, phone: '', email: '' })),
    trainers: ['Zul Fikry', 'Vinix', 'Fazlin', 'Anis Fadhli'].map(name => ({ id: id(), name, phone: '', expertise: '' })),
    subscriptions: ['Claude', 'ChatGPT', 'Brevo'].map(name => ({ id: id(), name, plan: '', amount: '', currency: 'USD', cycle: 'Monthly', nextDue: '', paidBy: '', status: 'Active' })),
  };
}

export function seedData() {
  s = 42;
  const lists = seedLists();
  const { courses, staff, trainers } = lists;
  const partA = courses.filter(c => ['BSE', 'ISE', 'BSI', 'ISI', 'ASI', 'BSS', 'ISS', 'ASS', 'WAH', 'AESP', 'OSHC', 'PTOS'].includes(c.code));
  const today = new Date();
  const salesLines = [], targets = [];
  for (const year of [2024, 2025, 2026]) {
    const g = { 2024: 0.8, 2025: 0.9, 2026: 1 }[year];
    for (let m = 1; m <= 12; m++) {
      const done = new Date(year, m - 1, 1) <= today;
      for (const c of partA) {
        const planClasses = c.code === 'BSE' ? 2 : 1, planPax = planClasses * (c.code === 'WAH' ? 25 : 16);
        const fee = c.fee;
        const actPax = done ? Math.round(planPax * g * (0.1 + rnd() * 0.7)) : 0;
        salesLines.push({ id: id(), year, month: m, part: 'A', course: c.name, fee, planClasses, planPax, planSales: Math.round(planPax * fee), actClasses: done && actPax ? planClasses : 0, actPax, actSales: Math.round(actPax * fee), notes: '' });
      }
      if (done) {
        const pax = Math.round(2 + rnd() * 10 * g);
        salesLines.push({ id: id(), year, month: m, part: 'B', course: 'MAIWP', fee: 9996, actClasses: 1, actPax: pax, actSales: pax * 9996, notes: '' });
        if (rnd() < 0.6) salesLines.push({ id: id(), year, month: m, part: 'B', course: pick(['In-house Scaffold Awareness', 'In-house WAH', 'AESP-R', 'Sales Merchandise']), fee: 0, actClasses: 1, actPax: Math.round(10 + rnd() * 20), actSales: Math.round((3 + rnd() * 20) * 1000), notes: '' });
      }
      targets.push({ id: id(), year, part: 'A', month: m, amount: Math.round(2750000 * g / 12) });
      targets.push({ id: id(), year, part: 'B', month: m, amount: Math.round(2250000 * g / 12) });
    }
  }

  const intakes = [];
  const start = new Date(today.getFullYear(), today.getMonth() - 3, 1);
  for (let d = new Date(start); d < addDays(today, 80); d = addDays(d, 2 + Math.floor(rnd() * 4))) {
    if (d.getDay() === 0 || d.getDay() === 6) continue;
    const c = pick(partA);
    const cap = c.code === 'WAH' ? 25 : 16;
    const reg = Math.min(cap, 3 + Math.floor(rnd() * (cap - 2)));
    const past = d < today;
    intakes.push({
      id: id(), course: c.name, client: 'Public', start: iso(d), end: iso(addDays(d, c.days - 1)),
      venue: 'MKRS Training Institute, Bangi', trainer: pick(trainers).name, capacity: cap, registered: reg,
      attended: past ? reg - Math.floor(rnd() * 3) : 0,
      status: past ? 'Completed' : (rnd() < 0.08 ? 'Postponed' : 'Confirmed'),
      payment: past ? 'Paid' : pick(['Pending', 'Partial', 'Paid']),
      catering: past ? 'Confirmed' : pick(['Not arranged', 'Requested', 'Confirmed']),
      pic: 'Juliza',
    });
  }

  const clients = ['Sample Engineering Sdn Bhd', 'Contoh Construction Sdn Bhd', 'Demo Petrochem Sdn Bhd', 'Test Plant Services'];
  const stages = ['New', 'Contacted', 'Quotation sent', 'Negotiation', 'Won', 'Lost'];
  const leads = Array.from({ length: 18 }, () => ({
    id: id(), company: pick(clients), contact: 'Contact person', phone: '', course: pick(partA).name,
    pax: 3 + Math.floor(rnd() * 20), value: Math.round((3 + rnd() * 40)) * 1000, stage: pick(stages), owner: pick(['Iskandar', 'Farhan', 'Juliza']),
    source: pick(['Website', 'Referral', 'WhatsApp', 'HRD Corp portal', 'Repeat client', 'Event']), nextAction: iso(addDays(today, Math.floor(rnd() * 14) - 3)), notes: '',
  }));

  const reminders = [];
  for (let n = -1; n <= 2; n++) {
    const first = new Date(today.getFullYear(), today.getMonth() + n, 1);
    reminders.push({ id: id(), title: 'Submit monthly slides', type: 'Monthly slides', due: iso(addDays(new Date(first.getFullYear(), first.getMonth() + 1, 0), -2)), owner: 'All staff', done: n < 0, notes: '' });
  }
  // Operational weekly meeting: every other Friday, 9.30am
  let k = 0;
  for (let d = addDays(today, -14); d < addDays(today, 45); d = addDays(d, 1)) {
    if (d.getDay() === 5 && (k++ % 2 === 0)) reminders.push({ id: id(), title: 'MTI Operational Weekly Meeting', type: 'Meeting', due: iso(d), time: '9:30am', venue: 'Level 1, Training Room', owner: 'All', done: d < today, notes: '' });
  }

  const pettycash = Array.from({ length: 14 }, () => ({
    id: id(), date: iso(addDays(today, -Math.floor(rnd() * 40))), staff: pick(staff).name,
    purpose: pick(['Courier', 'Printing training materials', 'Parking & toll', 'Refreshments', 'Stationery', 'Grab to client site']),
    amount: Math.round(10 + rnd() * 240), receipt: rnd() < 0.6 ? 'Submitted' : 'Pending', notes: '',
  }));

  const amt = { Claude: 20, ChatGPT: 20, Brevo: 25 };
  const subscriptions = lists.subscriptions.map((x, n) => ({ ...x, plan: x.name === 'Brevo' ? 'Starter' : 'Pro / Plus', amount: amt[x.name], nextDue: iso(addDays(today, [-1, 4, 16][n])), paidBy: ['Iskandar', 'Amalina', 'Iskandar'][n] }));
  const subpayments = subscriptions.map((x, n) => ({ id: id(), sub: x.id, name: x.name, period: iso(addDays(today, [-31, -26, -14][n])), amount: x.amount, currency: 'USD', paidOn: iso(addDays(today, [-31, -26, -14][n])), paidBy: x.paidBy, receipt: n === 0 ? 'Shared' : 'Pending' }));
  const tasks = [
    ['Update intake list for January classes', 'Juliza', 1, 'High'], ['Follow up quotation with MAIWP', 'Farhan', 0, 'High'], ['Prepare certificates for last week\'s BSE class', 'Fatin', 3, 'Normal'],
    ['Post January course promo on social media', 'Iskandar', 2, 'Normal'], ['Reconcile petty cash for December', 'Amalina', -1, 'High'], ['Check scaffold tubes & PPE stock', 'Zul Fikry', 5, 'Normal'],
    ['Review monthly sales slides', 'Anis Fadhli', 4, 'Normal'], ['Book training room for CIDB class', 'Juliza', 6, 'Low'],
  ].map(([title, assignee, d, priority]) => ({ id: id(), title, assignee, due: iso(addDays(today, d)), priority, status: d < 2 ? 'In progress' : 'To do', assignedBy: 'Anis Fadhli', notes: '' }));
  return { ...lists, subscriptions, subpayments, tasks, salesLines, targets, intakes, leads, reminders, pettycash, documents: [] };
}
