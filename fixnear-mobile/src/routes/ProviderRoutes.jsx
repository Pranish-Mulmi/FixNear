import { Route } from 'react-router-dom';
import RequireRole from '../auth/RequireRole.jsx';
import { Shell, TabsLayout } from '../components/AppShell.jsx';
import NotificationsPage from '../components/NotificationsPage.jsx';
import BillsPage from '../components/BillsPage.jsx';
import BillPage from '../components/BillPage.jsx';
import Dashboard from '../pages/provider/Dashboard.jsx';
import Requests from '../pages/provider/Requests.jsx';
import RequestDetail from '../pages/provider/RequestDetail.jsx';
import Earnings from '../pages/provider/Earnings.jsx';
import PaymentQr from '../pages/provider/PaymentQr.jsx';
import Business from '../pages/provider/Business.jsx';

// Bottom-nav tabs for providers
export const PROVIDER_TABS = [
  { to: '/provider', icon: 'home', label: 'Home', end: true },
  { to: '/provider/requests', icon: 'requests', label: 'Requests' },
  { to: '/provider/profile', icon: 'user', label: 'Profile', badge: true, also: ['/provider/notifications', '/provider/bills', '/provider/payment-qr', '/provider/business'] },
];
const P = '/provider/profile';

// All provider routes.
export default function providerRoutes() {
  return (
    <Route element={<RequireRole roles={['provider']}><Shell /></RequireRole>}>
      <Route element={<TabsLayout tabs={PROVIDER_TABS} />}>
        <Route path="/provider" element={<Dashboard />} />
        <Route path="/provider/requests" element={<Requests />} />
        <Route path="/provider/profile" element={<Earnings />} />
      </Route>
      <Route path="/provider/requests/:id" element={<RequestDetail />} />
      <Route path="/provider/payment-qr" element={<PaymentQr />} />
      <Route path="/provider/business" element={<Business />} />
      <Route path="/provider/notifications" element={<NotificationsPage requestBase="/provider/requests" backTo={P} profilePath={P} />} />
      <Route path="/provider/bills" element={<BillsPage base="/provider/bills" role="provider" backTo={P} profilePath={P} />} />
      <Route path="/provider/bills/:id" element={<BillPage viewer="provider" backTo="/provider/bills" profilePath={P} />} />
    </Route>
  );
}
