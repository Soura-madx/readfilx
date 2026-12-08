import { useCallback, useEffect, useState } from 'react';
import { Clock, LayoutGrid, Sparkles, Users } from 'lucide-react';
import { api } from '../api.js';
import Shell from '../components/Shell.jsx';
import SeatBox from '../components/SeatBox.jsx';
import SeatModal from '../components/SeatModal.jsx';
import Tilt from '../components/Tilt.jsx';
import CountUp from '../components/CountUp.jsx';
import { useFx } from '../components/Fx.jsx';

const FILTERS = [
  ['all', 'All Seats'],
  ['available', 'Available'],
  ['demo', '2-Day Demo'],
  ['expiring', 'Expiring (3d)'],
  ['expired', 'Expired'],
];

const greeting = () => {
  const h = Number(new Date().toLocaleString('en-IN', { hour: 'numeric', hour12: false, timeZone: 'Asia/Kolkata' }));
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
};

function Stat({ icon: Icon, tone, label, sub, value }) {
  return (
    <Tilt className="tile" max={12}>
      <div className={`tile-ico tone-${tone}`}>
        <Icon size={18} />
      </div>
      <p className="tile-val">{value === undefined ? '–' : <CountUp value={value} />}</p>
      <p className="tile-label">{label}</p>
      {sub && <p className="tile-sub">{sub}</p>}
    </Tilt>
  );
}

export default function SeatMap() {
  const fx = useFx();
  const [filter, setFilter] = useState('all');
  const [summary, setSummary] = useState(null);
  const [seats, setSeats] = useState([]);
  const [library, setLibrary] = useState(null);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const [s, g, l] = await Promise.all([api('/seats/summary'), api(`/seats?filter=${filter}`), api('/library')]);
      setSummary(s);
      setSeats(g.seats);
      setLibrary(l.library);
      setSelected((prev) => (prev ? g.seats.find((x) => x._id === prev._id) || null : null));
    } catch (e) {
      fx.toast.error('Data load nahi hua', e.message);
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter]);

  useEffect(() => {
    load();
  }, [load]);

  const benches = [];
  for (let i = 0; i < seats.length; i += 2) benches.push(seats.slice(i, i + 2));

  return (
    <Shell subtitle="Live seat map • fees • WhatsApp receipts" wide>
      {/* Hero */}
      <section className="hero p-5 sm:p-7">
        <div className="orb orb-a" />
        <div className="orb orb-b" />
        <div className="relative z-10">
          <p className="text-[11px] font-bold uppercase tracking-[.22em] text-indigo-200">{greeting()}</p>
          <h2 className="mt-1 text-2xl font-extrabold sm:text-3xl">{library?.name || 'ReadFlix Library'}</h2>
          <p className="mt-1 text-xs font-medium text-indigo-100/80">
            Aaj ka poora overview — seats, students aur fees ek jagah.
          </p>
        </div>
        <div className="relative z-10 mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Stat
            icon={LayoutGrid}
            tone="indigo"
            label="Total Seats"
            sub={summary ? `${summary.available_seats} free` : ''}
            value={summary?.total_seats}
          />
          <Stat icon={Users} tone="green" label="Paid Students" value={summary?.active_students} />
          <Stat icon={Sparkles} tone="sky" label="2-Day Demo" value={summary?.demo_students} />
          <Stat
            icon={Clock}
            tone="amber"
            label="Due / Expired"
            value={summary ? summary.expiring_soon + summary.expired : undefined}
          />
        </div>
      </section>

      {/* Filters */}
      <div className="no-scrollbar mt-5 flex gap-2 overflow-x-auto px-2 pb-3 pt-2">
        {FILTERS.map(([key, label]) => (
          <button key={key} onClick={() => setFilter(key)} className={`pill ${filter === key ? 'on' : ''}`}>
            {label}
          </button>
        ))}
      </div>

      <div className="muted mb-3 flex flex-wrap gap-x-4 gap-y-1 px-1 text-[11px] font-semibold">
        <span><i className="dot seg-free" />Available</span>
        <span><i className="dot seg-active" />Active</span>
        <span><i className="dot seg-demo" />2-Day Demo</span>
        <span><i className="dot seg-expiring" />Expiring (3d)</span>
        <span><i className="dot seg-expired" />Expired</span>
      </div>

      {/* Reading hall */}
      {loading ? (
        <div className="hall">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {Array.from({ length: 10 }).map((_, i) => (
              <div key={i} className="skeleton h-28" />
            ))}
          </div>
        </div>
      ) : seats.length === 0 ? (
        <p className="muted py-16 text-center text-sm font-semibold">Is filter mein koi seat nahi hai.</p>
      ) : (
        <div className="hall">
          <div className="mb-4 flex items-center justify-between text-[11px] font-bold">
            <span className="hall-chip">🚪 Entrance</span>
            <span className="hall-chip">📖 Self-Study Reading Hall</span>
          </div>
          <div className="grid grid-cols-2 gap-x-4 gap-y-5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {benches.map((pair, i) => (
              <div key={i} className="bench">
                {pair.map((seat, j) => (
                  <SeatBox
                    key={seat._id}
                    seat={seat}
                    filter={filter}
                    index={i * 2 + j}
                    onClick={() => setSelected(seat)}
                  />
                ))}
              </div>
            ))}
          </div>
        </div>
      )}

      {selected && library && (
        <SeatModal
          key={selected._id}
          seat={selected}
          library={library}
          onClose={() => setSelected(null)}
          onChanged={load}
        />
      )}
    </Shell>
  );
}
