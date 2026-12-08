import { useEffect, useMemo, useState } from 'react';
import { MessageCircle, Search } from 'lucide-react';
import { api } from '../api.js';
import Shell from '../components/Shell.jsx';
import Avatar from '../components/Avatar.jsx';
import Pagination from '../components/Pagination.jsx';
import { useFx } from '../components/Fx.jsx';
import { calculateLateFine, expiryInfo, fmtDate, fmtINR, reminderLink, slotLabel, statusText } from '../utils.js';

const TABS = [
  ['active', 'Active'],
  ['demo', '2-Day Demo'],
  ['overdue', 'Overdue'],
  ['vacated', 'Vacated'],
];

const PAGE_SIZE = 8;

export default function Students() {
  const fx = useFx();
  const [students, setStudents] = useState([]);
  const [library, setLibrary] = useState(null);
  const [tab, setTab] = useState('active');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([api('/students'), api('/library')])
      .then(([s, l]) => {
        setStudents(s.students);
        setLibrary(l.library);
      })
      .catch((e) => fx.toast.error('Students load nahi hue', e.message))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    setPage(1);
  }, [tab, q]);

  const list = useMemo(() => {
    const term = q.trim().toLowerCase();
    return students
      .filter((s) => {
        if (tab === 'vacated') return s.status === 'vacated';
        if (s.status !== 'active') return false;
        if (tab === 'demo') return !!s.is_demo;
        if (tab === 'overdue') return expiryInfo(s.expiry_date).days_left < 0;
        return true;
      })
      .filter(
        (s) =>
          !term || s.name.toLowerCase().includes(term) || s.phone.includes(term) || String(s.seat_number) === term
      );
  }, [students, tab, q]);

  const paginated = list.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <Shell subtitle={`${list.length} students • demo & late-fine tracking`}>
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative sm:w-72">
          <Search size={15} className="muted absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            className="input pl-9"
            placeholder="Naam, phone ya seat number…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
        <div className="no-scrollbar flex gap-2 overflow-x-auto px-2 pb-3 pt-2">
          {TABS.map(([key, label]) => (
            <button key={key} onClick={() => setTab(key)} className={`pill ${tab === key ? 'on' : ''}`}>
              {label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="grid gap-3 md:grid-cols-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="skeleton h-28" />
          ))}
        </div>
      ) : list.length === 0 ? (
        <p className="muted py-16 text-center text-sm font-semibold">Koi student nahi mila.</p>
      ) : (
        <>
          <div className="grid gap-3.5 md:grid-cols-2">
            {paginated.map((s, i) => {
              const info = expiryInfo(s.expiry_date);
              const vacated = s.status === 'vacated';
              const fine = !vacated && library ? calculateLateFine(s, library) : 0;
              return (
                <div key={s._id} className="neu list-in p-4" style={{ '--i': i }}>
                  <div className="flex items-start gap-3">
                    <Avatar name={s.name} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <p className="truncate text-sm font-extrabold">{s.name}</p>
                        {s.is_demo && <span className="badge badge-demo">DEMO</span>}
                      </div>
                      <p className="muted text-[11px] font-semibold">
                        {s.phone} • Seat {s.seat_number} • {slotLabel(s)}
                      </p>
                    </div>
                    {vacated ? (
                      <span className="badge badge-mute">Vacated</span>
                    ) : (
                      <span className={`badge badge-${info.color_status}`}>{statusText(info)}</span>
                    )}
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-white/50 pt-3 text-xs">
                    <div className="font-semibold">
                      Fee: <b>{fmtINR(s.fee_amount)}</b>
                      {fine > 0 && <span className="badge badge-expired ml-1.5">+₹{fine} late fine</span>}
                    </div>
                    <div className="muted font-semibold">
                      {vacated ? 'Vacated' : 'Expiry'}:{' '}
                      <b className="text-[color:var(--ink)]">
                        {fmtDate(vacated && s.vacated_at ? s.vacated_at : s.expiry_date)}
                      </b>
                    </div>
                    {!vacated && library && (
                      <a
                        href={reminderLink(s, library)}
                        target="_blank"
                        rel="noreferrer"
                        className="btn btn-green px-3 py-1.5 text-[11px]"
                      >
                        <MessageCircle size={13} /> WhatsApp
                      </a>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <Pagination page={page} pageSize={PAGE_SIZE} total={list.length} onPage={setPage} />
        </>
      )}
    </Shell>
  );
}
