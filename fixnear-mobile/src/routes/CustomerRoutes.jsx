import { Route } from 'react-router-dom';
import RequireRole from '../auth/RequireRole.jsx';
import { Shell, TabsLayout } from '../components/AppShell.jsx';
import { BookingDraftProvider } from '../components/BookingDraft.jsx';
import NotificationsPage from '../components/NotificationsPage.jsx';
import BillsPage from '../components/BillsPage.jsx';
import BillPage from '../components/BillPage.jsx';
import Dashboard from '../pages/customer/Dashboard.jsx';
import NewRequest from '../pages/customer/NewRequest.jsx';
import Diagnosis from '../pages/customer/Diagnosis.jsx';
import ChooseProvider from '../pages/customer/ChooseProvider.jsx';
import SchedulePay from '../pages/customer/SchedulePay.jsx';
import ScanToPay from '../pages/customer/ScanToPay.jsx';
import PayReturn from '../pages/customer/PayReturn.jsx';
import BookingSuccess from '../pages/customer/BookingSuccess.jsx';
import MyRequests from '../pages/customer/MyRequests.jsx';
import RequestDetail from '../pages/customer/RequestDetail.jsx';
import Profile from '../pages/customer/Profile.jsx';
import { PaymentMethods, Security } from '../pages/customer/Settings.jsx';

// Bottom-nav tabs for customers
export const CUSTOMER_TABS = [
  { to: '/home', icon: 'home', label: 'Home', end: true, also: ['/new'] },
  { to: '/requests', icon: 'requests', label: 'Requests' },
  { to: '/profile', icon: 'user', label: 'Profile', badge: true, also: ['/notifications', '/bills'] },
];

// All customer routes. Called as a function so the <Route> elements sit directly under <Routes>.
export default function customerRoutes() {
  return (
    <Route element={<RequireRole roles={['customer']}><BookingDraftProvider><Shell /></BookingDraftProvider></RequireRole>}>
      <Route element={<TabsLayout tabs={CUSTOMER_TABS} />}>
        <Route path="/home" element={<Dashboard />} />
        <Route path="/new" element={<NewRequest />} />
        <Route path="/requests" element={<MyRequests />} />
        <Route path="/profile" element={<Profile />} />
      </Route>
      <Route path="/diagnosis" element={<Diagnosis />} />
      <Route path="/choose/:key" element={<ChooseProvider />} />
      <Route path="/schedule/:providerId" element={<SchedulePay />} />
      <Route path="/checkout/:requestId" element={<ScanToPay />} />
      <Route path="/pay/return" element={<PayReturn />} />
      <Route path="/success/:requestId" element={<BookingSuccess />} />
      <Route path="/requests/:id" element={<RequestDetail />} />
      <Route path="/notifications" element={<NotificationsPage requestBase="/requests" backTo="/profile" />} />
      <Route path="/bills" element={<BillsPage base="/bills" backTo="/profile" />} />
      <Route path="/bills/:id" element={<BillPage backTo="/bills" />} />
      <Route path="/profile/payment-methods" element={<PaymentMethods />} />
      <Route path="/profile/security" element={<Security />} />
    </Route>
  );
}
