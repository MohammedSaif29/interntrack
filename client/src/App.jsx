import { Route, Routes } from 'react-router';
import { Layout } from './components/Layout.jsx';
import { GuestOnly, RequireAuth } from './components/RouteGuards.jsx';
import { ApplicationDetailPage } from './pages/ApplicationDetailPage.jsx';
import { ApplicationsPage } from './pages/ApplicationsPage.jsx';
import { DashboardPage } from './pages/DashboardPage.jsx';
import { EditApplicationPage } from './pages/EditApplicationPage.jsx';
import { LoginPage } from './pages/LoginPage.jsx';
import { NewApplicationPage } from './pages/NewApplicationPage.jsx';
import { NotFoundPage } from './pages/NotFoundPage.jsx';
import { RegisterPage } from './pages/RegisterPage.jsx';

export function App() {
  return (
    <Routes>
      <Route
        path="/login"
        element={
          <GuestOnly>
            <LoginPage />
          </GuestOnly>
        }
      />
      <Route
        path="/register"
        element={
          <GuestOnly>
            <RegisterPage />
          </GuestOnly>
        }
      />

      {/* Everything inside needs a logged-in user and shares the top bar. */}
      <Route
        element={
          <RequireAuth>
            <Layout />
          </RequireAuth>
        }
      >
        <Route index element={<DashboardPage />} />
        <Route path="applications" element={<ApplicationsPage />} />
        <Route path="applications/new" element={<NewApplicationPage />} />
        <Route path="applications/:id" element={<ApplicationDetailPage />} />
        <Route path="applications/:id/edit" element={<EditApplicationPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
