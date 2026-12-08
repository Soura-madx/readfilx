import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  ArrowLeftRight,
  Loader2,
  LogOut,
  MessageCircle,
  RefreshCw,
  Sparkles,
  UserPlus,
  X,
} from 'lucide-react';
import { api } from '../api.js';
import { useFx } from './Fx.jsx';
import Avatar from './Avatar.jsx';
import {
  addDaysInput,
  addMonthsInput,
  applicableOffers,
  bestOfferIndex,
  calculateLateFine,
  fmtDate,
  fmtHour,
  fmtINR,
  freeStarts,
  offerText,
  priceWith,
  reminderLink,
  slotLabel,
  statusText,
  todayInput,
} from '../utils.js';

const MONTHS = [1, 2, 3, 6, 12];

const planOptions = (library) => {
  const h = (library.slot_plans || []).map((p) => p.hours);
  return h.length ? h : [6, 12, 24];
};
const monthlyFor = (library, d) => (library.slot_plans || []).find((p) => p.hours === d)?.monthly_fee || 0;

function HourBar({ hours }) {
  return (
    <div>
      <div className="hourbar hourbar-lg">
        {hours.map((h, i) => {
          const key = !h ? 'free' : h.is_demo && h.color_status !== 'expired' ? 'demo' : h.color_status;
          return <span key={i} className={`seg seg-${key}`} />;
        })}
      </div>
      <div className="muted mt-1 flex justify-between text-[10px] font-bold">
        <span>12A</span>
        <span>6A</span>
        <span>12P</span>
        <span>6P</span>
        <span>12A</span>
      </div>
    </div>
  );
}

function RenewPanel({ student, library, onUpdate, onDone }) {
  const fx = useFx();
  const planFee = monthlyFor(library, student.duration_hours);
  const monthly = planFee || Math.round(student.fee_amount / (student.plan_months || 1)) || 900;
  const autoLateFine = calculateLateFine(student, library);

  const ctx = (m) => ({
    hours: student.duration_hours,
    months: m,
    isNew: student.is_demo,
    monthly,
    regFee: student.is_demo ? library.registration_fee || 0 : 0,
  });

  const calc = (m, fineVal) => {
    const idx = bestOfferIndex(library.offers, ctx(m));
    const offer = idx >= 0 ? library.offers[idx] : null;
    const baseTotal = priceWith({ ...ctx(m), offer }).total;
    return { offerIdx: idx, baseFee: String(baseTotal), lateFee: String(fineVal) };
  };

  const [months, setMonths] = useState(1);
  const [st, setSt] = useState(() => calc(1, autoLateFine));
  const [mode, setMode] = useState('Cash');
  const [busy, setBusy] = useState(false);

  const confirm = async () => {
    const base = Number(st.baseFee || 0);
    const fine = Number(st.lateFee || 0);
    const total = base + fine;
    if (!Number.isFinite(total) || total < 0) return fx.toast.error('Amount galat hai');
    const wasDemo = student.is_demo;
    setBusy(true);
    try {
      const res = await api(`/students/${student._id}/renew`, {
        method: 'POST',
        body: { months, base_fee: base, late_fee: fine, amount: total, payment_mode: mode },
      });
      onUpdate(res.seat);
      fx.celebrate({
        kind: 'fee',
        title: `${fmtINR(total)} received!`,
        subtitle: wasDemo
          ? `${student.name} ab regular member hai • valid till ${fmtDate(res.student.expiry_date)}`
          : `${student.name} • valid till ${fmtDate(res.student.expiry_date)}`,
        chip: res.receipt_sent ? 'Receipt sent on WhatsApp ✓' : 'Receipt saved (WhatsApp offline)',
      });
      onDone();
    } catch (e) {
      fx.toast.error('Renew nahi hua', e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="panel panel-indigo mt-3 space-y-2.5">
      <p className="text-xs font-extrabold">{student.is_demo ? 'Convert 2-Day Demo to Regular Plan' : 'Renew Membership'}</p>

      {autoLateFine > 0 && (
        <div className="alert alert-bad">
          <AlertTriangle size={14} className="shrink-0" />
          <span>
            {library.late_fee_grace_days ?? 5} din grace period cross ho gaya (₹{autoLateFine} late fine auto-added)
          </span>
        </div>
      )}

      <div className="grid grid-cols-2 gap-2.5">
        <div>
          <label className="label">Months</label>
          <select
            className="input"
            value={months}
            onChange={(e) => {
              const m = Number(e.target.value);
              setMonths(m);
              setSt(calc(m, st.lateFee));
            }}
          >
            {MONTHS.map((m) => (
              <option key={m} value={m}>
                {m} mahine
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">Payment Mode</label>
          <select className="input" value={mode} onChange={(e) => setMode(e.target.value)}>
            <option value="Cash">Cash</option>
            <option value="UPI">UPI</option>
            <option value="Bank">Bank</option>
          </select>
        </div>
        <div>
          <label className="label">Plan Fee (₹)</label>
          <input className="input" type="number" min="0" value={st.baseFee} onChange={(e) => setSt({ ...st, baseFee: e.target.value })} />
        </div>
        <div>
          <label className="label">Extra Late Charge (₹)</label>
          <input className="input" type="number" min="0" value={st.lateFee} onChange={(e) => setSt({ ...st, lateFee: e.target.value })} />
        </div>
      </div>

      <button onClick={confirm} disabled={busy} className="btn btn-primary w-full py-2.5">
        {busy && <Loader2 size={16} className="animate-spin" />}
        Collect {fmtINR(Number(st.baseFee || 0) + Number(st.lateFee || 0))} & Send Receipt
      </button>
    </div>
  );
}

function ChangeShiftPanel({ student, hours, library, onUpdate, onDone }) {
  const fx = useFx();
  const own = hours.map((h) => (h && h.student_id === String(student._id) ? null : h));
  const options = [...new Set([...planOptions(library), student.duration_hours])].sort((a, b) => a - b);

  const suggestFee = (d) => {
    const m = monthlyFor(library, d);
    return m > 0 ? m * (student.plan_months || 1) : student.fee_amount;
  };

  const [duration, setDuration] = useState(student.duration_hours);
  const [start, setStart] = useState(student.start_hour);
  const [fee, setFee] = useState(String(student.fee_amount));
  const [extra, setExtra] = useState('');
  const [busy, setBusy] = useState(false);

  const starts = freeStarts(own, duration);

  const confirm = async () => {
    if (starts.length === 0) return fx.toast.error('Is slot ke liye time khaali nahi hai');
    setBusy(true);
    try {
      const res = await api(`/students/${student._id}/change-shift`, {
        method: 'POST',
        body: {
          start_hour: duration >= 24 ? 0 : start,
          duration_hours: duration,
          fee_amount: Number(fee),
          extra_amount: Number(extra || 0),
        },
      });
      onUpdate(res.seat);
      fx.celebrate({
        kind: 'shift',
        title: 'Shift badal gaya!',
        subtitle: `${student.name} • ${duration >= 24 ? '24 hrs' : `${fmtHour(duration >= 24 ? 0 : start)} - ${fmtHour(start + duration)}`}`,
        chip: Number(extra || 0) > 0 ? `${fmtINR(Number(extra))} extra received` : undefined,
        duration: 2400,
      });
      onDone();
    } catch (e) {
      fx.toast.error('Shift nahi badla', e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="panel panel-amber mt-3 space-y-2.5">
      <div className="grid grid-cols-2 gap-2.5">
        <div>
          <label className="label">Naya slot</label>
          <select
            className="input"
            value={duration}
            onChange={(e) => {
              const d = Number(e.target.value);
              const s = freeStarts(own, d);
              setDuration(d);
              setStart(s.includes(start) ? start : s[0]);
              setFee(String(suggestFee(d)));
            }}
          >
            {options.map((h) => (
              <option key={h} value={h} disabled={freeStarts(own, h).length === 0}>
                {h} hrs
              </option>
            ))}
          </select>
        </div>
        {duration < 24 && (
          <div>
            <label className="label">Time</label>
            <select className="input" value={start} onChange={(e) => setStart(Number(e.target.value))}>
              {starts.map((s) => (
                <option key={s} value={s}>
                  {fmtHour(s)} - {fmtHour(s + duration)}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>
      <div className="grid grid-cols-2 gap-2.5">
        <div>
          <label className="label">Nayi fee (₹)</label>
          <input className="input" type="number" min="0" value={fee} onChange={(e) => setFee(e.target.value)} />
        </div>
        <div>
          <label className="label">Extra liye (₹)</label>
          <input className="input" type="number" min="0" placeholder="0" value={extra} onChange={(e) => setExtra(e.target.value)} />
        </div>
      </div>
      <button onClick={confirm} disabled={busy || starts.length === 0} className="btn btn-primary w-full py-2.5">
        {busy && <Loader2 size={16} className="animate-spin" />} Shift badlo
      </button>
    </div>
  );
}

function Occupant({ student, hours, library, onUpdate }) {
  const fx = useFx();
  const [busy, setBusy] = useState(false);
  const [panel, setPanel] = useState(null);
  const fine = calculateLateFine(student, library);

  const vacate = async () => {
    const ok = await fx.confirm({
      title: `${student.name} ko hatana hai?`,
      message: 'Seat free ho jayegi. Ye student vacated list mein chala jayega.',
      confirmText: 'Haan, vacate karo',
      danger: true,
    });
    if (!ok) return;
    setBusy(true);
    try {
      const res = await api(`/students/${student._id}/vacate`, { method: 'POST' });
      onUpdate(res.seat);
      fx.toast.info(`${student.name} vacated`, 'Seat ab free hai.');
    } catch (e) {
      fx.toast.error('Vacate nahi hua', e.message);
      setBusy(false);
    }
  };

  const toggle = (name) => setPanel((p) => (p === name ? null : name));

  return (
    <div className="neu-sm p-3.5">
      <div className="flex items-start gap-3">
        <Avatar name={student.name} size={38} />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <p className="truncate font-extrabold">{student.name}</p>
            {student.is_demo && <span className="badge badge-demo">2-DAY DEMO</span>}
          </div>
          <p className="muted text-xs font-semibold">{student.phone}</p>
          <p className="text-xs font-bold text-indigo-600">{slotLabel(student)}</p>
        </div>
        <span className={`badge badge-${student.color_status}`}>{statusText(student)}</span>
      </div>

      <div className="mt-2.5 grid grid-cols-2 gap-2 text-xs font-semibold">
        <p>
          Fee: <b>{fmtINR(student.fee_amount)}</b>
          {fine > 0 && <span className="ml-1 font-bold text-rose-600">(+₹{fine} fine)</span>}
        </p>
        <p>
          Expiry: <b>{fmtDate(student.expiry_date)}</b>
        </p>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2">
        <a href={reminderLink(student, library)} target="_blank" rel="noreferrer" className="btn btn-green px-2 text-xs">
          <MessageCircle size={14} /> WhatsApp
        </a>
        <button onClick={() => toggle('renew')} disabled={busy} className="btn btn-primary px-2 text-xs">
          <RefreshCw size={14} /> {student.is_demo ? 'Convert to Paid' : 'Renew'}
        </button>
        <button onClick={() => toggle('shift')} disabled={busy} className="btn btn-ghost px-2 text-xs">
          <ArrowLeftRight size={14} /> Shift badlo
        </button>
        <button onClick={vacate} disabled={busy} className="btn btn-red px-2 text-xs">
          {busy ? <Loader2 size={14} className="animate-spin" /> : <LogOut size={14} />} Vacate
        </button>
      </div>

      {panel === 'renew' && <RenewPanel student={student} library={library} onUpdate={onUpdate} onDone={() => setPanel(null)} />}
      {panel === 'shift' && (
        <ChangeShiftPanel student={student} hours={hours} library={library} onUpdate={onUpdate} onDone={() => setPanel(null)} />
      )}
    </div>
  );
}

function AssignForm({ seat, library, initialDuration, onUpdate }) {
  const fx = useFx();

  const ctx = (d, m, isNew) => ({
    hours: d,
    months: m,
    isNew,
    monthly: monthlyFor(library, d),
    regFee: library.registration_fee,
  });

  const auto = (d, m, isNew) => {
    const idx = bestOfferIndex(library.offers, ctx(d, m, isNew));
    const offer = idx >= 0 ? library.offers[idx] : null;
    return { offerIdx: idx, amount: String(priceWith({ ...ctx(d, m, isNew), offer }).total) };
  };

  const [f, setF] = useState(() => {
    const join = todayInput();
    return {
      name: '',
      phone: '',
      is_demo: false,
      duration: initialDuration,
      start: freeStarts(seat.hours, initialDuration)[0],
      months: 1,
      isNew: true,
      payment_mode: 'Cash',
      join_date: join,
      expiry_date: addMonthsInput(join, 1),
      ...auto(initialDuration, 1, true),
    };
  });
  const [busy, setBusy] = useState(false);
  const set = (patch) => setF((p) => ({ ...p, ...patch }));

  const options = planOptions(library);
  const starts = freeStarts(seat.hours, f.duration);
  const offerOptions = applicableOffers(library.offers, ctx(f.duration, f.months, f.isNew));
  const chosen = f.offerIdx >= 0 ? library.offers[f.offerIdx] : null;
  const price = priceWith({ ...ctx(f.duration, f.months, f.isNew), offer: chosen });

  const toggleDemo = (checked) => {
    if (checked) {
      set({ is_demo: true, amount: '0', expiry_date: addDaysInput(f.join_date, 2) });
    } else {
      set({ is_demo: false, expiry_date: addMonthsInput(f.join_date, f.months), ...auto(f.duration, f.months, f.isNew) });
    }
  };

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await api('/students', {
        method: 'POST',
        body: {
          seat_id: seat._id,
          name: f.name,
          phone: f.phone,
          is_demo: f.is_demo,
          start_hour: f.start,
          duration_hours: f.duration,
          fee_amount: Number(f.amount),
          payment_mode: f.payment_mode,
          join_date: f.join_date,
          expiry_date: f.expiry_date,
          plan_months: f.months,
          offer_label: f.is_demo ? '2-Day Demo' : chosen ? chosen.label : '',
          discount_percent: !f.is_demo && chosen && chosen.type === 'percent' ? chosen.value : 0,
          discount_flat: !f.is_demo && chosen && chosen.type !== 'percent' ? price.discount : 0,
        },
      });
      onUpdate(res.seat);

      const paid = Number(f.amount) > 0;
      if (f.is_demo) {
        fx.celebrate({
          kind: 'demo',
          title: `${f.name} ka 2-Day Demo shuru!`,
          subtitle: `Seat ${seat.seat_number} • till ${fmtDate(f.expiry_date)}`,
        });
      } else {
        fx.celebrate({
          kind: 'register',
          title: `Welcome, ${f.name}!`,
          subtitle: `Seat ${seat.seat_number} assigned${paid ? ` • ${fmtINR(f.amount)} received` : ''}`,
          chip: paid ? (res.receipt_sent ? 'Receipt sent on WhatsApp ✓' : 'Receipt saved (WhatsApp offline)') : undefined,
        });
      }
    } catch (err) {
      fx.toast.error('Assign nahi hua', err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="panel panel-dash space-y-3">
      <div className="flex items-center justify-between gap-2">
        <p className="flex items-center gap-1.5 text-sm font-extrabold text-indigo-700">
          <UserPlus size={16} /> Naya student assign karo
        </p>
        <label className="demo-chip">
          <input type="checkbox" checked={f.is_demo} onChange={(e) => toggleDemo(e.target.checked)} />
          <Sparkles size={13} /> 2-Day Demo
        </label>
      </div>

      <div>
        <label className="label">Student Name *</label>
        <input className="input" value={f.name} onChange={(e) => set({ name: e.target.value })} required />
      </div>

      <div>
        <label className="label">WhatsApp Phone *</label>
        <input
          className="input"
          inputMode="numeric"
          maxLength={10}
          placeholder="10 digits"
          value={f.phone}
          onChange={(e) => set({ phone: e.target.value.replace(/\D/g, '') })}
          required
        />
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        <div>
          <label className="label">Slot (ghante)</label>
          <select
            className="input"
            value={f.duration}
            onChange={(e) => {
              const d = Number(e.target.value);
              set({ duration: d, start: freeStarts(seat.hours, d)[0], ...(f.is_demo ? {} : auto(d, f.months, f.isNew)) });
            }}
          >
            {options.map((h) => (
              <option key={h} value={h} disabled={freeStarts(seat.hours, h).length === 0}>
                {h} hrs
              </option>
            ))}
          </select>
        </div>
        {f.duration < 24 && (
          <div>
            <label className="label">Time</label>
            <select className="input" value={f.start} onChange={(e) => set({ start: Number(e.target.value) })}>
              {starts.map((s) => (
                <option key={s} value={s}>
                  {fmtHour(s)} - {fmtHour(s + f.duration)}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {!f.is_demo && (
        <>
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="label">Kitne mahine</label>
              <select
                className="input"
                value={f.months}
                onChange={(e) => {
                  const m = Number(e.target.value);
                  set({ months: m, expiry_date: addMonthsInput(f.join_date, m), ...auto(f.duration, m, f.isNew) });
                }}
              >
                {MONTHS.map((m) => (
                  <option key={m} value={m}>
                    {m} mahine
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Payment Mode</label>
              <select className="input" value={f.payment_mode} onChange={(e) => set({ payment_mode: e.target.value })}>
                <option value="Cash">Cash</option>
                <option value="UPI">UPI</option>
                <option value="Bank">Bank</option>
              </select>
            </div>
          </div>

          <label className="flex cursor-pointer items-center gap-2 text-xs font-bold">
            <input
              type="checkbox"
              checked={f.isNew}
              onChange={(e) => set({ isNew: e.target.checked, ...auto(f.duration, f.months, e.target.checked) })}
            />
            Naya registration {f.isNew && library.registration_fee > 0 && `(+₹${library.registration_fee})`}
          </label>

          {offerOptions.length > 0 && (
            <div>
              <label className="label">Offer</label>
              <select
                className="input"
                value={f.offerIdx}
                onChange={(e) => {
                  const idx = Number(e.target.value);
                  const offer = idx >= 0 ? library.offers[idx] : null;
                  set({ offerIdx: idx, amount: String(priceWith({ ...ctx(f.duration, f.months, f.isNew), offer }).total) });
                }}
              >
                <option value={-1}>Koi offer nahi</option>
                {offerOptions.map(({ offer, index }) => (
                  <option key={index} value={index}>
                    {offer.label} ({offerText(offer)})
                  </option>
                ))}
              </select>
            </div>
          )}
        </>
      )}

      <div className="grid grid-cols-3 gap-2">
        <div>
          <label className="label">{f.is_demo ? 'Demo Fee (₹)' : 'Final Fee (₹)'}</label>
          <input className="input" type="number" min="0" value={f.amount} onChange={(e) => set({ amount: e.target.value })} required />
        </div>
        <div>
          <label className="label">Join Date</label>
          <input
            className="input"
            type="date"
            value={f.join_date}
            onChange={(e) => {
              const d = e.target.value;
              set({ join_date: d, expiry_date: f.is_demo ? addDaysInput(d, 2) : addMonthsInput(d, f.months) });
            }}
            required
          />
        </div>
        <div>
          <label className="label">{f.is_demo ? 'Demo End' : 'Expiry'}</label>
          <input className="input" type="date" value={f.expiry_date} onChange={(e) => set({ expiry_date: e.target.value })} required />
        </div>
      </div>

      <button className="btn btn-primary w-full py-3" disabled={busy}>
        {busy && <Loader2 size={16} className="animate-spin" />}
        {f.is_demo ? 'Start 2-Day Free Demo' : 'Assign Seat & Auto-Send Receipt'}
      </button>
    </form>
  );
}

export default function SeatModal({ seat: initial, library, onClose, onChanged }) {
  const [seat, setSeat] = useState(initial);

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const onUpdate = (newSeat) => {
    setSeat(newSeat);
    onChanged();
  };

  const firstOk = planOptions(library).find((h) => freeStarts(seat.hours, h).length > 0);
  const formKey = seat.hours.map((h) => (h ? 1 : 0)).join('');

  return createPortal(
    <div
    className="modal-back"
    style={{ zIndex: 9999 }}
    onClick={onClose}
  >
    <div
      className="modal pb-[calc(2rem+env(safe-area-inset-bottom,0px))]"
      onClick={(e) => e.stopPropagation()}
    >
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="plaque">{seat.seat_number}</div>
            <div>
              <h2 className="text-lg font-extrabold leading-tight">Seat {seat.seat_number}</h2>
              <p className="muted text-xs font-semibold">
                {seat.is_empty ? 'Poori khaali (24 hrs)' : seat.is_fully_occupied ? 'Fully occupied' : `${seat.free_hours} ghante khaali`}
              </p>
            </div>
          </div>
          <button onClick={onClose} className="icon-btn" aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <div className="mb-4">
          <HourBar hours={seat.hours} />
        </div>

        <div className="space-y-3.5">
          {seat.students.map((s) => (
            <Occupant key={s._id} student={s} hours={seat.hours} library={library} onUpdate={onUpdate} />
          ))}

          {!seat.is_fully_occupied && firstOk !== undefined && (
            <AssignForm key={formKey} seat={seat} library={library} initialDuration={firstOk} onUpdate={onUpdate} />
          )}
        </div>
      </div>
    </div>,
  document.body
  );
}
