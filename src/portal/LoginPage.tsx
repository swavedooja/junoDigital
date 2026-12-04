import React, { useEffect, useRef, useState } from 'react';
import { Link as RouterLink, Navigate, useNavigate } from 'react-router-dom';
import {
  Alert,
  Box,
  Checkbox,
  CircularProgress,
  Collapse,
  FormControlLabel,
  IconButton,
  InputAdornment,
  Link,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { styled } from '@mui/material/styles';
import PersonOutlineRoundedIcon from '@mui/icons-material/PersonOutlineRounded';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import VisibilityOffOutlinedIcon from '@mui/icons-material/VisibilityOffOutlined';
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded';
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import KeyboardCapslockRoundedIcon from '@mui/icons-material/KeyboardCapslockRounded';
import { getDemoCredentials, getSession, signIn, type Portal } from './auth';
import { PORTALS, SUPPORT_EMAIL, SUPPORT_PHONE } from './portalConfig';
import { BrandMark, GoldButton, PortalBadge, ThemeToggle, usePageMeta } from './PortalChrome';

// ─── Styled Components ───────────────────────────────────────────────

const Page = styled(Box)(({ theme }) => ({
  minHeight: '100vh',
  display: 'grid',
  gridTemplateColumns: '1fr',
  background: theme.palette.background.default,
  [theme.breakpoints.up('md')]: {
    gridTemplateColumns: 'minmax(0, 1.05fr) minmax(0, 1fr)',
  },
}));

/** Left half on desktop: brand story for the portal. Hidden on phones and small tablets. */
const BrandPanel = styled(Box)(({ theme }) => ({
  position: 'relative',
  overflow: 'hidden',
  display: 'none',
  flexDirection: 'column',
  justifyContent: 'space-between',
  gap: theme.spacing(6),
  padding: theme.spacing(6, 7),
  borderRight: `1px solid ${theme.custom.border.default}`,
  background: `
    radial-gradient(circle at 12% 88%, rgba(255, 184, 0, 0.22) 0%, transparent 52%),
    radial-gradient(circle at 92% 8%, rgba(245, 158, 11, 0.18) 0%, transparent 48%),
    ${theme.palette.mode === 'dark'
      ? 'linear-gradient(135deg, #000000 0%, #111827 100%)'
      : 'linear-gradient(135deg, #FFF8E7 0%, #F3F4F6 100%)'}
  `,
  [theme.breakpoints.up('md')]: {
    display: 'flex',
  },
  [theme.breakpoints.up('lg')]: {
    padding: theme.spacing(7, 9),
  },
}));

/** Decorative gold rings behind the brand panel content. */
const Ring = styled(Box)(({ theme }) => ({
  position: 'absolute',
  borderRadius: '50%',
  border: `1px solid ${theme.palette.primary.main}${theme.palette.mode === 'dark' ? '26' : '33'}`,
  pointerEvents: 'none',
}));

const HighlightIcon = styled(Box)(({ theme }) => ({
  flexShrink: 0,
  width: 44,
  height: 44,
  borderRadius: '12px',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  color: theme.palette.primary.main,
  background: theme.palette.mode === 'dark' ? 'rgba(255, 184, 0, 0.1)' : 'rgba(217, 119, 6, 0.1)',
  border: `1px solid ${theme.palette.primary.main}33`,
}));

const GradientText = styled('span')(({ theme }) => ({
  background: `linear-gradient(135deg, ${theme.palette.primary.main}, ${theme.palette.primary.light})`,
  WebkitBackgroundClip: 'text',
  WebkitTextFillColor: 'transparent',
  backgroundClip: 'text',
}));

const FormPanel = styled('main')(({ theme }) => ({
  display: 'flex',
  flexDirection: 'column',
  minHeight: '100vh',
  padding: theme.spacing(2.5, 2.5, 3),
  [theme.breakpoints.up('sm')]: {
    padding: theme.spacing(3, 5, 4),
  },
}));

// ─── Component ───────────────────────────────────────────────────────

interface LoginPageProps {
  portal: Portal;
}

const LoginPage: React.FC<LoginPageProps> = ({ portal }) => {
  const config = PORTALS[portal];
  const navigate = useNavigate();
  usePageMeta(`${config.label} · Sign in · Juno Digital`);

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(false);
  const [capsLockOn, setCapsLockOn] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<{ username?: string; password?: string }>({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const usernameRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const [failedAttempts, setFailedAttempts] = useState(0);

  // After a failed attempt, put the cursor back in the (now re-enabled, cleared) password field.
  useEffect(() => {
    if (failedAttempts > 0) passwordRef.current?.focus();
  }, [failedAttempts]);

  // Already signed in to this portal: skip the form.
  if (getSession(portal)) {
    return <Navigate to={config.dashboardPath} replace />;
  }

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;

    const errors: typeof fieldErrors = {};
    if (!username.trim()) errors.username = 'Enter your username';
    if (!password) errors.password = 'Enter your password';
    setFieldErrors(errors);
    setFormError('');
    if (errors.username) return usernameRef.current?.focus();
    if (errors.password) return passwordRef.current?.focus();

    setSubmitting(true);
    const result = await signIn(portal, username, password, remember);
    if (result.ok) {
      navigate(config.dashboardPath, { replace: true });
      return;
    }
    setSubmitting(false);
    setPassword('');
    setFormError(
      result.reason === 'suspended'
        ? `This account is paused. Contact Juno on ${SUPPORT_PHONE} to restore access.`
        : 'That username and password don’t match. Check them and try again.',
    );
    setFailedAttempts((n) => n + 1);
  };

  const trackCapsLock = (event: React.KeyboardEvent) => {
    setCapsLockOn(event.getModifierState('CapsLock'));
  };

  const demo = getDemoCredentials(portal);
  const year = new Date().getFullYear();

  return (
    <Page>
      {/* ── Brand panel (desktop) ───────────────────────────────── */}
      <BrandPanel>
        <Ring sx={{ width: 520, height: 520, right: -220, bottom: -200 }} />
        <Ring sx={{ width: 340, height: 340, right: -130, bottom: -110 }} />

        <Box component={RouterLink} to="/" aria-label="Juno Digital home" sx={{ textDecoration: 'none', alignSelf: 'flex-start' }}>
          <BrandMark />
        </Box>

        <Box sx={{ position: 'relative', maxWidth: 600 }}>
          <PortalBadge portal={portal} />
          <Typography
            component="p"
            sx={{
              mt: 3,
              fontFamily: '"Space Grotesk", "Poppins", sans-serif',
              fontWeight: 700,
              fontSize: 'clamp(1.9rem, 2.7vw, 2.6rem)',
              lineHeight: 1.15,
              color: 'text.primary',
            }}
          >
            {config.headline[0]}
            <br />
            <GradientText>{config.headline[1]}</GradientText>
          </Typography>
          <Typography sx={{ mt: 2, color: 'text.secondary', fontSize: '1.02rem', maxWidth: 460 }}>
            {config.description}
          </Typography>

          <Stack component="ul" spacing={2.5} sx={{ mt: 5, p: 0, listStyle: 'none' }}>
            {config.highlights.map(({ icon: Icon, title, text }) => (
              <Stack component="li" key={title} direction="row" spacing={2} alignItems="flex-start">
                <HighlightIcon>
                  <Icon fontSize="small" />
                </HighlightIcon>
                <Box>
                  <Typography sx={{ fontWeight: 600, color: 'text.primary', lineHeight: 1.4 }}>{title}</Typography>
                  <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                    {text}
                  </Typography>
                </Box>
              </Stack>
            ))}
          </Stack>
        </Box>

        <Typography variant="body2" sx={{ position: 'relative', color: 'text.secondary' }}>
          Need a hand?{' '}
          <Link href={`tel:${SUPPORT_PHONE}`} underline="hover" sx={{ fontWeight: 600 }}>
            Call {SUPPORT_PHONE}
          </Link>
        </Typography>
      </BrandPanel>

      {/* ── Form panel ─────────────────────────────────────────── */}
      <FormPanel>
        <Stack direction="row" alignItems="center" justifyContent="space-between">
          <Link
            component={RouterLink}
            to="/"
            underline="none"
            sx={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 0.75,
              color: 'text.secondary',
              fontSize: '0.9rem',
              fontWeight: 500,
              py: 1,
              transition: 'color 0.2s ease',
              '&:hover': { color: 'primary.main' },
            }}
          >
            <ArrowBackRoundedIcon sx={{ fontSize: 18 }} />
            Back to website
          </Link>
          <ThemeToggle />
        </Stack>

        <Box sx={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', py: { xs: 4, md: 6 } }}>
          <Box sx={{ width: '100%', maxWidth: 420 }}>
            {/* Brand and badge on small screens, where the brand panel is hidden */}
            <Stack spacing={2.5} alignItems="flex-start" sx={{ display: { xs: 'flex', md: 'none' }, mb: 4 }}>
              <BrandMark size={40} />
              <PortalBadge portal={portal} />
            </Stack>

            <Typography
              component="h1"
              sx={{
                fontFamily: '"Space Grotesk", "Poppins", sans-serif',
                fontWeight: 700,
                fontSize: { xs: '1.85rem', sm: '2.1rem' },
                lineHeight: 1.2,
                color: 'text.primary',
              }}
            >
              Sign in
            </Typography>
            <Typography sx={{ mt: 1, color: 'text.secondary' }}>
              Welcome back. Sign in to the Juno {config.label}.
            </Typography>

            <Collapse in={Boolean(formError)} unmountOnExit>
              {/* Padding (not margin) so Collapse measures the full height and the border isn't clipped */}
              <Box sx={{ pt: 3, pb: '2px' }}>
                <Alert severity="error" variant="outlined" sx={{ borderRadius: '12px' }}>
                  {formError}
                </Alert>
              </Box>
            </Collapse>

            <Box component="form" noValidate onSubmit={handleSubmit} sx={{ mt: 3.5 }}>
              <Stack spacing={2.5}>
                <TextField
                  id={`${portal}-username`}
                  label="Username"
                  name="username"
                  value={username}
                  onChange={(e) => {
                    setUsername(e.target.value);
                    if (fieldErrors.username) setFieldErrors((f) => ({ ...f, username: undefined }));
                  }}
                  inputRef={usernameRef}
                  error={Boolean(fieldErrors.username)}
                  helperText={fieldErrors.username}
                  autoComplete="username"
                  autoCapitalize="none"
                  spellCheck={false}
                  autoFocus
                  fullWidth
                  disabled={submitting}
                  slotProps={{
                    input: {
                      startAdornment: (
                        <InputAdornment position="start">
                          <PersonOutlineRoundedIcon sx={{ color: 'text.secondary' }} />
                        </InputAdornment>
                      ),
                    },
                  }}
                />

                <TextField
                  id={`${portal}-password`}
                  label="Password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (fieldErrors.password) setFieldErrors((f) => ({ ...f, password: undefined }));
                  }}
                  onKeyDown={trackCapsLock}
                  onKeyUp={trackCapsLock}
                  onBlur={() => setCapsLockOn(false)}
                  inputRef={passwordRef}
                  error={Boolean(fieldErrors.password)}
                  helperText={
                    fieldErrors.password ??
                    (capsLockOn ? (
                      <Box component="span" sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5, color: 'warning.main' }}>
                        <KeyboardCapslockRoundedIcon sx={{ fontSize: 16 }} />
                        Caps Lock is on
                      </Box>
                    ) : undefined)
                  }
                  autoComplete="current-password"
                  fullWidth
                  disabled={submitting}
                  slotProps={{
                    input: {
                      startAdornment: (
                        <InputAdornment position="start">
                          <LockOutlinedIcon sx={{ color: 'text.secondary' }} />
                        </InputAdornment>
                      ),
                      endAdornment: (
                        <InputAdornment position="end">
                          <IconButton
                            onClick={() => setShowPassword((s) => !s)}
                            onMouseDown={(e) => e.preventDefault()}
                            aria-label={showPassword ? 'Hide password' : 'Show password'}
                            edge="end"
                            disabled={submitting}
                          >
                            {showPassword ? <VisibilityOffOutlinedIcon /> : <VisibilityOutlinedIcon />}
                          </IconButton>
                        </InputAdornment>
                      ),
                    },
                  }}
                />
              </Stack>

              <Stack
                direction="row"
                alignItems="center"
                justifyContent="space-between"
                flexWrap="wrap"
                sx={{ mt: 1.5, rowGap: 0.5 }}
              >
                <FormControlLabel
                  control={
                    <Checkbox
                      checked={remember}
                      onChange={(e) => setRemember(e.target.checked)}
                      disabled={submitting}
                      size="small"
                    />
                  }
                  label={<Typography variant="body2">Keep me signed in</Typography>}
                />
                <Link
                  component="button"
                  type="button"
                  variant="body2"
                  underline="hover"
                  onClick={() => setShowHelp((s) => !s)}
                  aria-expanded={showHelp}
                  aria-controls={`${portal}-signin-help`}
                  sx={{ fontWeight: 600 }}
                >
                  Forgot password?
                </Link>
              </Stack>

              <Collapse in={showHelp}>
                <Box
                  id={`${portal}-signin-help`}
                  sx={(theme) => ({
                    mt: 1.5,
                    p: 2,
                    borderRadius: '12px',
                    border: `1px solid ${theme.custom.border.default}`,
                    background: theme.custom.surface.glassLight,
                  })}
                >
                  <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                    {portal === 'merchant'
                      ? 'Your Juno account manager can reset it for you. '
                      : 'Ask the Juno team to reset your admin access. '}
                    Call{' '}
                    <Link href={`tel:${SUPPORT_PHONE}`} underline="hover" sx={{ fontWeight: 600 }}>
                      {SUPPORT_PHONE}
                    </Link>{' '}
                    or email{' '}
                    <Link href={`mailto:${SUPPORT_EMAIL}`} underline="hover" sx={{ fontWeight: 600, wordBreak: 'break-all' }}>
                      {SUPPORT_EMAIL}
                    </Link>
                    .
                  </Typography>
                </Box>
              </Collapse>

              <GoldButton
                type="submit"
                fullWidth
                disabled={submitting}
                endIcon={submitting ? undefined : <ArrowForwardRoundedIcon />}
                sx={{ mt: 3, py: 1.6 }}
              >
                {submitting ? (
                  <Stack direction="row" alignItems="center" spacing={1.25}>
                    <CircularProgress size={18} thickness={5} sx={{ color: 'inherit' }} />
                    <span>Signing in…</span>
                  </Stack>
                ) : (
                  'Sign in'
                )}
              </GoldButton>
            </Box>

            {import.meta.env.DEV && (
              <Typography
                variant="caption"
                component="p"
                sx={{ mt: 3, color: 'text.secondary', textAlign: 'center' }}
              >
                Dev only, demo login: <b>{demo.username}</b> / <b>{demo.password}</b>
              </Typography>
            )}
          </Box>
        </Box>

        <Typography variant="caption" component="p" sx={{ color: 'text.secondary', textAlign: 'center' }}>
          © {year} Juno Digital Services Pvt Ltd
        </Typography>
      </FormPanel>
    </Page>
  );
};

export default LoginPage;
