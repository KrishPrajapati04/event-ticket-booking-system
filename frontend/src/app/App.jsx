import { Route, Routes } from 'react-router';

import AppShell from '../components/layout/AppShell.jsx';
import AuthProvider from '../features/auth/context/AuthProvider.jsx';
import LoginPage from '../features/auth/pages/LoginPage.jsx';
import RegisterPage from '../features/auth/pages/RegisterPage.jsx';
import DiscoveryPage from '../features/discovery/pages/DiscoveryPage.jsx';
import NotFoundPage from './NotFoundPage.jsx';

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route element={<AppShell />}>
          <Route index element={<DiscoveryPage />} />
          <Route path="login" element={<LoginPage />} />
          <Route path="register" element={<RegisterPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </AuthProvider>
  );
}
