import React, { Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { CssBaseline, Box, CircularProgress } from '@mui/material';
import createCache from '@emotion/cache';
import { CacheProvider } from '@emotion/react';
import { ColorModeProvider } from './ThemeContext';
import LandingPage from './LandingPage';
import { RequireAuth } from './portal/PortalChrome';

// Portal pages are split out so visitors to the marketing site never download them.
const LoginPage       = React.lazy(() => import('./portal/LoginPage'));
const PortalDashboard = React.lazy(() => import('./portal/PortalDashboard'));
const AdminLayout     = React.lazy(() => import('./portal/admin/AdminLayout'));
const MerchantsPage   = React.lazy(() => import('./portal/admin/MerchantsPage'));
const LogosPage       = React.lazy(() => import('./portal/admin/LogosPage'));

const emotionCache = createCache({
  key: "mui",
  prepend: true,
});

const PageFallback = () => (
  <Box sx={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
    <CircularProgress size={32} color="primary" />
  </Box>
);

function App() {
  return (
    <CacheProvider value={emotionCache}>
      <ColorModeProvider>
        <CssBaseline />
        <Suspense fallback={<PageFallback />}>
          <Routes>
            <Route path="/" element={<LandingPage />} />

            {/* key={portal} resets the form state when moving between the two portals */}
            <Route path="/merchant" element={<LoginPage key="merchant" portal="merchant" />} />
            <Route
              path="/merchant/dashboard"
              element={<RequireAuth portal="merchant"><PortalDashboard portal="merchant" /></RequireAuth>}
            />

            <Route path="/admin" element={<LoginPage key="admin" portal="admin" />} />
            {/* Admin Console: side-menu layout around each screen */}
            <Route element={<RequireAuth portal="admin"><AdminLayout /></RequireAuth>}>
              <Route path="/admin/merchants" element={<MerchantsPage />} />
              <Route path="/admin/logos" element={<LogosPage />} />
            </Route>
            <Route path="/admin/*" element={<Navigate to="/admin/merchants" replace />} />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </ColorModeProvider>
    </CacheProvider>
  );
}

export default App;
