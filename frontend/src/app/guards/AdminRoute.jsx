import { Outlet } from 'react-router';
import { useAuth } from '../../features/auth/context/useAuth.js';
import ForbiddenPage from '../ForbiddenPage.jsx';

export default function AdminRoute() {
  const { user } = useAuth();
  return user?.role === 'ADMIN' ? <Outlet /> : <ForbiddenPage />;
}
