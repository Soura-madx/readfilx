import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { BookOpen, IndianRupee, LayoutGrid, LogOut, Settings, Users } from 'lucide-react';
import { useFx } from './Fx.jsx';

const NAV = [
  { to: '/admin', label: 'Seat Map', icon: LayoutGrid },
  { to: '/admin/students', label: 'Students', icon: Users },
  { to: '/admin/payments', label: 'Payments', icon: IndianRupee },
  { to: '/admin/settings', label: 'Settings', icon: Settings },
];

export default function Navbar({ subtitle }) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const fx = useFx();
  const [modalOpen, setModalOpen] = useState(false);

  useEffect(() => {
    const check = () => setModalOpen(Boolean(document.querySelector('.modal-back')));
    check();
    const obs = new MutationObserver(check);
    obs.observe(document.body, { childList: true, subtree: true });
    return () => obs.disconnect();
  }, []);

  const logout = async () => {
    const ok = await fx.confirm({
      title: 'Logout karna hai?',
      message: 'Aapko dobara login karna padega.',
      confirmText: 'Logout',
      danger: true,
    });
    if (!ok) return;
    localStorage.removeItem('owner_token');
    navigate('/login');
  };

  return (
    <>
      <header
        className={`sticky top-0 z-20 px-3 pt-3 transition-opacity duration-150 ${
          modalOpen ? 'pointer-events-none opacity-0' : 'opacity-100'
        }`}
      >
        <div className="liquid mx-auto flex max-w-6xl items-center justify-between gap-3 rounded-[26px] px-3 py-2.5 sm:px-4">
          <Link to="/admin" className="flex min-w-0 items-center gap-3">
            <div className="logo3d">
              <BookOpen size={19} />
            </div>
            <div className="min-w-0">
              <h1 className="brand truncate text-base font-extrabold leading-tight sm:text-lg">ReadFlix</h1>
              {subtitle && <p className="muted hidden truncate text-[11px] font-semibold sm:block">{subtitle}</p>}
            </div>
          </Link>

          <nav className="hidden items-center gap-1 lg:flex">
            {NAV.map(({ to, label, icon: Icon }) => (
              <Link key={to} to={to} className={`nav-pill ${pathname === to ? 'active' : ''}`}>
                <Icon size={15} />
                {label}
              </Link>
            ))}
          </nav>

          <button onClick={logout} className="btn btn-ghost px-3 py-2 text-xs" title="Logout">
            <LogOut size={14} /> <span className="hidden sm:inline">Logout</span>
          </button>
        </div>
      </header>

      {/* Mobile floating bottom bar — modal khulne par auto-hide */}
      {!modalOpen && (
        <nav className="liquid fixed inset-x-3 bottom-[calc(0.75rem+env(safe-area-inset-bottom,0px))] z-20 flex rounded-[26px] p-1.5 lg:hidden">
          {NAV.map(({ to, label, icon: Icon }) => {
            const active = pathname === to;
            return (
              <Link key={to} to={to} className={`tab-item ${active ? 'active' : ''}`}>
                <Icon size={19} />
                <span>{label}</span>
              </Link>
            );
          })}
        </nav>
      )}
    </>
  );
}