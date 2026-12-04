import React, { useState } from 'react';
import {
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  Grid,
  IconButton,
  InputAdornment,
  Stack,
  Switch,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import VisibilityOffOutlinedIcon from '@mui/icons-material/VisibilityOffOutlined';
import AutorenewRoundedIcon from '@mui/icons-material/AutorenewRounded';
import {
  createMerchant,
  generatePassword,
  PASSWORD_MIN,
  updateMerchant,
  USERNAME_RULE,
  validateMerchant,
  type Merchant,
  type MerchantErrors,
  type MerchantInput,
} from '../../data/merchants';
import { isQuotaError } from '../../data/localStore';
import { GoldButton } from '../PortalChrome';
import { useFullScreenDialog } from './AdminUI';

const EMPTY: MerchantInput = {
  businessName: '',
  city: '',
  contactName: '',
  phone: '',
  email: '',
  username: '',
  password: '',
  status: 'active',
};

export interface SavedMerchant {
  merchant: Merchant;
  /** The password that was set, when one was set or changed; for the hand-over dialog. */
  newPassword?: string;
  created: boolean;
}

interface MerchantDialogProps {
  open: boolean;
  /** Merchant to edit, or undefined to add a new one. */
  merchant?: Merchant;
  onClose: () => void;
  onSaved: (result: SavedMerchant) => void;
}

const SectionLabel: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <Typography sx={{ fontSize: '0.75rem', fontWeight: 700, letterSpacing: '0.08em', color: 'primary.main', mb: 1.5 }}>
    {children}
  </Typography>
);

/** Add / edit form. Mount it with a `key` per merchant so the fields reset between uses. */
const MerchantDialog: React.FC<MerchantDialogProps> = ({ open, merchant, onClose, onSaved }) => {
  const isEdit = Boolean(merchant);
  const fullScreen = useFullScreenDialog();
  const [values, setValues] = useState<MerchantInput>(() =>
    merchant ? { ...merchant, password: '' } : { ...EMPTY },
  );
  const [errors, setErrors] = useState<MerchantErrors>({});
  const [showPassword, setShowPassword] = useState(!isEdit);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');

  const set = <K extends keyof MerchantInput>(field: K, value: MerchantInput[K]) => {
    setValues((v) => ({ ...v, [field]: value }));
    if (errors[field]) setErrors((e) => ({ ...e, [field]: undefined }));
  };

  /** Re-check one field when the user leaves it, so mistakes surface early. */
  const validateField = (field: keyof MerchantInput) => {
    const fieldError = validateMerchant(values, merchant?.id)[field];
    // Don't nag about empty required fields until submit.
    if (fieldError && String(values[field]).trim()) setErrors((e) => ({ ...e, [field]: fieldError }));
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const found = validateMerchant(values, merchant?.id);
    setErrors(found);
    const firstInvalid = (Object.keys(found) as (keyof MerchantInput)[])[0];
    if (firstInvalid) {
      document.getElementById(`merchant-${firstInvalid}`)?.focus();
      return;
    }
    setSaving(true);
    setSaveError('');
    try {
      const saved = merchant ? await updateMerchant(merchant.id, values) : await createMerchant(values);
      onSaved({ merchant: saved, newPassword: values.password || undefined, created: !merchant });
    } catch (e) {
      setSaveError(
        isQuotaError(e)
          ? 'The browser’s storage is full, so this couldn’t be saved.'
          : e instanceof Error
            ? e.message
            : 'Couldn’t save. Try again.',
      );
      setSaving(false);
    }
  };

  const field = (name: keyof Omit<MerchantInput, 'status'>, label: string, extra: Partial<React.ComponentProps<typeof TextField>> = {}) => (
    <TextField
      {...extra}
      id={`merchant-${name}`}
      label={label}
      value={values[name]}
      onChange={(e) => set(name, e.target.value)}
      onBlur={() => validateField(name)}
      error={Boolean(errors[name])}
      helperText={errors[name] ?? extra.helperText}
      fullWidth
      disabled={saving}
    />
  );

  return (
    <Dialog
      open={open}
      onClose={saving ? undefined : onClose}
      fullScreen={fullScreen}
      maxWidth="sm"
      fullWidth
      slotProps={{ paper: { sx: { borderRadius: fullScreen ? 0 : '22px' } } }}
    >
      <Box component="form" noValidate onSubmit={handleSubmit} sx={{ display: 'flex', flexDirection: 'column', minHeight: 0, flex: 1 }}>
        <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 1, pr: 1.5 }}>
          <Box sx={{ flex: 1 }}>
            <Typography component="span" sx={{ display: 'block', fontWeight: 700, fontSize: '1.25rem' }}>
              {isEdit ? 'Edit merchant' : 'Add merchant'}
            </Typography>
            <Typography component="span" variant="body2" sx={{ display: 'block', color: 'text.secondary' }}>
              {isEdit ? merchant?.businessName : 'Create a restaurant partner and their Merchant Portal login.'}
            </Typography>
          </Box>
          <IconButton onClick={onClose} disabled={saving} aria-label="Close">
            <CloseRoundedIcon />
          </IconButton>
        </DialogTitle>

        <DialogContent dividers sx={{ py: 3 }}>
          <SectionLabel>BUSINESS</SectionLabel>
          <Grid container spacing={2}>
            <Grid size={{ xs: 12, sm: 7 }}>{field('businessName', 'Business name', { autoFocus: !isEdit })}</Grid>
            <Grid size={{ xs: 12, sm: 5 }}>{field('city', 'City (optional)')}</Grid>
            <Grid size={12}>{field('contactName', 'Contact person (optional)')}</Grid>
            <Grid size={{ xs: 12, sm: 5 }}>{field('phone', 'Phone (optional)', { type: 'tel', autoComplete: 'off' })}</Grid>
            <Grid size={{ xs: 12, sm: 7 }}>{field('email', 'Email (optional)', { type: 'email', autoComplete: 'off' })}</Grid>
          </Grid>

          <Box sx={{ mt: 4 }}>
            <SectionLabel>MERCHANT PORTAL LOGIN</SectionLabel>
            <Stack spacing={2}>
              {field('username', 'Username', {
                helperText: USERNAME_RULE,
                autoComplete: 'off',
                slotProps: { htmlInput: { autoCapitalize: 'none', spellCheck: false } },
              })}
              {field('password', isEdit ? 'New password' : 'Password', {
                type: showPassword ? 'text' : 'password',
                autoComplete: 'new-password',
                helperText: isEdit
                  ? 'Leave blank to keep the current password.'
                  : `At least ${PASSWORD_MIN} characters, no spaces.`,
                slotProps: {
                  htmlInput: { spellCheck: false, style: { fontFamily: showPassword ? 'ui-monospace, Consolas, monospace' : undefined } },
                  input: {
                    endAdornment: (
                      <InputAdornment position="end">
                        <Tooltip title="Generate a strong password">
                          <IconButton
                            onClick={() => {
                              set('password', generatePassword());
                              setShowPassword(true);
                            }}
                            aria-label="Generate a strong password"
                            disabled={saving}
                          >
                            <AutorenewRoundedIcon />
                          </IconButton>
                        </Tooltip>
                        <IconButton
                          onClick={() => setShowPassword((s) => !s)}
                          aria-label={showPassword ? 'Hide password' : 'Show password'}
                          edge="end"
                          disabled={saving}
                        >
                          {showPassword ? <VisibilityOffOutlinedIcon /> : <VisibilityOutlinedIcon />}
                        </IconButton>
                      </InputAdornment>
                    ),
                  },
                },
              })}
            </Stack>

            <Box
              sx={(theme) => ({
                mt: 2.5,
                p: 2,
                borderRadius: '14px',
                border: `1px solid ${theme.custom.border.default}`,
                background: theme.custom.surface.glassLight,
              })}
            >
              <FormControlLabel
                sx={{ m: 0, width: '100%', justifyContent: 'space-between', alignItems: 'flex-start' }}
                labelPlacement="start"
                control={
                  <Switch
                    checked={values.status === 'active'}
                    onChange={(e) => set('status', e.target.checked ? 'active' : 'suspended')}
                    disabled={saving}
                  />
                }
                label={
                  <Box sx={{ pr: 2 }}>
                    <Typography sx={{ fontWeight: 600 }}>
                      {values.status === 'active' ? 'Active' : 'Suspended'}
                    </Typography>
                    <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                      {values.status === 'active'
                        ? 'Can sign in to the Merchant Portal.'
                        : 'Can’t sign in. Anyone signed in is signed out.'}
                    </Typography>
                  </Box>
                }
              />
            </Box>
          </Box>

          {saveError && (
            <Typography role="alert" sx={{ mt: 2.5, color: 'error.main' }}>
              {saveError}
            </Typography>
          )}
        </DialogContent>

        <DialogActions sx={{ px: 3, py: 2, gap: 1 }}>
          <Button onClick={onClose} disabled={saving} sx={{ color: 'text.secondary', px: 2.5, py: 1 }}>
            Cancel
          </Button>
          <GoldButton type="submit" disabled={saving} sx={{ px: 3, py: 1, minWidth: 150 }}>
            {saving ? <CircularProgress size={20} sx={{ color: 'inherit' }} /> : isEdit ? 'Save changes' : 'Add merchant'}
          </GoldButton>
        </DialogActions>
      </Box>
    </Dialog>
  );
};

export default MerchantDialog;
