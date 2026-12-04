import React, { useEffect } from 'react';
import { Navigate } from 'react-router-dom';
import { Box, Button, IconButton, Stack, Tooltip, Typography } from '@mui/material';
import { styled } from '@mui/material/styles';
import LightModeIcon from '@mui/icons-material/LightMode';
import DarkModeIcon from '@mui/icons-material/DarkMode';
import Logo from '../junoLogo.jpg';
import { useColorMode } from '../ThemeContext';
import { getSession, type Portal } from './auth';
import { PORTALS } from './portalConfig';

// Shared building blocks for the merchant and admin portal pages.

/** Sets the tab title and keeps portal pages out of search engines while mounted. */
export const usePageMeta = (title: string) => {
  useEffect(() => {
    const previousTitle = document.title;
    document.title = title;
    const robots = document.createElement('meta');
    robots.name = 'robots';
    robots.content = 'noindex, nofollow';
    document.head.appendChild(robots);
    return () => {
      document.title = previousTitle;
      robots.remove();
    };
  }, [title]);
};

/** Renders children only with a session for this portal; otherwise sends the visitor to its login page. */
export const RequireAuth: React.FC<{ portal: Portal; children: React.ReactNode }> = ({ portal, children }) =>
  getSession(portal) ? <>{children}</> : <Navigate to={PORTALS[portal].loginPath} replace />;

const ToggleButton = styled(IconButton)(({ theme }) => ({
  width: 42,
  height: 42,
  borderRadius: '12px',
  background: theme.palette.mode === 'dark' ? 'rgba(255, 255, 255, 0.06)' : 'rgba(0, 0, 0, 0.04)',
  border: `1px solid ${theme.custom.border.default}`,
  color: theme.palette.mode === 'dark' ? theme.palette.secondary.main : theme.palette.secondary.dark,
  transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
  '&:hover': {
    background: theme.palette.mode === 'dark' ? 'rgba(245, 158, 11, 0.12)' : 'rgba(217, 119, 6, 0.1)',
    transform: 'rotate(15deg) scale(1.05)',
    borderColor: theme.palette.secondary.main,
  },
}));

export const ThemeToggle: React.FC = () => {
  const { mode, toggleColorMode } = useColorMode();
  const label = mode === 'dark' ? 'Switch to light mode' : 'Switch to dark mode';
  return (
    <Tooltip title={label}>
      <ToggleButton onClick={toggleColorMode} aria-label={label}>
        {mode === 'dark' ? <LightModeIcon fontSize="small" /> : <DarkModeIcon fontSize="small" />}
      </ToggleButton>
    </Tooltip>
  );
};

/** Juno logo with the wordmark beside it. */
export const BrandMark: React.FC<{ size?: number }> = ({ size = 44 }) => (
  <Stack direction="row" alignItems="center" spacing={1.5}>
    <Box
      component="img"
      src={Logo}
      alt=""
      sx={{ width: size, height: size, borderRadius: '12px', display: 'block' }}
    />
    <Box>
      <Typography
        sx={{
          fontFamily: '"Space Grotesk", "Poppins", sans-serif',
          fontWeight: 700,
          fontSize: '1.15rem',
          letterSpacing: '0.12em',
          lineHeight: 1.1,
          color: 'text.primary',
        }}
      >
        JUNO
      </Typography>
      <Typography sx={{ fontSize: '0.72rem', color: 'text.secondary', letterSpacing: '0.04em', lineHeight: 1.3 }}>
        Digital Services
      </Typography>
    </Box>
  </Stack>
);

/** Small gold pill naming the portal ("Merchant Portal" / "Admin Console"). */
export const PortalBadge: React.FC<{ portal: Portal }> = ({ portal }) => {
  const { label, icon: Icon } = PORTALS[portal];
  return (
    <Box
      sx={(theme) => ({
        display: 'inline-flex',
        alignItems: 'center',
        gap: 0.75,
        px: 1.5,
        py: 0.5,
        borderRadius: '50px',
        border: `1px solid ${theme.palette.primary.main}55`,
        background: theme.palette.mode === 'dark' ? 'rgba(255, 184, 0, 0.1)' : 'rgba(217, 119, 6, 0.08)',
        color: 'primary.main',
        fontSize: '0.75rem',
        fontWeight: 700,
        letterSpacing: '0.08em',
        textTransform: 'uppercase',
        whiteSpace: 'nowrap',
      })}
    >
      <Icon sx={{ fontSize: 16 }} />
      {label}
    </Box>
  );
};

/** Pill-shaped gold call-to-action button, matching the main site's CTAs. */
export const GoldButton = styled(Button)(({ theme }) => ({
  background: `linear-gradient(135deg, ${theme.palette.primary.main}, ${theme.palette.primary.light})`,
  color: theme.palette.primary.contrastText,
  fontWeight: 700,
  boxShadow: `0 10px 25px ${theme.palette.primary.main}40`,
  '&:hover': {
    background: `linear-gradient(135deg, ${theme.palette.primary.light}, ${theme.palette.primary.main})`,
    boxShadow: `0 14px 32px ${theme.palette.primary.main}55`,
  },
  '&.Mui-disabled': {
    background: `linear-gradient(135deg, ${theme.palette.primary.main}, ${theme.palette.primary.light})`,
    color: theme.palette.primary.contrastText,
    opacity: 0.75,
  },
}));
