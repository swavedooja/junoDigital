import React, { useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Snackbar,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';

// ─── Building blocks shared by the admin screens ─────────────────────

export const PageHeader: React.FC<{ title: string; description: string; actions?: React.ReactNode }> = ({
  title,
  description,
  actions,
}) => (
  <Stack
    direction={{ xs: 'column', sm: 'row' }}
    alignItems={{ xs: 'stretch', sm: 'flex-end' }}
    justifyContent="space-between"
    spacing={2}
    sx={{ mb: 3.5 }}
  >
    <Box>
      <Typography
        component="h1"
        sx={{ fontFamily: '"Space Grotesk", "Poppins", sans-serif', fontWeight: 700, fontSize: { xs: '1.7rem', sm: '2rem' }, lineHeight: 1.2 }}
      >
        {title}
      </Typography>
      <Typography sx={{ mt: 0.75, color: 'text.secondary', maxWidth: 620 }}>{description}</Typography>
    </Box>
    {actions && (
      <Stack direction="row" spacing={1.5} sx={{ flexShrink: 0 }}>
        {actions}
      </Stack>
    )}
  </Stack>
);

/** Rounded bordered surface used for tables, lists and info boxes. */
export const Panel: React.FC<{ children: React.ReactNode; sx?: object }> = ({ children, sx }) => (
  <Box
    sx={[
      (theme) => ({
        borderRadius: '18px',
        border: `1px solid ${theme.custom.border.default}`,
        background: theme.palette.mode === 'dark' ? 'rgba(17, 24, 39, 0.55)' : '#FFFFFF',
        boxShadow: theme.palette.mode === 'dark' ? 'none' : theme.custom.shadow.card,
        overflow: 'hidden',
      }),
      ...(sx ? [sx] : []),
    ]}
  >
    {children}
  </Box>
);

export const EmptyState: React.FC<{ icon: React.ReactNode; title: string; text: string; action?: React.ReactNode }> = ({
  icon,
  title,
  text,
  action,
}) => (
  <Stack alignItems="center" spacing={1.5} sx={{ py: 8, px: 3, textAlign: 'center' }}>
    <Box
      sx={(theme) => ({
        width: 60,
        height: 60,
        borderRadius: '18px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: 'primary.main',
        background: theme.palette.mode === 'dark' ? 'rgba(255, 184, 0, 0.1)' : 'rgba(217, 119, 6, 0.08)',
        '& svg': { fontSize: 30 },
      })}
    >
      {icon}
    </Box>
    <Typography sx={{ fontWeight: 600, fontSize: '1.1rem' }}>{title}</Typography>
    <Typography sx={{ color: 'text.secondary', maxWidth: 380 }}>{text}</Typography>
    {action && <Box sx={{ pt: 1 }}>{action}</Box>}
  </Stack>
);

/** Confirmation for destructive actions. `onConfirm` may be async; errors are shown in the dialog. */
export const ConfirmDialog: React.FC<{
  open: boolean;
  title: string;
  body: React.ReactNode;
  confirmLabel: string;
  onConfirm: () => Promise<void> | void;
  onClose: () => void;
}> = ({ open, title, body, confirmLabel, onConfirm, onClose }) => {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const handleConfirm = async () => {
    setBusy(true);
    setError('');
    try {
      await onConfirm();
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong. Try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={busy ? undefined : onClose}
      maxWidth="xs"
      fullWidth
      slotProps={{ paper: { sx: { borderRadius: '20px' } }, transition: { onExited: () => setError('') } }}
    >
      <DialogTitle sx={{ fontWeight: 700, pb: 1 }}>{title}</DialogTitle>
      <DialogContent>
        <Typography component="div" sx={{ color: 'text.secondary' }}>
          {body}
        </Typography>
        {error && (
          <Typography role="alert" sx={{ mt: 2, color: 'error.main', fontSize: '0.9rem' }}>
            {error}
          </Typography>
        )}
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5, gap: 1 }}>
        <Button onClick={onClose} disabled={busy} sx={{ color: 'text.secondary', px: 2.5, py: 1 }}>
          Cancel
        </Button>
        <Button
          variant="contained"
          color="error"
          onClick={handleConfirm}
          disabled={busy}
          sx={{ px: 2.5, py: 1, boxShadow: 'none', '&:hover': { boxShadow: 'none', transform: 'none' } }}
        >
          {busy ? <CircularProgress size={20} sx={{ color: 'inherit' }} /> : confirmLabel}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

/**
 * Success toasts. Each message gets a fresh Snackbar (via key) so a new toast
 * doesn't inherit the previous one's auto-hide timer and vanish early.
 */
export const useToast = (): [(message: string) => void, React.ReactNode] => {
  const [toast, setToast] = useState<{ id: number; message: string } | null>(null);
  const close = () => setToast(null);
  const element = (
    <Snackbar
      key={toast?.id}
      open={Boolean(toast)}
      autoHideDuration={4000}
      onClose={(_, reason) => reason !== 'clickaway' && close()}
      anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
    >
      <Alert severity="success" variant="filled" onClose={close} sx={{ borderRadius: '12px' }}>
        {toast?.message}
      </Alert>
    </Snackbar>
  );
  return [(message) => setToast({ id: Date.now(), message }), element];
};

/** Full-screen dialogs on phones, centred on larger screens. */
export const useFullScreenDialog = () => {
  const theme = useTheme();
  return useMediaQuery(theme.breakpoints.down('sm'));
};

export const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
