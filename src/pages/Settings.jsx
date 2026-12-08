import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  BellRing,
  CheckCircle2,
  KeyRound,
  Loader2,
  Plus,
  QrCode,
  RefreshCw,
  Trash2,
  XCircle,
} from 'lucide-react';
import { api } from '../api.js';
import Shell from '../components/Shell.jsx';
import Switch from '../components/Switch.jsx';
import { useFx } from '../components/Fx.jsx';

const NEW_OFFER = { label: '', type: 'percent', value: 10, hours: 0, min_months: 1, new_only: false };

export default function Settings() {
  const fx = useFx();
  const [f, setF] = useState({
    name: '',
    owner_name: '',
    upi_id: '',
    address: '',
    total_seats: '',
    registration_fee: 0,
    late_fee_grace_days: 5,
    late_fee_amount: 100,
    wa_auto_enabled: true,
    wa_auto_receipt: true,
  });
  const [plans, setPlans] = useState([]);
  const [offers, setOffers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // WhatsApp QR state
  const [wa, setWa] = useState({ status: 'disconnected', qr: null, phone: '', error: '' });
  const [waBusy, setWaBusy] = useState(false);
  const prevWa = useRef('disconnected');

  // Change password state
  const [pw, setPw] = useState({ old_password: '', new_password: '', confirm_password: '' });
  const [pwBusy, setPwBusy] = useState(false);

  const fill = (library) => {
    setF({
      name: library.name || '',
      owner_name: library.owner_name || '',
      upi_id: library.upi_id || '',
      address: library.address || '',
      total_seats: library.total_seats || 30,
      registration_fee: library.registration_fee || 0,
      late_fee_grace_days: library.late_fee_grace_days ?? 5,
      late_fee_amount: library.late_fee_amount ?? 100,
      wa_auto_enabled: library.wa_auto_enabled !== false,
      wa_auto_receipt: library.wa_auto_receipt !== false,
    });
    setPlans(library.slot_plans || []);
    setOffers(library.offers || []);
  };

  const applyWa = (status) => {
    if (prevWa.current !== 'connected' && status.status === 'connected' && prevWa.current !== 'init') {
      fx.celebrate({
        kind: 'connected',
        title: 'WhatsApp connected!',
        subtitle: `Receipts aur subah 9:30 AM ke reminders ab apne aap jayenge${status.phone ? ` (+${status.phone})` : ''}`,
      });
    }
    prevWa.current = status.status;
    setWa(status);
  };

  const fetchWaStatus = async () => {
    try {
      applyWa(await api('/library/whatsapp/status'));
    } catch {
      /* ignore polling errors */
    }
  };

  useEffect(() => {
    Promise.all([api('/library'), api('/library/whatsapp/status')])
      .then(([{ library }, waStatus]) => {
        fill(library);
        prevWa.current = 'init';
        applyWa(waStatus);
      })
      .catch((e) => fx.toast.error('Settings load nahi hui', e.message))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Poll while a QR / connection attempt is in progress
  useEffect(() => {
    if (wa.status === 'qr' || wa.status === 'connecting') {
      const timer = setInterval(fetchWaStatus, 3000);
      return () => clearInterval(timer);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wa.status]);

  const connectWa = async (fresh = false) => {
    setWaBusy(true);
    try {
      applyWa(await api('/library/whatsapp/connect', { method: 'POST', body: { fresh } }));
    } catch (e) {
      fx.toast.error('WhatsApp connect nahi hua', e.message);
    } finally {
      setWaBusy(false);
    }
  };

  const disconnectWa = async () => {
    const ok = await fx.confirm({
      title: 'WhatsApp disconnect karna hai?',
      message: 'Disconnect hone par receipts aur 9:30 AM reminders band ho jayenge.',
      confirmText: 'Disconnect',
      danger: true,
    });
    if (!ok) return;
    setWaBusy(true);
    try {
      applyWa(await api('/library/whatsapp/disconnect', { method: 'POST' }));
      fx.toast.info('WhatsApp disconnected');
    } catch (e) {
      fx.toast.error('Disconnect nahi hua', e.message);
    } finally {
      setWaBusy(false);
    }
  };

  const saveSettings = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { library } = await api('/library', {
        method: 'PUT',
        body: {
          ...f,
          total_seats: Number(f.total_seats),
          registration_fee: Number(f.registration_fee || 0),
          late_fee_grace_days: Number(f.late_fee_grace_days ?? 5),
          late_fee_amount: Number(f.late_fee_amount ?? 100),
          slot_plans: plans.map((p) => ({ hours: Number(p.hours), monthly_fee: Number(p.monthly_fee || 0) })),
          offers: offers.map((o) => ({
            label: o.label,
            type: o.type,
            value: Number(o.value || 0),
            hours: Number(o.hours || 0),
            min_months: Number(o.min_months || 1),
            new_only: !!o.new_only,
          })),
        },
      });
      fill(library);
      fx.toast.magic('Settings save ho gayi!', 'Saare changes live hain.');
    } catch (err) {
      fx.toast.error('Save nahi hua', err.message);
    } finally {
      setSaving(false);
    }
  };

  const changePassword = async (e) => {
    e.preventDefault();
    if (pw.new_password !== pw.confirm_password) {
      return fx.toast.error('Password match nahi kar rahe', 'Naya aur confirm password same hone chahiye.');
    }
    setPwBusy(true);
    try {
      const res = await api('/auth/change-password', {
        method: 'POST',
        body: { old_password: pw.old_password, new_password: pw.new_password },
      });
      fx.toast.success('Password badal gaya', res.message);
      setPw({ old_password: '', new_password: '', confirm_password: '' });
    } catch (err) {
      fx.toast.error('Password nahi badla', err.message);
    } finally {
      setPwBusy(false);
    }
  };

  const updPlan = (i, patch) => setPlans((p) => p.map((x, j) => (j === i ? { ...x, ...patch } : x)));
  const updOffer = (i, patch) => setOffers((p) => p.map((x, j) => (j === i ? { ...x, ...patch } : x)));

  return (
    <Shell subtitle="WhatsApp • late fine • plans • password">
      {loading ? (
        <div className="space-y-4">
          <div className="skeleton h-40" />
          <div className="skeleton h-56" />
        </div>
      ) : (
        <div className="space-y-5">
          {/* WhatsApp automation */}
          <section className="neu space-y-4 p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="flex items-center gap-2 text-base font-extrabold">
                  <QrCode size={18} className="text-emerald-600" /> WhatsApp Automation
                </h2>
                <p className="muted mt-0.5 text-xs font-semibold">
                  Ek baar QR scan karein (WhatsApp → Linked Devices). Receipts turant aur reminders roz subah 9:30 AM par apne aap jayenge.
                </p>
              </div>
              {wa.status === 'connected' ? (
                <span className="badge badge-active px-3 py-1.5 text-xs">
                  <CheckCircle2 size={14} /> Connected {wa.phone ? `(+${wa.phone})` : ''}
                </span>
              ) : (
                <span className="badge badge-mute px-3 py-1.5 text-xs">
                  <XCircle size={14} /> {wa.status === 'qr' ? 'Scan QR below' : 'Not connected'}
                </span>
              )}
            </div>

            {wa.status === 'qr' && wa.qr && (
              <div className="qr-box">
                <img src={wa.qr} alt="WhatsApp QR" className="h-52 w-52 rounded-2xl bg-white p-2.5" />
                <p className="mt-3 text-xs font-bold">
                  WhatsApp kholein → <b>Linked Devices</b> → <b>Link a Device</b> → ye QR scan karein
                </p>
              </div>
            )}

            <div className="flex flex-wrap gap-2">
              {wa.status !== 'connected' ? (
                <button onClick={() => connectWa(true)} disabled={waBusy} className="btn btn-green text-xs">
                  {waBusy ? <Loader2 size={14} className="animate-spin" /> : <QrCode size={14} />} Generate WhatsApp QR
                </button>
              ) : (
                <button onClick={disconnectWa} disabled={waBusy} className="btn btn-red text-xs">
                  Disconnect WhatsApp
                </button>
              )}
              <button onClick={fetchWaStatus} className="btn btn-ghost text-xs">
                <RefreshCw size={14} /> Refresh status
              </button>
            </div>

            <div className="auto-note">
              <BellRing size={16} className="shrink-0 text-indigo-600" />
              <span>
                Reminders sirf <b>automatic</b> jate hain — roz <b>subah 9:30 AM (IST)</b>. Manual bulk send ka option nahi hai.
              </span>
            </div>
          </section>

          <form onSubmit={saveSettings} className="space-y-5">
            {/* Late fee & toggles */}
            <section className="neu space-y-4 p-5">
              <h2 className="flex items-center gap-2 font-extrabold">
                <AlertTriangle size={17} className="text-amber-600" /> Late Fee Rule & Auto-Send
              </h2>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="label">Grace Period (expiry ke baad din)</label>
                  <input
                    className="input"
                    type="number"
                    min="0"
                    max="30"
                    value={f.late_fee_grace_days}
                    onChange={(e) => setF({ ...f, late_fee_grace_days: e.target.value })}
                  />
                  <p className="muted mt-1 text-[11px] font-medium">Itne din ke andar fee nahi bhari to extra charge lagega.</p>
                </div>
                <div>
                  <label className="label">Extra Late Charge (₹)</label>
                  <input
                    className="input"
                    type="number"
                    min="0"
                    value={f.late_fee_amount}
                    onChange={(e) => setF({ ...f, late_fee_amount: e.target.value })}
                  />
                </div>
              </div>
              <div className="grid gap-2.5 sm:grid-cols-2">
                <Switch
                  checked={f.wa_auto_receipt}
                  onChange={(v) => setF({ ...f, wa_auto_receipt: v })}
                  label="Auto fee receipt"
                  hint="Admission / renewal par WhatsApp receipt"
                />
                <Switch
                  checked={f.wa_auto_enabled}
                  onChange={(v) => setF({ ...f, wa_auto_enabled: v })}
                  label="Daily reminders • 9:30 AM"
                  hint="Due / expiry reminders apne aap"
                />
              </div>
            </section>

            {/* Library info */}
            <section className="neu space-y-4 p-5">
              <h2 className="font-extrabold">Library Information</h2>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="label">Library Name</label>
                  <input className="input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} required />
                </div>
                <div>
                  <label className="label">Owner Name</label>
                  <input className="input" value={f.owner_name} onChange={(e) => setF({ ...f, owner_name: e.target.value })} required />
                </div>
                <div>
                  <label className="label">UPI ID</label>
                  <input className="input" value={f.upi_id} onChange={(e) => setF({ ...f, upi_id: e.target.value })} placeholder="name@upi" />
                </div>
                <div>
                  <label className="label">Total Seats</label>
                  <input
                    className="input"
                    type="number"
                    min="1"
                    max="1000"
                    value={f.total_seats}
                    onChange={(e) => setF({ ...f, total_seats: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label className="label">New Registration Fee (₹)</label>
                  <input
                    className="input"
                    type="number"
                    min="0"
                    value={f.registration_fee}
                    onChange={(e) => setF({ ...f, registration_fee: e.target.value })}
                  />
                </div>
                <div>
                  <label className="label">Address</label>
                  <input className="input" value={f.address} onChange={(e) => setF({ ...f, address: e.target.value })} />
                </div>
              </div>
            </section>

            {/* Slot plans */}
            <section className="neu space-y-3 p-5">
              <h2 className="font-extrabold">Shift / Slot Plans</h2>
              {plans.map((p, i) => (
                <div key={i} className="flex items-end gap-2.5">
                  <div className="flex-1">
                    <label className="label">Hours</label>
                    <input className="input" type="number" min="1" max="24" value={p.hours} onChange={(e) => updPlan(i, { hours: e.target.value })} />
                  </div>
                  <div className="flex-1">
                    <label className="label">Monthly Fee (₹)</label>
                    <input className="input" type="number" min="0" value={p.monthly_fee} onChange={(e) => updPlan(i, { monthly_fee: e.target.value })} />
                  </div>
                  <button type="button" onClick={() => setPlans((x) => x.filter((_, j) => j !== i))} className="btn btn-red px-3 py-2.5" aria-label="Remove plan">
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}
              <button type="button" onClick={() => setPlans((x) => [...x, { hours: '', monthly_fee: 0 }])} className="btn btn-ghost w-full text-xs">
                <Plus size={15} /> Add Slot Plan
              </button>
            </section>

            {/* Offers */}
            <section className="neu space-y-3 p-5">
              <h2 className="font-extrabold">Discount Offers</h2>
              {offers.map((o, i) => (
                <div key={i} className="neu-in space-y-2.5 p-3">
                  <div className="flex gap-2">
                    <input className="input" placeholder="Offer label" value={o.label} onChange={(e) => updOffer(i, { label: e.target.value })} />
                    <button type="button" onClick={() => setOffers((x) => x.filter((_, j) => j !== i))} className="btn btn-red px-3" aria-label="Remove offer">
                      <Trash2 size={16} />
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                    <div>
                      <label className="label">Type</label>
                      <select className="input" value={o.type} onChange={(e) => updOffer(i, { type: e.target.value })}>
                        <option value="percent">% off</option>
                        <option value="flat">₹ off</option>
                        <option value="fixed">Fixed (₹)</option>
                      </select>
                    </div>
                    <div>
                      <label className="label">Value</label>
                      <input className="input" type="number" min="0" value={o.value} onChange={(e) => updOffer(i, { value: e.target.value })} />
                    </div>
                    <div>
                      <label className="label">Hours (0=All)</label>
                      <input className="input" type="number" min="0" max="24" value={o.hours} onChange={(e) => updOffer(i, { hours: e.target.value })} />
                    </div>
                    <div>
                      <label className="label">Min Months</label>
                      <input className="input" type="number" min="1" value={o.min_months} onChange={(e) => updOffer(i, { min_months: e.target.value })} />
                    </div>
                  </div>
                  <Switch checked={!!o.new_only} onChange={(v) => updOffer(i, { new_only: v })} label="Sirf naye admission par" />
                </div>
              ))}
              <button type="button" onClick={() => setOffers((x) => [...x, { ...NEW_OFFER }])} className="btn btn-ghost w-full text-xs">
                <Plus size={15} /> Add Offer
              </button>
            </section>

            <button className="btn btn-primary w-full py-3 text-sm" disabled={saving}>
              {saving && <Loader2 size={16} className="animate-spin" />} Save All Settings
            </button>
          </form>

          {/* Change password */}
          <form onSubmit={changePassword} className="neu space-y-4 p-5">
            <h2 className="flex items-center gap-2 font-extrabold">
              <KeyRound size={17} className="text-indigo-600" /> Change Admin Password
            </h2>
            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className="label">Old Password *</label>
                <input className="input" type="password" value={pw.old_password} onChange={(e) => setPw({ ...pw, old_password: e.target.value })} required />
              </div>
              <div>
                <label className="label">New Password (min 6) *</label>
                <input className="input" type="password" minLength={6} value={pw.new_password} onChange={(e) => setPw({ ...pw, new_password: e.target.value })} required />
              </div>
              <div>
                <label className="label">Confirm New Password *</label>
                <input className="input" type="password" minLength={6} value={pw.confirm_password} onChange={(e) => setPw({ ...pw, confirm_password: e.target.value })} required />
              </div>
            </div>
            <button className="btn btn-ghost text-xs" disabled={pwBusy}>
              {pwBusy && <Loader2 size={14} className="animate-spin" />} Update Password
            </button>
          </form>
        </div>
      )}
    </Shell>
  );
}
