import React, { useMemo, useState } from 'react';
import {
  Avatar,
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  InputAdornment,
  Stack,
  Tab,
  Tabs,
  TextField,
  Tooltip,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import SearchRoundedIcon from '@mui/icons-material/SearchRounded';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded';
import StorefrontRoundedIcon from '@mui/icons-material/StorefrontRounded';
import ContentCopyRoundedIcon from '@mui/icons-material/ContentCopyRounded';
import CheckRoundedIcon from '@mui/icons-material/CheckRounded';
import PlaceOutlinedIcon from '@mui/icons-material/PlaceOutlined';
import { visuallyHidden } from '@mui/utils';
import { deleteMerchant, useMerchants, type Merchant, type MerchantStatus } from '../../data/merchants';
import { GoldButton } from '../PortalChrome';
import MerchantDialog, { type SavedMerchant } from './MerchantDialog';
import { ConfirmDialog, EmptyState, formatDate, PageHeader, Panel, useToast } from './AdminUI';

type Filter = 'all' | MerchantStatus;

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join('');

const StatusChip: React.FC<{ status: MerchantStatus }> = ({ status }) => (
  <Chip
    size="small"
    label={status === 'active' ? 'Active' : 'Suspended'}
    sx={(theme) => ({
      fontWeight: 600,
      fontSize: '0.75rem',
      height: 26,
      ...(status === 'active'
        ? { color: theme.palette.success.main, background: theme.palette.mode === 'dark' ? 'rgba(46, 125, 50, 0.18)' : 'rgba(46, 125, 50, 0.1)' }
        : { color: theme.palette.text.secondary, background: theme.palette.mode === 'dark' ? 'rgba(255, 255, 255, 0.07)' : 'rgba(0, 0, 0, 0.06)' }),
    })}
  />
);

const MerchantAvatar: React.FC<{ name: string }> = ({ name }) => (
  <Avatar
    sx={(theme) => ({
      width: 42,
      height: 42,
      borderRadius: '12px',
      fontSize: '0.9rem',
      fontWeight: 700,
      color: theme.palette.primary.main,
      background: theme.palette.mode === 'dark' ? 'rgba(255, 184, 0, 0.12)' : 'rgba(217, 119, 6, 0.1)',
    })}
  >
    {initials(name) || '?'}
  </Avatar>
);

/** Shown after a merchant is created or their password changes, so the admin can pass the login on. */
const CredentialsDialog: React.FC<{ result: SavedMerchant | null; onClose: () => void }> = ({ result, onClose }) => {
  const [copied, setCopied] = useState(false);
  if (!result?.newPassword) return null;
  const { merchant, newPassword, created } = result;
  const loginUrl = `${window.location.origin}/merchant`;
  const text = `Juno Merchant Portal\n${loginUrl}\nUsername: ${merchant.username}\nPassword: ${newPassword}`;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard blocked: the details stay visible to copy by hand.
    }
  };

  const row = (label: string, value: string) => (
    <Stack direction="row" justifyContent="space-between" spacing={2} sx={{ py: 1 }}>
      <Typography sx={{ color: 'text.secondary' }}>{label}</Typography>
      <Typography sx={{ fontFamily: 'ui-monospace, Consolas, monospace', fontWeight: 600, wordBreak: 'break-all', textAlign: 'right' }}>
        {value}
      </Typography>
    </Stack>
  );

  return (
    <Dialog open onClose={onClose} maxWidth="xs" fullWidth slotProps={{ paper: { sx: { borderRadius: '20px' } } }}>
      <DialogTitle sx={{ fontWeight: 700, pb: 1 }}>{created ? 'Merchant added' : 'Password updated'}</DialogTitle>
      <DialogContent>
        <Typography sx={{ color: 'text.secondary', mb: 2 }}>
          Share these login details with <b>{merchant.businessName}</b>. The password won’t be shown again.
        </Typography>
        <Box
          sx={(theme) => ({
            px: 2,
            py: 1,
            borderRadius: '14px',
            border: `1px solid ${theme.custom.border.default}`,
            background: theme.custom.surface.glassLight,
          })}
        >
          {row('Login page', loginUrl.replace(/^https?:\/\//, ''))}
          {row('Username', merchant.username)}
          {row('Password', newPassword)}
        </Box>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5, gap: 1 }}>
        <Button onClick={onClose} sx={{ color: 'text.secondary', px: 2.5, py: 1 }}>
          Done
        </Button>
        <GoldButton onClick={copy} startIcon={copied ? <CheckRoundedIcon /> : <ContentCopyRoundedIcon />} sx={{ px: 2.5, py: 1 }}>
          {copied ? 'Copied' : 'Copy details'}
        </GoldButton>
      </DialogActions>
    </Dialog>
  );
};

const MerchantsPage: React.FC = () => {
  const theme = useTheme();
  const isWide = useMediaQuery(theme.breakpoints.up('md'));
  const merchants = useMerchants();

  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [editing, setEditing] = useState<{ merchant?: Merchant; key: string } | null>(null);
  const [removing, setRemoving] = useState<Merchant | null>(null);
  const [credentials, setCredentials] = useState<SavedMerchant | null>(null);
  const [setToast, toastElement] = useToast();

  const counts = useMemo(
    () => ({
      all: merchants.length,
      active: merchants.filter((m) => m.status === 'active').length,
      suspended: merchants.filter((m) => m.status === 'suspended').length,
    }),
    [merchants],
  );

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return merchants.filter(
      (m) =>
        (filter === 'all' || m.status === filter) &&
        (!q || [m.businessName, m.city, m.username, m.contactName, m.email, m.phone].some((v) => v.toLowerCase().includes(q))),
    );
  }, [merchants, query, filter]);

  const openAdd = () => setEditing({ key: `new-${Date.now()}` });
  const openEdit = (merchant: Merchant) => setEditing({ merchant, key: `${merchant.id}-${Date.now()}` });

  const handleSaved = (result: SavedMerchant) => {
    setEditing(null);
    if (result.newPassword) setCredentials(result);
    else setToast(`Saved changes to ${result.merchant.businessName}`);
  };

  const addButton = (
    <GoldButton onClick={openAdd} startIcon={<AddRoundedIcon />} sx={{ px: 2.75, py: 1.1, fontSize: '0.95rem' }}>
      Add merchant
    </GoldButton>
  );

  const actions = (m: Merchant) => (
    <Stack direction="row" spacing={0.5}>
      <Tooltip title="Edit">
        <IconButton onClick={() => openEdit(m)} aria-label={`Edit ${m.businessName}`}>
          <EditOutlinedIcon fontSize="small" />
        </IconButton>
      </Tooltip>
      <Tooltip title="Remove">
        <IconButton
          onClick={() => setRemoving(m)}
          aria-label={`Remove ${m.businessName}`}
          sx={{ '&:hover': { color: 'error.main' } }}
        >
          <DeleteOutlineRoundedIcon fontSize="small" />
        </IconButton>
      </Tooltip>
    </Stack>
  );

  const headCell = { fontSize: '0.75rem', fontWeight: 600, letterSpacing: '0.06em', color: 'text.secondary', textTransform: 'uppercase' } as const;
  const gridColumns = 'minmax(220px, 1.6fr) minmax(170px, 1.2fr) minmax(130px, 1fr) 110px 120px 96px';

  return (
    <>
      <PageHeader
        title="Merchants"
        description="Restaurant partners and their Merchant Portal logins. Suspend a merchant to block sign-in without deleting them."
        actions={addButton}
      />

      <Panel>
        {/* Toolbar: status tabs + search */}
        <Stack
          direction={{ xs: 'column', md: 'row' }}
          alignItems={{ xs: 'stretch', md: 'center' }}
          justifyContent="space-between"
          spacing={1.5}
          sx={{ px: { xs: 1.5, sm: 2.5 }, pt: 1.5, pb: { xs: 2, md: 1.5 }, borderBottom: `1px solid ${theme.custom.border.default}` }}
        >
          <Tabs
            value={filter}
            onChange={(_, v: Filter) => setFilter(v)}
            variant="scrollable"
            allowScrollButtonsMobile
            sx={{ minHeight: 44, '& .MuiTab-root': { minHeight: 44, textTransform: 'none', fontWeight: 600, px: 1.5 } }}
          >
            <Tab value="all" label={`All (${counts.all})`} />
            <Tab value="active" label={`Active (${counts.active})`} />
            <Tab value="suspended" label={`Suspended (${counts.suspended})`} />
          </Tabs>
          <TextField
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name, city or username"
            size="small"
            sx={{ width: { xs: '100%', md: 320 } }}
            slotProps={{
              htmlInput: { 'aria-label': 'Search merchants' },
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchRoundedIcon sx={{ color: 'text.secondary' }} />
                  </InputAdornment>
                ),
              },
            }}
          />
        </Stack>

        {merchants.length === 0 ? (
          <EmptyState
            icon={<StorefrontRoundedIcon />}
            title="No merchants yet"
            text="Add your first restaurant partner to give them a Merchant Portal login."
            action={addButton}
          />
        ) : visible.length === 0 ? (
          <EmptyState
            icon={<SearchRoundedIcon />}
            title="No matching merchants"
            text={query ? `Nothing matches “${query.trim()}”${filter !== 'all' ? ` among ${filter} merchants` : ''}.` : `No ${filter} merchants.`}
            action={
              <Button
                onClick={() => {
                  setQuery('');
                  setFilter('all');
                }}
                sx={{ px: 2.5 }}
              >
                Clear filters
              </Button>
            }
          />
        ) : isWide ? (
          /* Desktop: table */
          <Box role="table" aria-label="Merchants" sx={{ overflowX: 'auto' }}>
            <Box
              role="row"
              sx={{ display: 'grid', gridTemplateColumns: gridColumns, gap: 2, alignItems: 'center', px: 3, py: 1.5, minWidth: 900 }}
            >
              <Box role="columnheader" sx={headCell}>Merchant</Box>
              <Box role="columnheader" sx={headCell}>Contact</Box>
              <Box role="columnheader" sx={headCell}>Username</Box>
              <Box role="columnheader" sx={headCell}>Status</Box>
              <Box role="columnheader" sx={headCell}>Added</Box>
              <Box role="columnheader" sx={{ ...headCell, textAlign: 'right' }}>
                <Box component="span" sx={visuallyHidden}>Actions</Box>
              </Box>
            </Box>
            {visible.map((m) => (
              <Box
                role="row"
                key={m.id}
                sx={{
                  display: 'grid',
                  gridTemplateColumns: gridColumns,
                  gap: 2,
                  alignItems: 'center',
                  px: 3,
                  py: 1.75,
                  minWidth: 900,
                  borderTop: `1px solid ${theme.custom.border.subtle}`,
                  transition: 'background-color 0.15s ease',
                  '&:hover': { background: theme.palette.mode === 'dark' ? 'rgba(255, 255, 255, 0.025)' : 'rgba(0, 0, 0, 0.015)' },
                }}
              >
                <Stack role="cell" direction="row" spacing={1.75} alignItems="center" sx={{ minWidth: 0 }}>
                  <MerchantAvatar name={m.businessName} />
                  <Box sx={{ minWidth: 0 }}>
                    <Typography sx={{ fontWeight: 600 }} noWrap>{m.businessName}</Typography>
                    <Typography variant="body2" sx={{ color: 'text.secondary' }} noWrap>
                      {m.city || '—'}
                    </Typography>
                  </Box>
                </Stack>
                <Box role="cell" sx={{ minWidth: 0 }}>
                  {m.contactName || m.phone || m.email ? (
                    <>
                      <Typography variant="body2" noWrap>{m.contactName || m.phone || m.email}</Typography>
                      <Typography variant="body2" sx={{ color: 'text.secondary' }} noWrap>
                        {m.contactName ? m.phone || m.email : m.phone ? m.email : ''}
                      </Typography>
                    </>
                  ) : (
                    <Typography variant="body2" sx={{ color: 'text.secondary' }}>—</Typography>
                  )}
                </Box>
                <Typography role="cell" variant="body2" sx={{ fontFamily: 'ui-monospace, Consolas, monospace' }} noWrap>
                  {m.username}
                </Typography>
                <Box role="cell"><StatusChip status={m.status} /></Box>
                <Typography role="cell" variant="body2" sx={{ color: 'text.secondary' }}>{formatDate(m.createdAt)}</Typography>
                <Box role="cell" sx={{ display: 'flex', justifyContent: 'flex-end' }}>{actions(m)}</Box>
              </Box>
            ))}
          </Box>
        ) : (
          /* Phones and tablets: cards */
          <Stack component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }}>
            {visible.map((m, i) => (
              <Box component="li" key={m.id} sx={{ px: 2, py: 2, borderTop: i ? `1px solid ${theme.custom.border.subtle}` : 0 }}>
                <Stack direction="row" spacing={1.5} alignItems="flex-start">
                  <MerchantAvatar name={m.businessName} />
                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Stack direction="row" alignItems="center" spacing={1} sx={{ flexWrap: 'wrap', rowGap: 0.5 }}>
                      <Typography sx={{ fontWeight: 600 }}>{m.businessName}</Typography>
                      <StatusChip status={m.status} />
                    </Stack>
                    <Typography variant="body2" sx={{ color: 'text.secondary', fontFamily: 'ui-monospace, Consolas, monospace', mt: 0.25 }}>
                      {m.username}
                    </Typography>
                    {m.city && (
                      <Stack direction="row" alignItems="center" spacing={0.5} sx={{ color: 'text.secondary', mt: 0.5 }}>
                        <PlaceOutlinedIcon sx={{ fontSize: 16 }} />
                        <Typography variant="body2">{m.city}</Typography>
                      </Stack>
                    )}
                  </Box>
                  {actions(m)}
                </Stack>
              </Box>
            ))}
          </Stack>
        )}
      </Panel>

      {editing && (
        <MerchantDialog key={editing.key} open merchant={editing.merchant} onClose={() => setEditing(null)} onSaved={handleSaved} />
      )}

      <CredentialsDialog
        result={credentials}
        onClose={() => {
          if (credentials) setToast(credentials.created ? `Added ${credentials.merchant.businessName}` : `Updated ${credentials.merchant.businessName}`);
          setCredentials(null);
        }}
      />

      <ConfirmDialog
        open={Boolean(removing)}
        title={`Remove ${removing?.businessName ?? 'merchant'}?`}
        body={
          <>
            Their Merchant Portal login (<b>{removing?.username}</b>) stops working straight away. This can’t be undone.
            To block access temporarily, edit the merchant and suspend them instead.
          </>
        }
        confirmLabel="Remove merchant"
        onConfirm={async () => {
          if (!removing) return;
          const name = removing.businessName;
          await deleteMerchant(removing.id);
          setToast(`Removed ${name}`);
        }}
        onClose={() => setRemoving(null)}
      />

      {toastElement}
    </>
  );
};

export default MerchantsPage;
