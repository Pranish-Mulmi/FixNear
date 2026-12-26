import { Navigate, Route, Routes } from 'react-router-dom';
import RequireRole from './auth/RequireRole.jsx';
import AdminLayout from './components/AdminLayout.jsx';
import AdminLogin from './pages/admin/AdminLogin.jsx';
import Overview from './pages/admin/Overview.jsx';
import Providers from './pages/admin/Providers.jsx';
import AdminRequests from './pages/admin/Requests.jsx';
import Commission from './pages/admin/Commission.jsx';
import Payments from './pages/admin/Payments.jsx';

export default function App() {
  return (
    <Routes>
      <Route path="/admin/login" element={<AdminLogin />} />
      <Route element={<RequireRole roles={['admin']}><AdminLayout /></RequireRole>}>
        <Route path="/admin" element={<Overview />} />
        <Route path="/admin/requests" element={<AdminRequests />} />
        <Route path="/admin/providers" element={<Providers />} />
        <Route path="/admin/commission" element={<Commission />} />
        <Route path="/admin/payments" element={<Payments />} />
      </Route>
      <Route path="*" element={<Navigate to="/admin" replace />} />
    </Routes>
  );
}
