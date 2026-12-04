import React from 'react';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import { Box, Button, Container, Stack, Typography } from '@mui/material';
import LogoutRoundedIcon from '@mui/icons-material/LogoutRounded';
import { getSession, signOut, type Portal } from './auth';
import { PORTALS } from './portalConfig';
import { BrandMark, PortalBadge, ThemeToggle, usePageMeta } from './PortalChrome';

// Placeholder shown after sign-in until the real dashboards are designed.
// Render it inside <RequireAuth>, which guarantees a session exists.

const PortalDashboard: React.FC<{ portal: Portal }> = ({ portal }) => {
  const config = PORTALS[portal];
  const navigate = useNavigate();
  const session = getSession(portal);
  usePageMeta(`${config.label} · Juno Digital`);

  const handleSignOut = () => {
    signOut(portal);
    navigate(config.loginPath, { replace: true });
  };

  const { icon: Icon } = config;

  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', bgcolor: 'background.default' }}>
      <Box
        component="header"
        sx={(theme) => ({
          position: 'sticky',
          top: 0,
          zIndex: theme.zIndex.appBar,
          background: theme.palette.mode === 'dark' ? 'rgba(0, 0, 0, 0.85)' : 'rgba(255, 255, 255, 0.9)',
          backdropFilter: 'blur(20px)',
          borderBottom: `1px solid ${theme.custom.border.default}`,
        })}
      >
        <Container maxWidth="xl">
          <Stack direction="row" alignItems="center" spacing={2} sx={{ minHeight: 72 }}>
            <Box component={RouterLink} to="/" aria-label="Juno Digital home" sx={{ textDecoration: 'none' }}>
              <BrandMark size={40} />
            </Box>
            <Box sx={{ display: { xs: 'none', sm: 'block' } }}>
              <PortalBadge portal={portal} />
            </Box>
            <Box sx={{ flex: 1 }} />
            <Typography variant="body2" sx={{ color: 'text.secondary', display: { xs: 'none', md: 'block' } }}>
              Signed in as <b>{session?.username}</b>
            </Typography>
            <ThemeToggle />
            <Button
              variant="outlined"
              color="primary"
              onClick={handleSignOut}
              startIcon={<LogoutRoundedIcon />}
              sx={{ py: 0.9, px: 2.5, fontSize: '0.9rem', borderWidth: '1.5px' }}
            >
              Sign out
            </Button>
          </Stack>
        </Container>
      </Box>

      <Box
        component="main"
        sx={{
          flex: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          px: 3,
          py: 8,
          background:
            'radial-gradient(circle at 50% 30%, rgba(255, 184, 0, 0.12) 0%, transparent 55%)',
        }}
      >
        <Stack alignItems="center" spacing={2.5} sx={{ maxWidth: 520, textAlign: 'center' }}>
          <Box
            sx={(theme) => ({
              width: 72,
              height: 72,
              borderRadius: '20px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'primary.main',
              background: theme.palette.mode === 'dark' ? 'rgba(255, 184, 0, 0.1)' : 'rgba(217, 119, 6, 0.1)',
              border: `1px solid ${theme.palette.primary.main}40`,
            })}
          >
            <Icon sx={{ fontSize: 36 }} />
          </Box>
          <Typography
            component="h1"
            sx={{ fontFamily: '"Space Grotesk", "Poppins", sans-serif', fontWeight: 700, fontSize: { xs: '1.8rem', sm: '2.2rem' } }}
          >
            Welcome, {session?.displayName}
          </Typography>
          <Typography sx={{ color: 'text.secondary' }}>
            You’re signed in to the {config.label}. Your dashboard is being designed and will appear here soon.
          </Typography>
        </Stack>
      </Box>
    </Box>
  );
};

export default PortalDashboard;
