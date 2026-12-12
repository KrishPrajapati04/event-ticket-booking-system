import { Route, Routes } from 'react-router';

import AppShell from '../components/layout/AppShell.jsx';
import AdminEventsPage from '../features/admin/pages/AdminEventsPage.jsx';
import AdminLayout from '../features/admin/components/AdminLayout.jsx';
import AdminOverviewPage from '../features/admin/pages/AdminOverviewPage.jsx';
import AdminEventPage from '../features/admin/pages/AdminEventPage.jsx';
import AuthProvider from '../features/auth/context/AuthProvider.jsx';
import LoginPage from '../features/auth/pages/LoginPage.jsx';
import RegisterPage from '../features/auth/pages/RegisterPage.jsx';
import MyBookingsPage from '../features/bookings/pages/MyBookingsPage.jsx';
import DiscoveryPage from '../features/discovery/pages/DiscoveryPage.jsx';
import EventsPage from '../features/events/pages/EventsPage.jsx';
import EventSelectionPage from '../features/events/pages/EventSelectionPage.jsx';
import AdminRoute from './guards/AdminRoute.jsx';
import AuthenticatedRoute from './guards/AuthenticatedRoute.jsx';
import PublicRoute from './guards/PublicRoute.jsx';
import NotFoundPage from './NotFoundPage.jsx';

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route element={<AppShell />}>
          <Route index element={<DiscoveryPage />} />
          <Route element={<PublicRoute />}>
            <Route path="login" element={<LoginPage />} />
            <Route path="register" element={<RegisterPage />} />
          </Route>
          <Route element={<AuthenticatedRoute />}>
            <Route path="events" element={<EventsPage />} />
            <Route path="events/:id" element={<EventSelectionPage />}>
              <Route path="book" element={null} />
            </Route>
            <Route path="bookings" element={<MyBookingsPage />} />
          </Route>
          <Route path="*" element={<NotFoundPage />} />
        </Route>
        <Route element={<AuthenticatedRoute />}>
          <Route element={<AdminRoute />}>
            <Route path="admin" element={<AdminLayout />}>
              <Route index element={<AdminOverviewPage />} />
              <Route path="events" element={<AdminEventsPage />} />
              <Route path="events/new" element={<AdminEventPage key="create" mode="create" />} />
              <Route path="events/:id" element={<AdminEventPage key="details" mode="details" />} />
              <Route path="events/:id/edit" element={<AdminEventPage key="edit" mode="edit" />} />
            </Route>
          </Route>
        </Route>
      </Routes>
    </AuthProvider>
  );
}
