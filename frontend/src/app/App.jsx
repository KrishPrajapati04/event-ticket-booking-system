import { Route, Routes } from 'react-router';

import AppShell from '../components/layout/AppShell.jsx';
import DiscoveryPage from '../features/discovery/pages/DiscoveryPage.jsx';
import NotFoundPage from './NotFoundPage.jsx';

export default function App() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route index element={<DiscoveryPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
