import { Navigate, Route, Routes } from 'react-router-dom';
import Login from './pages/Login.jsx';
import SeatMap from './pages/SeatMap.jsx';
import Students from './pages/Students.jsx';
import Payments from './pages/Payments.jsx';
import Settings from './pages/Settings.jsx';

function Guard({ children }) {
  if (!localStorage.getItem('owner_token')) return <Navigate to="/login" replace />;
  return children;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/admin" element={<Guard><SeatMap /></Guard>} />
      <Route path="/admin/students" element={<Guard><Students /></Guard>} />
      <Route path="/admin/payments" element={<Guard><Payments /></Guard>} />
      <Route path="/admin/settings" element={<Guard><Settings /></Guard>} />
      {/* No public website: everything else goes to the admin panel */}
      <Route path="*" element={<Navigate to="/admin" replace />} />
    </Routes>
  );
}
