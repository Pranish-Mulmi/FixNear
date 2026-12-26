import { useAuth } from '../../auth/AuthContext.jsx';
import { useNotifications } from '../../components/Notifications.jsx';
import Header from '../../components/Header.jsx';
import { AppVersion, MenuList, ProfileHead } from '../../components/ProfileShell.jsx';

export default function Profile() {
  const { user, logout } = useAuth();
  const { unread } = useNotifications();
  return (
    <>
      <Header />
      <div className="screen">
        <ProfileHead name={user.name} sub={user.email} />
        <MenuList rows={[
          { to: '/profile/payment-methods', icon: 'wallet', label: 'Payment methods' },
          { to: '/bills', icon: 'receipt', label: 'Bills & receipts' },
          { to: '/notifications', icon: 'bell', label: 'Notifications', hint: unread ? `${unread} new` : null },
          { to: '/profile/security', icon: 'lock', label: 'Security & Login' },
          { onClick: logout, icon: 'logout', label: 'Log out', danger: true },
        ]} />
        <AppVersion />
      </div>
    </>
  );
}
