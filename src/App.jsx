import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
const Login = lazy(() => import('./pages/Login.jsx'));
const SeatMap = lazy(() => import('./pages/SeatMap.jsx'));
const Students = lazy(() => import('./pages/Students.jsx'));
const Payments = lazy(() => import('./pages/Payments.jsx'));
const Settings = lazy(() => import('./pages/Settings.jsx'));


const PageLoader = () => (
  <div className="flex min-h-screen items-center justify-center">
    <Loader2 className="animate-spin text-indigo-600" size={28} />
  </div>
);
function Guard({ children }) {
  if (!localStorage.getItem('owner_token')) return <Navigate to="/login" replace />;
  return children;
}

export default function App() {
  return (
    <Suspense fallback={<PageLoader />}>
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/admin" element={<Guard><SeatMap /></Guard>} />
      <Route path="/admin/students" element={<Guard><Students /></Guard>} />
      <Route path="/admin/payments" element={<Guard><Payments /></Guard>} />
      <Route path="/admin/settings" element={<Guard><Settings /></Guard>} />
      {/* No public website: everything else goes to the admin panel */}
      <Route path="*" element={<Navigate to="/admin" replace />} />
    </Routes>
    </Suspense>
  );
}
