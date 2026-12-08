import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { BookOpen, Eye, EyeOff, Loader2, LogIn } from 'lucide-react';
import { api } from '../api.js';
import { Backdrop } from '../components/Shell.jsx';
import { useFx } from '../components/Fx.jsx';

export default function Login() {
  const navigate = useNavigate();
  const fx = useFx();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);

  if (localStorage.getItem('owner_token')) return <Navigate to="/admin" replace />;

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const data = await api('/auth/login', { method: 'POST', auth: false, body: { identifier, password } });
      localStorage.setItem('owner_token', data.token);
      fx.toast.magic(`Welcome back, ${data.library?.owner_name || 'Owner'}!`, 'ReadFlix Library panel khul raha hai…');
      navigate('/admin', { replace: true });
    } catch (err) {
      fx.toast.error('Login nahi hua', err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="app flex min-h-screen flex-col items-center justify-center p-4">
      <Backdrop />

      {/* 3D rotating book cube */}
      <div className="cube-scene" aria-hidden="true">
        <div className="cube">
          {['front', 'back', 'right', 'left', 'top', 'bottom'].map((f) => (
            <div key={f} className={`cube-face ${f}`}>
              <BookOpen size={30} />
            </div>
          ))}
        </div>
      </div>

      <form onSubmit={submit} className="glass page-in w-full max-w-sm space-y-4 p-6 sm:p-7">
        <div className="text-center">
          <h1 className="brand text-2xl font-extrabold">ReadFlix Library</h1>
          <p className="muted mt-0.5 text-xs font-semibold">Management Panel • Seats, Fees & WhatsApp</p>
        </div>

        <div>
          <label className="label">Phone ya Email</label>
          <input
            className="input"
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            placeholder="9000000001"
            autoComplete="username"
            required
          />
        </div>

        <div>
          <label className="label">Password</label>
          <div className="relative">
            <input
              className="input pr-10"
              type={show ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              autoComplete="current-password"
              required
            />
            <button
              type="button"
              onClick={() => setShow((s) => !s)}
              className="muted absolute right-3 top-1/2 -translate-y-1/2"
              aria-label={show ? 'Hide password' : 'Show password'}
            >
              {show ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </div>

        <button className="btn btn-primary w-full py-3 text-sm" disabled={loading}>
          {loading ? <Loader2 size={16} className="animate-spin" /> : <LogIn size={16} />} Login
        </button>
      </form>
    </div>
  );
}
