import { useEffect, useState } from 'react';
import { CheckCircle2, Loader2, Send } from 'lucide-react';
import { api } from '../api.js';
import Shell from '../components/Shell.jsx';
import Tilt from '../components/Tilt.jsx';
import CountUp from '../components/CountUp.jsx';
import Pagination from '../components/Pagination.jsx';
import { useFx } from '../components/Fx.jsx';
import { fmtDate, fmtINR, todayInput } from '../utils.js';

const PAGE_SIZE = 8;
const inr = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;

export default function Payments() {
  const fx = useFx();
  const [month, setMonth] = useState(todayInput().slice(0, 7));
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [sendingId, setSendingId] = useState(null);
  const [page, setPage] = useState(1);

  const load = () => {
    if (!month) return;
    setLoading(true);
    api(`/payments/report?month=${month}`)
      .then((r) => setReport(r))
      .catch((e) => fx.toast.error('Report load nahi hui', e.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    setPage(1);
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [month]);

  const resendReceipt = async (p) => {
    setSendingId(p._id);
    try {
      await api(`/payments/${p._id}/resend-receipt`, { method: 'POST' });
      fx.toast.magic('Receipt bhej di gayi', `${p.student_name} ko WhatsApp par ${p.receipt_no || 'receipt'} mil gayi.`);
      load();
    } catch (e) {
      fx.toast.error('Receipt nahi gayi', e.message);
    } finally {
      setSendingId(null);
    }
  };

  const tiles = report
    ? [
        { label: `Total (${report.count} receipts)`, value: report.total, tone: 'indigo' },
        { label: 'New Admissions', value: report.admission_total, tone: 'green' },
        { label: 'Renewals', value: report.renewal_total, tone: 'amber' },
        { label: 'Late Fines', value: report.late_fee_total, tone: 'rose' },
      ]
    : [];

  const payments = report?.payments || [];
  const paginated = payments.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <Shell subtitle="Monthly collection & WhatsApp receipts">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-lg font-extrabold">Collection Report</h2>
        <input type="month" className="input w-auto" value={month} onChange={(e) => setMonth(e.target.value)} />
      </div>

      {loading && !report ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="skeleton h-24" />
          ))}
        </div>
      ) : (
        report && (
          <>
            <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-4">
              {tiles.map((t) => (
                <Tilt key={t.label} className="neu stat-neu p-4 text-center" max={10}>
                  <p className={`stat-val tone-text-${t.tone}`}>
                    <CountUp value={t.value} format={inr} />
                  </p>
                  <p className="muted mt-1 text-[11px] font-bold">{t.label}</p>
                </Tilt>
              ))}
            </div>

            {payments.length === 0 ? (
              <p className="muted py-14 text-center text-sm font-semibold">Is mahine koi payment nahi hui.</p>
            ) : (
              <>
                <div className="mt-5 space-y-3">
                  {paginated.map((p, i) => (
                    <div key={p._id} className="neu list-in flex flex-wrap items-center justify-between gap-3 p-4" style={{ '--i': i }}>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="badge badge-mute">{p.receipt_no || 'REC'}</span>
                          <p className="truncate text-sm font-extrabold">{p.student_name}</p>
                        </div>
                        <p className="muted mt-1 text-xs font-semibold">
                          Seat {p.seat_number} • {fmtDate(p.paid_on)} • Till {fmtDate(p.new_expiry)} • {p.payment_mode || 'Cash'}
                        </p>
                      </div>

                      <div className="flex items-center gap-3">
                        <div className="text-right">
                          <p className="text-base font-extrabold">{fmtINR(p.amount)}</p>
                          {p.late_fee_included > 0 && (
                            <p className="text-[10px] font-bold text-rose-600">(incl. ₹{p.late_fee_included} fine)</p>
                          )}
                        </div>
                        <button
                          onClick={() => resendReceipt(p)}
                          disabled={sendingId === p._id}
                          className={`btn px-3 py-2 text-xs ${p.receipt_sent ? 'btn-ghost' : 'btn-green'}`}
                          title="Send / resend WhatsApp receipt"
                        >
                          {sendingId === p._id ? (
                            <Loader2 size={13} className="animate-spin" />
                          ) : p.receipt_sent ? (
                            <CheckCircle2 size={13} className="text-emerald-600" />
                          ) : (
                            <Send size={13} />
                          )}
                          {p.receipt_sent ? 'Sent' : 'Send'}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
                <Pagination page={page} pageSize={PAGE_SIZE} total={payments.length} onPage={setPage} />
              </>
            )}
          </>
        )
      )}
    </Shell>
  );
}
