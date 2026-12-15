// MKRS Training Institute: course catalogue and the 2027 public training calendar.
// Fees exclude SST. fee = non-HRDC price, feeHRDC = HRDC price (0 = TBC). Edit in the app under Settings > Courses.
export const COURSES = [
  // code, name, days, feeHRDC, fee, hrdf, category
  ['BSE', 'Basic Scaffold Erector', 10, 2063.78, 1984.40, '10001373667', 'Scaffolding'],
  ['ISE', 'Intermediate Scaffold Erector', 10, 3095.66, 2976.60, '10001408156', 'Scaffolding'],
  ['ASE', 'Advanced Scaffold Erector', 10, 4004.00, 3850.00, '10001419738', 'Scaffolding'],
  ['BSI', 'Basic Scaffold Inspector', 2, 858.00, 825.00, '10001392811', 'Scaffolding'],
  ['ISI', 'Intermediate Scaffold Inspector', 2, 915.00, 880.00, '10001402656', 'Scaffolding'],
  ['ASI', 'Advanced Scaffold Inspector', 2, 972.00, 935.00, '10001402662', 'Scaffolding'],
  ['BSS', 'Basic Scaffold Supervisor', 2, 915.00, 880.00, '10001428364', 'Scaffolding'],
  ['ISS', 'Intermediate Scaffold Supervisor', 2, 972.00, 935.00, '10001428371', 'Scaffolding'],
  ['ASS', 'Advanced Scaffold Supervisor', 2, 1029.60, 990.00, '10001432339', 'Scaffolding'],
  ['COMBO1', '(Combo) Intermediate Scaffold Erector + Basic Scaffold Inspector', 12, 0, 3421.44, '', 'Scaffolding'],
  ['COMBO2', '(Combo) Advanced Scaffold Erector + Intermediate Scaffold Inspector + Basic Scaffold Supervisor', 14, 0, 5049.00, '', 'Scaffolding'],
  ['COMBO3', '(Combo) Advanced Scaffold Inspector + Intermediate Scaffold Supervisor', 4, 0, 1683.00, '', 'Scaffolding'],
  ['CSI1', 'Combo 1 (Basic + Intermediate) Inspector', 4, 0, 1200, '', 'Scaffolding'],
  ['CSI2', 'Combo 2 (Intermediate + Advance) Inspector', 4, 0, 1350, '', 'Scaffolding'],
  ['CSI3', 'Combo 3 (Basic + Intermediate + Advance) Inspector', 6, 0, 1500, '', 'Scaffolding'],
  ['CSS1', 'Combo 1 (Basic + Intermediate) Supervisor', 4, 0, 1300, '', 'Scaffolding'],
  ['CSS2', 'Combo 2 (Basic + Intermediate + Advance) Supervisor', 6, 0, 1600, '', 'Scaffolding'],
  ['AESP', 'Authorised Entrant & Standby Person', 2, 832.00, 800.00, '10001363150', 'Safety & Health'],
  ['AGTES', 'Authorised Gas Tester & Entry Supervisor', 3, 1560.00, 1500.00, '', 'Safety & Health'],
  ['OSHC', 'Occupational Safety & Health Coordinator', 3, 832.00, 800.00, '10001485955', 'Safety & Health'],
  ['PTOS', 'Permit To Work & Operational Safety Improvement', 2, 0, 701.85, '10001359504', 'Safety & Health'],
  ['WAH', 'Working at Height', 2, 832.00, 800.00, '1000170538', 'Safety & Health'],
  ['PFPE', 'Personal Fall Protection Equipment & PPE Inspection', 1, 884.00, 850.00, '', 'Safety & Health'],
  ['BOFA', 'Basic Occupational First Aid', 2, 915.20, 880.00, '', 'Others'],
  ['BRS', 'Basic Rigging & Slinging', 2, 915.20, 880.00, '', 'Others'],
  ['LS', 'Lifting Supervisor', 2, 915.20, 880.00, '', 'Others'],
  ['FORKLIFT', 'Trained Person in Forklift Handling', 2, 884.00, 850.00, '', 'Others'],
  ['AWR', 'Scaffold Awareness', 2, 0, 0, '1000169739', 'Others'],
  ['SEM', 'Scaffold Erector for Modular Ringlock Type System', 3, 0, 0, '', 'Others'],
  ['A-FRAME', 'Scaffold Erector for A-Frame Type System', 3, 0, 0, '', 'Others'],
  ['ERP', 'Emergency Response Preparedness', 2, 0, 0, '', 'Others'],
  ['BFF', 'Basic Fire Fighting', 2, 0, 0, '', 'Others'],
  ['RAH', 'Rescue at Height', 2, 0, 0, '', 'Others'],
  ['AU2D', 'Autocad 2D', 2, 0, 0, '', 'Others'],
  ['SU3D', '3D Sketch Up', 2, 0, 0, '', 'Others'],
  ['MEWP', 'Mobile Elevating Working Platform', 2, 0, 0, '', 'Others'],
  ['HIRARC', 'Hazard Identification, Risk Assessment & Risk Control', 2, 0, 0, '', 'Others'],
  ['ICI', 'Incident Investigation', 1, 0, 0, '', 'Others'],
  ['ESHM', 'Environmental, Safety & Health Management', 2, 0, 0, '', 'Others'],
  ['HCP', 'Hearing Conservation Program', 2, 0, 0, '', 'Others'],
  ['BEST', 'Scaffolding Best Practices For Safe Use & Compliance', 2, 0, 0, '', 'Others'],
  ['SPM', 'Scaffold Project Management', 2, 0, 0, '', 'Others'],
  ['ERGO', 'Manual Handling and Office Ergonomic', 2, 0, 0, '', 'Others'],
  ['USA', 'International Scaffold Inspector by STI, USA', 2, 0, 0, '', 'Others'],
].map(([code, name, days, feeHRDC, fee, hrdf, category]) => ({ code, name, days, feeHRDC, fee, hrdf, category }));

// Other spellings used in the sales report → catalogue name
export const COURSE_ALIASES = {
  'advance scaffold inspector': 'Advanced Scaffold Inspector', 'advance scaffold supervisor': 'Advanced Scaffold Supervisor', 'advance scaffold erector': 'Advanced Scaffold Erector',
  'osh-c': 'Occupational Safety & Health Coordinator', 'osh-coordinator': 'Occupational Safety & Health Coordinator', 'oshc': 'Occupational Safety & Health Coordinator',
  'ptos': 'Permit To Work & Operational Safety Improvement', 'permit to work & operational safety improvement': 'Permit To Work & Operational Safety Improvement',
  'aesp': 'Authorised Entrant & Standby Person', 'agtes': 'Authorised Gas Tester & Entry Supervisor', 'bofa': 'Basic Occupational First Aid', 'wah': 'Working at Height',
  'working at height': 'Working at Height', 'basic & intermediate inspector': 'Combo 1 (Basic + Intermediate) Inspector',
  'basic, intermediate & advance inspector': 'Combo 3 (Basic + Intermediate + Advance) Inspector',
  'combo 1 inspector (hrdf)': 'Combo 1 (Basic + Intermediate) Inspector', 'combo 3 inspector (pi)': 'Combo 3 (Basic + Intermediate + Advance) Inspector',
};
export function canonicalCourse(name) {
  const n = String(name || '').trim().replace(/\s+/g, ' ');
  const key = n.toLowerCase();
  if (COURSE_ALIASES[key]) return COURSE_ALIASES[key];
  const hit = COURSES.find(c => c.name.toLowerCase() === key || c.code.toLowerCase() === key);
  return hit ? hit.name : n;
}

// 2027 public training calendar (from TRAINING CALENDAR 2027). [code, 'MM-DD', 'MM-DD']
export const CALENDAR_2027 = [
  ['BSE', '01-05', '01-14'], ['BSE', '01-26', '02-04'], ['BSE', '02-09', '02-18'], ['BSE', '02-25', '03-06'], ['BSE', '03-16', '03-25'],
  ['BSE', '04-06', '04-15'], ['BSE', '04-20', '04-29'], ['BSE', '05-04', '05-13'], ['BSE', '05-26', '06-03'], ['BSE', '06-09', '06-18'], ['BSE', '06-22', '07-01'],
  ['BSE', '07-06', '07-15'], ['BSE', '07-20', '07-29'], ['BSE', '08-03', '08-12'], ['BSE', '08-18', '08-27'], ['BSE', '09-06', '09-15'], ['BSE', '09-21', '09-30'],
  ['BSE', '10-05', '10-14'], ['BSE', '10-18', '10-27'], ['BSE', '11-02', '11-11'], ['BSE', '11-16', '11-25'], ['BSE', '12-01', '12-10'], ['BSE', '12-14', '12-23'],
  ['ISE', '04-13', '04-22'], ['ISE', '08-04', '08-13'], ['ISE', '12-15', '12-24'],
  ['ASE', '06-14', '06-23'], ['ASE', '12-06', '12-15'],
  ['BSI', '01-05', '01-06'], ['BSI', '02-02', '02-03'], ['BSI', '03-01', '03-02'], ['BSI', '04-05', '04-06'], ['BSI', '05-04', '05-05'], ['BSI', '06-01', '06-02'],
  ['BSI', '07-06', '07-07'], ['BSI', '08-02', '08-03'], ['BSI', '09-07', '09-08'], ['BSI', '10-05', '10-06'], ['BSI', '11-02', '11-03'], ['BSI', '11-29', '11-30'],
  ['ISI', '01-07', '01-08'], ['ISI', '02-04', '02-05'], ['ISI', '03-03', '03-04'], ['ISI', '04-07', '04-08'], ['ISI', '05-06', '05-07'], ['ISI', '06-03', '06-04'],
  ['ISI', '07-08', '07-09'], ['ISI', '08-04', '08-05'], ['ISI', '09-09', '09-10'], ['ISI', '10-07', '10-08'], ['ISI', '11-04', '11-05'], ['ISI', '12-01', '12-02'],
  ['ASI', '04-09', '04-10'], ['ASI', '08-06', '08-07'], ['ASI', '12-03', '12-04'],
  ['BSS', '01-26', '01-27'], ['BSS', '02-16', '02-17'], ['BSS', '03-16', '03-17'], ['BSS', '04-19', '04-20'], ['BSS', '05-25', '05-26'], ['BSS', '06-22', '06-23'],
  ['BSS', '07-20', '07-21'], ['BSS', '08-17', '08-18'], ['BSS', '09-21', '09-22'], ['BSS', '10-19', '10-20'], ['BSS', '11-23', '11-24'], ['BSS', '12-13', '12-14'],
  ['ISS', '01-28', '01-29'], ['ISS', '02-18', '02-19'], ['ISS', '03-18', '03-19'], ['ISS', '04-21', '04-22'], ['ISS', '05-27', '05-28'], ['ISS', '06-24', '06-25'],
  ['ISS', '07-22', '07-23'], ['ISS', '08-19', '08-20'], ['ISS', '09-23', '09-24'], ['ISS', '10-21', '10-22'], ['ISS', '11-25', '11-26'], ['ISS', '12-15', '12-16'],
  ['ASS', '04-23', '04-24'], ['ASS', '08-21', '08-22'], ['ASS', '12-17', '12-18'],
  ['AESP', '01-12', '01-13'], ['AESP', '03-23', '03-24'], ['AESP', '05-11', '05-12'], ['AESP', '07-15', '07-16'], ['AESP', '09-09', '09-10'], ['AESP', '11-04', '11-05'],
  ['AGTES', '06-01', '06-03'], ['AGTES', '12-01', '12-03'],
  ['OSHC', '01-25', '01-27'], ['OSHC', '04-12', '04-14'], ['OSHC', '07-12', '07-14'], ['OSHC', '10-04', '10-06'],
  ['PTOS', '01-05', '01-06'], ['PTOS', '03-01', '03-02'], ['PTOS', '05-04', '05-05'], ['PTOS', '07-06', '07-07'], ['PTOS', '09-06', '09-07'], ['PTOS', '11-01', '11-02'],
  ['WAH', '01-19', '01-20'], ['WAH', '02-22', '02-23'], ['WAH', '03-22', '03-23'], ['WAH', '04-26', '04-27'], ['WAH', '05-13', '05-14'], ['WAH', '06-14', '06-15'],
  ['WAH', '07-13', '07-14'], ['WAH', '08-24', '08-25'], ['WAH', '09-14', '09-15'], ['WAH', '10-12', '10-13'], ['WAH', '11-09', '11-10'], ['WAH', '12-07', '12-08'],
  ['PFPE', '03-15', '03-15'], ['PFPE', '06-09', '06-09'], ['PFPE', '09-13', '09-13'], ['PFPE', '12-09', '12-09'],
];

export const DEFAULT_COMPANY = {
  company: 'MKRS BUMI (M) SDN BHD',
  companyReg: '746048-W',
  companyAddress: 'No. B9-1, Tingkat 1, Wisma Sentral Business Park,\nJalan TKS 1, Taman Kajang Sentral,\n43000 Kajang, Selangor, Malaysia.',
  companyContact: 'Phone: +603-89124777   Fax: +603-87374851\nE-mail: trainingteam@mkrs.com.my  |  Website: www.mkrs.com.my',
  sstNo: 'W10-1902-32000012',
  bankName: 'Maybank Berhad',
  bankAccount: '5121 4703 3022',
  venue: 'MKRS Training Institute, No. 20, Bangi Hub Suntrack Industrial Park, Jalan P1A, Kawasan Perindustrian Bangi, 43650 Bandar Baru Bangi, Selangor.',
  refPrefix: 'MKRS(B)/MTI/GE',
  lastRefNo: 806,
  sstRate: 8,
  quoteInclusive: 'Inclusive of :\n1. PPE (Safety Harness (M-XL), Helmet, Glove)\n2. Meals (Breakfast & Lunch)\n3. Training Modules\n4. Assessment\n5. E-Certificates',
  quoteTerms: '1. HRDF Application: Must be submitted at least two (2) weeks before the training date to secure your seat.\n2. Individual Participants: Full payment must be made before the training date.\n3. Company Participants: Payment slip/Purchase Order/LoU must be provided upon confirmation.\n4. Refund Policy: Payments are non-refundable, subject to exceptional circumstances and management approval.\n5. CEP/CCD Points: CEP and CCD points are subject to approval by the respective authorities.\n6. Bank Account Info: Maybank – MKRS BUMI (M) SDN BHD (5121 4703 3022)',
  quoteDisclaimer: 'MKRS reserves the right to amend or cancel the programme due to unforeseen circumstances. Full refunds for cancellations will be issued within 14 working days.',
  proformaNotes: 'Please quote this invoice number as a reference when making payment.\n1. Late Payment Interest: Interest at a rate of 1.5% per month will be charged on accounts overdue by more than 30 days from the invoice date.\n2. Instructions: Kindly remit your payment to the bank account details below:\n     Payment to : MKRS BUMI (M) SDN BHD\n     Bank : Maybank Berhad\n     Account No. : 512147033022\nPlease forward your payment details to trainingteam@mkrs.com.my.\nDisclaimer: MKRS BUMI (M) SDN. BHD. reserves the right to change the venue, dates, and speaker(s) or to cancel the program should circumstances beyond its control arise. In the event of cancellation, a full refund will be paid within fourteen (14) working days upon receiving the authorized refund details from delegate(s). Upon signing the registration form, you are deemed to have read and accepted the terms and conditions.\nThis is not a tax invoice. An official tax invoice will be issued upon receipt of payment.',
};

export const PAYMENT_METHODS = ['HRDC / HRDF', 'PO / LOU / GL', 'Online Transfer / Cheque / CDM'];
export const PAYMENT_STATUSES = {
  'HRDC / HRDF': ['Grant - Pending', 'Grant - Approved', 'Grant - Rejected'],
  'PO / LOU / GL': ['LOU/PO - Pending', 'LOU/PO - Received'],
  'Online Transfer / Cheque / CDM': ['Direct - Unpaid', 'Direct - Paid'],
};
export const SECURED = ['Grant - Approved', 'LOU/PO - Received', 'Direct - Paid'];
export const DOC_STATUSES = ['Draft', 'Emailed', 'Follow-up', 'Revised', 'Confirmed', 'Cancelled'];

export function amountInWords(amt) {
  const ones = ['', 'ONE', 'TWO', 'THREE', 'FOUR', 'FIVE', 'SIX', 'SEVEN', 'EIGHT', 'NINE', 'TEN', 'ELEVEN', 'TWELVE', 'THIRTEEN', 'FOURTEEN', 'FIFTEEN', 'SIXTEEN', 'SEVENTEEN', 'EIGHTEEN', 'NINETEEN'];
  const tens = ['', '', 'TWENTY', 'THIRTY', 'FORTY', 'FIFTY', 'SIXTY', 'SEVENTY', 'EIGHTY', 'NINETY'];
  const b100 = n => n < 20 ? ones[n] : tens[Math.floor(n / 10)] + (n % 10 ? '-' + ones[n % 10] : '');
  const b1000 = n => { let s = ''; if (n >= 100) { s = ones[Math.floor(n / 100)] + ' HUNDRED'; n %= 100; if (n) s += ' AND '; } return s + (n ? b100(n) : ''); };
  const words = n => {
    if (n === 0) return 'ZERO';
    const m = Math.floor(n / 1e6), t = Math.floor((n % 1e6) / 1e3), r = n % 1000, parts = [];
    if (m) parts.push(b1000(m) + ' MILLION');
    if (t) parts.push(b1000(t) + ' THOUSAND');
    if (r) parts.push(((m || t) && r < 100 ? 'AND ' : '') + b1000(r));
    return parts.join(' ');
  };
  const total = Math.round(amt * 100), rm = Math.floor(total / 100), sen = total % 100;
  return 'RINGGIT MALAYSIA ' + words(rm) + (sen ? ' AND ' + words(sen) + ' CENTS' : '') + ' ONLY';
}
