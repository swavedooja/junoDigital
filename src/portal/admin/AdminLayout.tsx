import React, { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Avatar,
  Box,
  Divider,
  Drawer,
  IconButton,
  ListItemIcon,
  Menu,
  MenuItem,
  Stack,
  Tooltip,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import { styled, type Theme } from '@mui/material/styles';
import type { SvgIconComponent } from '@mui/icons-material';
import MenuRoundedIcon from '@mui/icons-material/MenuRounded';
import StorefrontRoundedIcon from '@mui/icons-material/StorefrontRounded';
import PhotoLibraryRoundedIcon from '@mui/icons-material/PhotoLibraryRounded';
import KeyboardDoubleArrowLeftRoundedIcon from '@mui/icons-material/KeyboardDoubleArrowLeftRounded';
import KeyboardDoubleArrowRightRoundedIcon from '@mui/icons-material/KeyboardDoubleArrowRightRounded';
import OpenInNewRoundedIcon from '@mui/icons-material/OpenInNewRounded';
import LogoutRoundedIcon from '@mui/icons-material/LogoutRounded';
import Logo from '../../junoLogo.jpg';
import { getSession, signOut } from '../auth';
import { BrandMark, ThemeToggle, usePageMeta } from '../PortalChrome';

// ─── Admin Console shell: collapsible side menu + top bar ────────────

export interface AdminNavItem {
  to: string;
  label: string;
  icon: SvgIconComponent;
}

export const ADMIN_NAV: AdminNavItem[] = [
  { to: '/admin/merchants', label: 'Merchants', icon: StorefrontRoundedIcon },
  { to: '/admin/logos', label: 'Client logos', icon: PhotoLibraryRoundedIcon },
];

const EXPANDED_WIDTH = 264;
const COLLAPSED_WIDTH = 80;
const COLLAPSE_KEY = 'juno-admin-sidebar-collapsed';

const readCollapsed = () => {
  try {
    return localStorage.getItem(COLLAPSE_KEY) === 'true';
  } catch {
    return false;
  }
};

const NavItemLink = styled(NavLink)(({ theme }) => ({
  position: 'relative',
  display: 'flex',
  alignItems: 'center',
  gap: theme.spacing(1.75),
  height: 48,
  padding: theme.spacing(0, 1.75),
  borderRadius: 12,
  color: theme.palette.text.secondary,
  textDecoration: 'none',
  fontWeight: 500,
  fontSize: '0.95rem',
  whiteSpace: 'nowrap',
  transition: 'background-color 0.2s ease, color 0.2s ease',
  '& svg': { flexShrink: 0, fontSize: 22 },
  '&:hover': {
    color: theme.palette.text.primary,
    background: theme.palette.mode === 'dark' ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.04)',
  },
  '&.active': {
    color: theme.palette.primary.main,
    fontWeight: 600,
    background: theme.palette.mode === 'dark' ? 'rgba(255, 184, 0, 0.1)' : 'rgba(217, 119, 6, 0.09)',
    '&::before': {
      content: '""',
      position: 'absolute',
      left: -12,
      top: 10,
      bottom: 10,
      width: 4,
      borderRadius: '0 4px 4px 0',
      background: theme.palette.primary.main,
    },
  },
}));

const sidebarItemStyles = ({ theme }: { theme: Theme }) => ({
  display: 'flex',
  alignItems: 'center',
  gap: theme.spacing(1.75),
  width: '100%',
  height: 44,
  padding: theme.spacing(0, 1.75),
  border: 0,
  borderRadius: 12,
  background: 'transparent',
  color: theme.palette.text.secondary,
  font: 'inherit',
  fontSize: '0.9rem',
  cursor: 'pointer',
  whiteSpace: 'nowrap',
  textDecoration: 'none',
  '& svg': { flexShrink: 0, fontSize: 20 },
  '&:hover': {
    color: theme.palette.text.primary,
    background: theme.palette.mode === 'dark' ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.04)',
  },
});

const SidebarButton = styled('button')(sidebarItemStyles);
const SidebarAnchor = styled('a')(sidebarItemStyles);

const AdminLayout: React.FC = () => {
  const theme = useTheme();
  const isDesktop = useMediaQuery(theme.breakpoints.up('md'));
  const location = useLocation();
  const navigate = useNavigate();
  const session = getSession('admin');

  const [collapsed, setCollapsed] = useState(readCollapsed);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [userMenu, setUserMenu] = useState<HTMLElement | null>(null);

  const current = ADMIN_NAV.find((item) => location.pathname.startsWith(item.to));
  usePageMeta(`${current?.label ?? 'Admin'} · Admin Console · Juno Digital`);

  // Close the phone drawer after navigating.
  useEffect(() => setMobileOpen(false), [location.pathname]);

  const toggleCollapsed = () => {
    setCollapsed((c) => {
      try {
        localStorage.setItem(COLLAPSE_KEY, String(!c));
      } catch {
        // ignore
      }
      return !c;
    });
  };

  const handleSignOut = () => {
    signOut('admin');
    navigate('/admin', { replace: true });
  };

  // On phones the drawer is always shown expanded.
  const isCollapsed = isDesktop && collapsed;
  const width = isCollapsed ? COLLAPSED_WIDTH : EXPANDED_WIDTH;

  /** Wraps an element in a right-side tooltip, only while the menu is collapsed. */
  const withTip = (label: string, node: React.ReactElement) =>
    isCollapsed ? (
      <Tooltip title={label} placement="right" arrow>
        {node}
      </Tooltip>
    ) : (
      node
    );

  const sidebar = (
    <Stack sx={{ height: '100%', px: 1.5, py: 2.5, overflowX: 'hidden' }}>
      {/* Brand */}
      <Stack direction="row" alignItems="center" sx={{ px: isCollapsed ? 0.5 : 1, mb: 1, minHeight: 48 }}>
        {isCollapsed ? (
          <Box component="img" src={Logo} alt="Juno" sx={{ width: 44, height: 44, borderRadius: '12px', mx: 'auto' }} />
        ) : (
          <Box>
            <BrandMark size={44} />
          </Box>
        )}
      </Stack>
      {!isCollapsed && (
        <Typography sx={{ px: 1, mt: 0.5, fontSize: '0.72rem', fontWeight: 700, letterSpacing: '0.08em', color: 'primary.main' }}>
          ADMIN CONSOLE
        </Typography>
      )}

      <Divider sx={{ my: 2.5 }} />

      {!isCollapsed && (
        <Typography sx={{ px: 1.75, mb: 1, fontSize: '0.72rem', fontWeight: 600, letterSpacing: '0.08em', color: 'text.secondary' }}>
          MANAGE
        </Typography>
      )}
      <Stack component="nav" aria-label="Admin sections" spacing={0.5}>
        {ADMIN_NAV.map(({ to, label, icon: Icon }) => (
          <React.Fragment key={to}>
            {withTip(
              label,
              <NavItemLink
                to={to}
                aria-label={isCollapsed ? label : undefined}
                sx={isCollapsed ? { justifyContent: 'center', px: 0 } : undefined}
              >
                <Icon />
                {!isCollapsed && <span>{label}</span>}
              </NavItemLink>,
            )}
          </React.Fragment>
        ))}
      </Stack>

      <Box sx={{ flex: 1 }} />

      <Stack spacing={0.5}>
        {withTip(
          'View website',
          <SidebarAnchor
            href="/"
            target="_blank"
            rel="noopener"
            aria-label={isCollapsed ? 'View website (opens in a new tab)' : undefined}
            sx={isCollapsed ? { justifyContent: 'center', px: 0 } : undefined}
          >
            <OpenInNewRoundedIcon />
            {!isCollapsed && <span>View website</span>}
          </SidebarAnchor>,
        )}
        {isDesktop &&
          withTip(
            'Expand menu',
            <SidebarButton
              type="button"
              onClick={toggleCollapsed}
              aria-label={isCollapsed ? 'Expand menu' : 'Collapse menu'}
              aria-expanded={!isCollapsed}
              sx={isCollapsed ? { justifyContent: 'center', px: 0 } : undefined}
            >
              {isCollapsed ? <KeyboardDoubleArrowRightRoundedIcon /> : <KeyboardDoubleArrowLeftRoundedIcon />}
              {!isCollapsed && <span>Collapse menu</span>}
            </SidebarButton>,
          )}
      </Stack>
    </Stack>
  );

  const paperSx = {
    width,
    boxSizing: 'border-box' as const,
    borderRight: `1px solid ${theme.custom.border.default}`,
    background: theme.palette.mode === 'dark' ? '#05070B' : '#FFFFFF',
    transition: 'width 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
    overflowX: 'hidden' as const,
  };

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh', bgcolor: 'background.default' }}>
      {/* Side menu */}
      <Box
        component="aside"
        sx={{ width: { md: width }, flexShrink: 0, transition: 'width 0.25s cubic-bezier(0.4, 0, 0.2, 1)' }}
      >
        {isDesktop ? (
          <Drawer variant="permanent" open slotProps={{ paper: { sx: paperSx } }}>
            {sidebar}
          </Drawer>
        ) : (
          <Drawer
            variant="temporary"
            open={mobileOpen}
            onClose={() => setMobileOpen(false)}
            ModalProps={{ keepMounted: true }}
            slotProps={{ paper: { sx: { ...paperSx, width: EXPANDED_WIDTH } } }}
          >
            {sidebar}
          </Drawer>
        )}
      </Box>

      {/* Main column */}
      <Box sx={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
        <Box
          component="header"
          sx={{
            position: 'sticky',
            top: 0,
            zIndex: theme.zIndex.appBar,
            background: theme.palette.mode === 'dark' ? 'rgba(0, 0, 0, 0.8)' : 'rgba(250, 250, 250, 0.85)',
            backdropFilter: 'blur(20px)',
            borderBottom: `1px solid ${theme.custom.border.default}`,
          }}
        >
          <Stack direction="row" alignItems="center" spacing={1.5} sx={{ height: 68, px: { xs: 2, sm: 3, lg: 4 } }}>
            {!isDesktop && (
              <IconButton onClick={() => setMobileOpen(true)} aria-label="Open menu" edge="start">
                <MenuRoundedIcon />
              </IconButton>
            )}
            <Typography sx={{ fontWeight: 600, fontSize: '1.05rem', color: 'text.primary' }} noWrap>
              {current?.label ?? 'Admin Console'}
            </Typography>
            <Box sx={{ flex: 1 }} />
            <ThemeToggle />
            <Tooltip title="Account">
              <IconButton
                onClick={(e) => setUserMenu(e.currentTarget)}
                aria-label="Account menu"
                aria-haspopup="menu"
                aria-expanded={Boolean(userMenu)}
                sx={{ p: 0.5 }}
              >
                <Avatar
                  sx={{
                    width: 36,
                    height: 36,
                    fontSize: '0.95rem',
                    fontWeight: 700,
                    bgcolor: 'primary.main',
                    color: 'primary.contrastText',
                  }}
                >
                  {(session?.displayName ?? 'A').charAt(0).toUpperCase()}
                </Avatar>
              </IconButton>
            </Tooltip>
            <Menu
              anchorEl={userMenu}
              open={Boolean(userMenu)}
              onClose={() => setUserMenu(null)}
              anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
              transformOrigin={{ vertical: 'top', horizontal: 'right' }}
              slotProps={{ paper: { sx: { mt: 1, minWidth: 220, borderRadius: '14px' } } }}
            >
              <Box sx={{ px: 2, py: 1.25 }}>
                <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                  Signed in as
                </Typography>
                <Typography sx={{ fontWeight: 600 }}>{session?.username}</Typography>
              </Box>
              <Divider />
              <MenuItem onClick={handleSignOut} sx={{ py: 1.25 }}>
                <ListItemIcon>
                  <LogoutRoundedIcon fontSize="small" />
                </ListItemIcon>
                Sign out
              </MenuItem>
            </Menu>
          </Stack>
        </Box>

        <Box component="main" sx={{ flex: 1, px: { xs: 2, sm: 3, lg: 4 }, py: { xs: 3, md: 4 } }}>
          <Box sx={{ maxWidth: 1280, mx: 'auto' }}>
            <Outlet />
          </Box>
        </Box>
      </Box>
    </Box>
  );
};

export default AdminLayout;
