import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  CheckCircle2,
  Info,
  MessageCircle,
  Sparkles,
  UserPlus,
  X,
  XCircle,
} from 'lucide-react';
import { burst } from '../fx/confetti.js';

const FxContext = createContext(null);
export const useFx = () => useContext(FxContext);

const TOAST_ICON = { success: CheckCircle2, error: XCircle, info: Info, magic: Sparkles };

const THEMES = {
  register: { grad: 'linear-gradient(135deg,#6366f1,#8b5cf6)', glow: 'rgba(99,102,241,.55)', Icon: UserPlus, spark: '#818cf8' },
  fee: { grad: 'linear-gradient(135deg,#f59e0b,#fbbf24)', glow: 'rgba(245,158,11,.55)', coin: true, spark: '#fbbf24' },
  demo: { grad: 'linear-gradient(135deg,#0ea5e9,#38bdf8)', glow: 'rgba(14,165,233,.5)', Icon: Sparkles, spark: '#38bdf8' },
  shift: { grad: 'linear-gradient(135deg,#f97316,#fbbf24)', glow: 'rgba(249,115,22,.5)', Icon: ArrowLeftRight, spark: '#fb923c' },
  connected: { grad: 'linear-gradient(135deg,#16a34a,#25d366)', glow: 'rgba(37,211,102,.55)', Icon: MessageCircle, spark: '#4ade80' },
};

let uid = 0;

export function FxProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const [celebration, setCelebration] = useState(null);
  const [dialog, setDialog] = useState(null);
  const celebTimer = useRef(null);

  const dismissToast = useCallback((id) => {
    setToasts((t) => t.map((x) => (x.id === id ? { ...x, leaving: true } : x)));
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 280);
  }, []);

  const pushToast = useCallback(
    (type, title, desc, duration = 4200) => {
      const id = ++uid;
      setToasts((t) => [...t.slice(-3), { id, type, title, desc, duration }]);
      setTimeout(() => dismissToast(id), duration);
      return id;
    },
    [dismissToast]
  );

  const toast = useMemo(
    () => ({
      success: (title, desc) => pushToast('success', title, desc),
      error: (title, desc) => pushToast('error', title, desc, 5600),
      info: (title, desc) => pushToast('info', title, desc),
      magic: (title, desc) => pushToast('magic', title, desc, 4800),
    }),
    [pushToast]
  );

  const celebrate = useCallback((opts) => {
    clearTimeout(celebTimer.current);
    setCelebration({ ...opts, id: ++uid });
    burst(opts.kind);
    celebTimer.current = setTimeout(() => setCelebration(null), opts.duration || 3000);
  }, []);

  const confirm = useCallback((opts) => new Promise((resolve) => setDialog({ ...opts, resolve })), []);

  const closeDialog = useCallback(
    (value) => {
      dialog?.resolve(value);
      setDialog(null);
    },
    [dialog]
  );

  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== 'Escape') return;
      if (dialog) closeDialog(false);
      else if (celebration) setCelebration(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [dialog, celebration, closeDialog]);

  useEffect(() => () => clearTimeout(celebTimer.current), []);

  const value = useMemo(() => ({ toast, celebrate, confirm }), [toast, celebrate, confirm]);
  const theme = celebration ? THEMES[celebration.kind] || THEMES.register : null;

  return (
    <FxContext.Provider value={value}>
      {children}

      {/* Toasts */}
      <div className="toast-wrap" aria-live="polite">
        {toasts.map((t) => {
          const Icon = TOAST_ICON[t.type] || Info;
          return (
            <div key={t.id} className={`toast toast-${t.type} ${t.leaving ? 'toast-out' : ''}`} role="status">
              <div className="toast-ico">
                <Icon size={18} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="toast-title">{t.title}</p>
                {t.desc && <p className="toast-desc">{t.desc}</p>}
              </div>
              <button className="toast-x" onClick={() => dismissToast(t.id)} aria-label="Close">
                <X size={14} />
              </button>
              <span className="toast-bar" style={{ animationDuration: `${t.duration}ms` }} />
            </div>
          );
        })}
      </div>

      {/* Celebration overlay */}
      {celebration && theme && (
        <div className="fx-overlay" key={celebration.id} onClick={() => setCelebration(null)}>
          <div className="fx-card">
            <div className="fx-stage">
              {Array.from({ length: 12 }).map((_, i) => (
                <i
                  key={i}
                  className="spark"
                  style={{ '--a': `${i * 30}deg`, '--d': `${(i % 4) * 70}ms`, background: theme.spark }}
                />
              ))}
              {theme.coin ? (
                <div className="coin">
                  <span>₹</span>
                </div>
              ) : (
                <div className="fx-badge" style={{ background: theme.grad, boxShadow: `0 16px 44px ${theme.glow}` }}>
                  <theme.Icon size={40} strokeWidth={2.2} />
                  <svg className="fx-ring" viewBox="0 0 100 100" aria-hidden="true">
                    <circle cx="50" cy="50" r="46" />
                  </svg>
                </div>
              )}
            </div>
            <h3 className="fx-title">{celebration.title}</h3>
            {celebration.subtitle && <p className="fx-sub">{celebration.subtitle}</p>}
            {celebration.chip && <span className="fx-chip">{celebration.chip}</span>}
          </div>
        </div>
      )}

      {/* Confirm dialog */}
      {dialog && (
        <div className="dlg-back" onClick={() => closeDialog(false)}>
          <div className="dlg" onClick={(e) => e.stopPropagation()} role="alertdialog">
            <div className={`dlg-ico ${dialog.danger ? 'danger' : ''}`}>
              <AlertTriangle size={24} />
            </div>
            <h3 className="dlg-title">{dialog.title}</h3>
            {dialog.message && <p className="dlg-msg">{dialog.message}</p>}
            <div className="mt-4 flex gap-2">
              <button className="btn btn-ghost flex-1" onClick={() => closeDialog(false)}>
                {dialog.cancelText || 'Cancel'}
              </button>
              <button
                className={`btn flex-1 ${dialog.danger ? 'btn-danger' : 'btn-primary'}`}
                onClick={() => closeDialog(true)}
              >
                {dialog.confirmText || 'Confirm'}
              </button>
            </div>
          </div>
        </div>
      )}
    </FxContext.Provider>
  );
}
