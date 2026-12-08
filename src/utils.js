const DAY = 24 * 60 * 60 * 1000;

export const fmtDate = (d) =>
  new Date(d).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Kolkata',
  });

export const toInputDate = (d) =>
  new Date(d).toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });

export const todayInput = () => toInputDate(new Date());

export const addDaysInput = (str, n) =>
  toInputDate(new Date(new Date(`${str}T00:00:00+05:30`).getTime() + n * DAY));

export const addMonthsInput = (str, n) => {
  const [y, m, d] = str.split('-').map(Number);
  const total = m - 1 + n;
  const ny = y + Math.floor(total / 12);
  const nm = total % 12;
  const last = new Date(Date.UTC(ny, nm + 1, 0)).getUTCDate();
  return `${ny}-${String(nm + 1).padStart(2, '0')}-${String(Math.min(d, last)).padStart(2, '0')}`;
};

export const fmtHour = (h) => {
  const x = ((h % 24) + 24) % 24;
  return `${x % 12 === 0 ? 12 : x % 12} ${x >= 12 ? 'PM' : 'AM'}`;
};

export const slotLabel = (s) => {
  if (s.is_demo) return '2-Day Demo';
  if (!Number.isInteger(s.duration_hours)) return s.shift || '';
  if (s.duration_hours >= 24) return '24 hrs (Full Day)';
  return `${s.duration_hours} hrs • ${fmtHour(s.start_hour)} - ${fmtHour(s.start_hour + s.duration_hours)}`;
};

export function freeStarts(hours, duration) {
  if (duration >= 24) return hours.every((h) => !h) ? [0] : [];
  const out = [];
  for (let s = 0; s < 24; s++) {
    let ok = true;
    for (let i = 0; i < duration; i++) {
      if (hours[(s + i) % 24]) {
        ok = false;
        break;
      }
    }
    if (ok) out.push(s);
  }
  return out;
}

export const offerText = (o) =>
  o.type === 'percent' ? `${o.value}% off` : o.type === 'flat' ? `₹${o.value} off` : `₹${o.value} fixed`;

export function applicableOffers(offers = [], { hours, months, isNew }) {
  return offers
    .map((offer, index) => ({ offer, index }))
    .filter(
      ({ offer: o }) =>
        (!o.hours || o.hours === hours) && months >= (o.min_months || 1) && (!o.new_only || isNew)
    );
}

export function priceWith({ monthly, months, offer, isNew, regFee }) {
  const plan = Number(monthly || 0) * months;
  const reg = isNew ? Number(regFee || 0) : 0;
  let total = plan + reg;
  if (offer) {
    if (offer.type === 'percent') total = plan - (plan * offer.value) / 100 + reg;
    else if (offer.type === 'flat') total = plan + reg - offer.value;
    else if (offer.type === 'fixed') total = offer.value + reg;
  }
  total = Math.max(Math.round(total), 0);
  return { total, discount: Math.max(plan + reg - total, 0) };
}

export function bestOfferIndex(offers, ctx) {
  const list = applicableOffers(offers, ctx);
  if (!list.length) return -1;
  let best = list[0];
  let bestTotal = priceWith({ ...ctx, offer: best.offer }).total;
  list.slice(1).forEach((c) => {
    const t = priceWith({ ...ctx, offer: c.offer }).total;
    if (t < bestTotal) {
      best = c;
      bestTotal = t;
    }
  });
  return best.index;
}

export function expiryInfo(expiry) {
  const a = new Date(`${toInputDate(expiry)}T00:00:00+05:30`);
  const b = new Date(`${todayInput()}T00:00:00+05:30`);
  const days_left = Math.round((a - b) / DAY);
  const color_status = days_left < 0 ? 'expired' : days_left <= 3 ? 'expiring' : 'active';
  return { days_left, color_status };
}

export function statusText(s) {
  if (s.color_status === 'expired') return `Expired ${Math.abs(s.days_left)}d ago`;
  if (s.days_left === 0) return 'Due today';
  return `${s.days_left}d left`;
}

// Late fee calculation helper (if overdue beyond grace days)
export function calculateLateFine(student, library) {
  if (!student || student.is_demo) return 0;
  const info = expiryInfo(student.expiry_date);
  if (info.days_left >= 0) return 0;
  const overdueDays = Math.abs(info.days_left);
  const grace = library?.late_fee_grace_days ?? 5;
  const fine = library?.late_fee_amount ?? 100;
  return overdueDays > grace ? fine : 0;
}

export function reminderLink(student, library) {
  const fine = calculateLateFine(student, library);
  const grace = library?.late_fee_grace_days ?? 5;
  const extra = library?.late_fee_amount ?? 100;
  const totalPayable = student.fee_amount + fine;

  let msg = `Namaste ${student.name} ji,

`;
  if (student.is_demo) {
    msg += `Aapka ${library.name} (Seat No. ${student.seat_number}) ka 2-Day Demo complete ho raha hai. Regular seat confirm karne ke liye kripya fee jama karein.`;
  } else {
    msg += `${library.name} ki taraf se fee reminder hai. Aapki Seat No. ${student.seat_number} (${slotLabel(student)}) ki fee ₹${student.fee_amount} ki expiry date ${fmtDate(student.expiry_date)} hai.
`;
    if (fine > 0) {
      msg += `
⚠️ ${grace} din grace period cross hone ke kaaran ₹${extra} late fine laga hai.
Total Payable: ₹${totalPayable}`;
    } else if (extra > 0) {
      msg += `
Note: Expiry ke ${grace} din ke andar fee nahi bharne par ₹${extra} extra late charge lagega.`;
    }
  }
  if (library?.upi_id) msg += `

UPI ID: ${library.upi_id}`;
  msg += `

Dhanyavaad,
${library?.owner_name || ''}
${library?.name || ''}`;
  return `https://wa.me/91${student.phone}?text=${encodeURIComponent(msg)}`;
}

export const fmtINR = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;

export const initials = (name = '') =>
  String(name)
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || '')
    .join('') || '?';

export const hueFor = (name = '') => {
  let h = 0;
  for (const c of String(name)) h = (h * 31 + c.charCodeAt(0)) % 360;
  return h;
};
