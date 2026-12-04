import React, { useRef, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import { styled } from '@mui/material/styles';
import CloudUploadOutlinedIcon from '@mui/icons-material/CloudUploadOutlined';
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded';
import PhotoLibraryRoundedIcon from '@mui/icons-material/PhotoLibraryRounded';
import OpenInNewRoundedIcon from '@mui/icons-material/OpenInNewRounded';
import AspectRatioRoundedIcon from '@mui/icons-material/AspectRatioRounded';
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import { addClientLogo, LOGO_SPEC, removeClientLogo, useClientLogos, type ClientLogo } from '../../data/clientLogos';
import {
  checkLogoFile,
  dataUrlBytes,
  formatBytes,
  formatLabel,
  LogoUploadError,
  nameFromFile,
  normalizeLogo,
  type NormalizedLogo,
} from '../../data/logoImage';
import { isQuotaError } from '../../data/localStore';
import { GoldButton } from '../PortalChrome';
import { ConfirmDialog, EmptyState, PageHeader, Panel, useFullScreenDialog, useToast } from './AdminUI';

const SPEC_TEXT = `${LOGO_SPEC.width} × ${LOGO_SPEC.height} px ${LOGO_SPEC.formatLabel}`;

/** Checkerboard behind logo previews so transparent padding is visible. */
const checkerboard = (dark: boolean) => {
  const c = dark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)';
  return `conic-gradient(${c} 25%, transparent 0 50%, ${c} 0 75%, transparent 0) 0 0 / 16px 16px`;
};

/** Same proportions and look as the carousel tile on the website (200 × 160, image box 140 × 120). */
const CarouselTile = styled(Box)(({ theme }) => ({
  position: 'relative',
  aspectRatio: '200 / 160',
  borderRadius: '18px',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  background: theme.palette.mode === 'dark' ? 'rgba(255, 255, 255, 0.04)' : '#FFFFFF',
  border: `1.5px solid ${theme.palette.mode === 'dark' ? 'rgba(255, 255, 255, 0.07)' : 'rgba(0, 0, 0, 0.06)'}`,
  boxShadow: theme.palette.mode === 'dark' ? 'none' : '0 6px 20px rgba(0, 0, 0, 0.06)',
  '& img': {
    width: '70%',
    height: '75%',
    objectFit: 'contain',
    borderRadius: 8,
    filter: 'drop-shadow(0 4px 8px rgba(0,0,0,0.12))',
  },
}));

const DropZone = styled('label')(({ theme }) => ({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  gap: theme.spacing(1),
  padding: theme.spacing(4, 3),
  borderRadius: 18,
  border: `2px dashed ${theme.custom.border.strong}`,
  background: theme.custom.surface.glassLight,
  textAlign: 'center',
  cursor: 'pointer',
  transition: 'border-color 0.2s ease, background-color 0.2s ease',
  '&:hover, &.dragging': {
    borderColor: theme.palette.primary.main,
    background: theme.palette.mode === 'dark' ? 'rgba(255, 184, 0, 0.06)' : 'rgba(217, 119, 6, 0.05)',
  },
  '&:focus-within': {
    outline: `2px solid ${theme.palette.primary.main}`,
    outlineOffset: 2,
  },
}));

interface Pending {
  fileName: string;
  result: NormalizedLogo;
  previewOriginal: string;
}

/** Review step: shows the original next to the converted logo before saving it. */
const UploadReviewDialog: React.FC<{
  pending: Pending | null;
  onCancel: () => void;
  onSaved: (name: string) => void;
}> = ({ pending, onCancel, onSaved }) => {
  const fullScreen = useFullScreenDialog();
  const [name, setName] = useState(() => (pending ? nameFromFile(pending.fileName) : ''));
  const [nameError, setNameError] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  if (!pending) return null;
  const { result } = pending;
  const o = result.original;

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setNameError('Enter the brand name. It’s used as the image’s alt text.');
      return;
    }
    setSaving(true);
    setSaveError('');
    try {
      await addClientLogo(name, result.dataUrl);
      onSaved(name.trim());
    } catch (err) {
      setSaveError(
        isQuotaError(err)
          ? 'The browser’s storage is full. Remove a logo you no longer need, then try again.'
          : 'Couldn’t save the logo. Try again.',
      );
      setSaving(false);
    }
  };

  const panel = (label: string, src: string, details: string, chip?: React.ReactNode) => (
    <Box sx={{ flex: 1, minWidth: 0 }}>
      <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 1 }}>
        <Typography sx={{ fontSize: '0.75rem', fontWeight: 700, letterSpacing: '0.08em', color: 'text.secondary' }}>{label}</Typography>
        {chip}
      </Stack>
      <Box
        sx={(theme) => ({
          aspectRatio: `${LOGO_SPEC.width} / ${LOGO_SPEC.height}`,
          borderRadius: '14px',
          border: `1px solid ${theme.custom.border.default}`,
          background: checkerboard(theme.palette.mode === 'dark'),
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          overflow: 'hidden',
          '& img': { maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' },
        })}
      >
        <img src={src} alt="" />
      </Box>
      <Typography variant="body2" sx={{ mt: 1, color: 'text.secondary' }}>{details}</Typography>
    </Box>
  );

  return (
    <Dialog
      open
      onClose={saving ? undefined : onCancel}
      fullScreen={fullScreen}
      maxWidth="md"
      fullWidth
      slotProps={{ paper: { sx: { borderRadius: fullScreen ? 0 : '22px' } } }}
    >
      <Box component="form" noValidate onSubmit={save} sx={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
        <DialogTitle sx={{ display: 'flex', alignItems: 'center', pr: 1.5 }}>
          <Box sx={{ flex: 1 }}>
            <Typography component="span" sx={{ display: 'block', fontWeight: 700, fontSize: '1.25rem' }}>Review logo</Typography>
            <Typography component="span" variant="body2" sx={{ display: 'block', color: 'text.secondary' }}>
              {result.alreadyToSpec ? 'This file already matches the carousel format.' : `Converted to the carousel format: ${SPEC_TEXT}.`}
            </Typography>
          </Box>
          <IconButton onClick={onCancel} disabled={saving} aria-label="Close">
            <CloseRoundedIcon />
          </IconButton>
        </DialogTitle>
        <DialogContent dividers sx={{ py: 3 }}>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems={{ xs: 'stretch', sm: 'center' }}>
            {panel('ORIGINAL', pending.previewOriginal, `${o.width} × ${o.height} px · ${formatLabel(o.type)} · ${formatBytes(o.bytes)}`)}
            <ArrowForwardRoundedIcon sx={{ color: 'text.secondary', alignSelf: 'center', transform: { xs: 'rotate(90deg)', sm: 'none' } }} />
            {panel(
              'SAVED AS',
              result.dataUrl,
              `${SPEC_TEXT} · ${formatBytes(dataUrlBytes(result.dataUrl))}`,
              !result.alreadyToSpec && <Chip size="small" label="Resized" color="primary" variant="outlined" sx={{ height: 22, fontWeight: 600 }} />,
            )}
          </Stack>

          {result.upscaled && (
            <Alert severity="warning" variant="outlined" sx={{ mt: 3, borderRadius: '12px' }}>
              This image is smaller than {LOGO_SPEC.width} × {LOGO_SPEC.height} px, so it was enlarged and may look blurry on the
              website. Upload a larger version if you have one.
            </Alert>
          )}

          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={3} sx={{ mt: 3 }} alignItems={{ sm: 'flex-start' }}>
            <TextField
              label="Brand name"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (nameError) setNameError('');
              }}
              error={Boolean(nameError)}
              helperText={nameError || 'Shown to screen readers and used to find the logo later.'}
              disabled={saving}
              autoFocus
              fullWidth
              slotProps={{ htmlInput: { maxLength: 60 } }}
            />
            <Box sx={{ width: { xs: '100%', sm: 200 }, flexShrink: 0 }}>
              <Typography sx={{ fontSize: '0.75rem', fontWeight: 700, letterSpacing: '0.08em', color: 'text.secondary', mb: 1 }}>
                ON THE WEBSITE
              </Typography>
              <CarouselTile>
                <img src={result.dataUrl} alt="" />
              </CarouselTile>
            </Box>
          </Stack>

          {saveError && (
            <Typography role="alert" sx={{ mt: 2, color: 'error.main' }}>{saveError}</Typography>
          )}
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2, gap: 1 }}>
          <Button onClick={onCancel} disabled={saving} sx={{ color: 'text.secondary', px: 2.5, py: 1 }}>
            Cancel
          </Button>
          <GoldButton type="submit" disabled={saving} sx={{ px: 3, py: 1, minWidth: 170 }}>
            {saving ? <CircularProgress size={20} sx={{ color: 'inherit' }} /> : 'Add to carousel'}
          </GoldButton>
        </DialogActions>
      </Box>
    </Dialog>
  );
};

const LogosPage: React.FC = () => {
  const logos = useClientLogos();
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [pending, setPending] = useState<Pending | null>(null);
  const [removing, setRemoving] = useState<ClientLogo | null>(null);
  const [setToast, toastElement] = useToast();

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setUploadError('');
    const problem = checkLogoFile(file);
    if (problem) {
      setUploadError(problem);
      return;
    }
    setProcessing(true);
    try {
      const result = await normalizeLogo(file);
      setPending({ fileName: file.name, result, previewOriginal: URL.createObjectURL(file) });
    } catch (e) {
      setUploadError(e instanceof LogoUploadError ? e.message : 'Couldn’t process that image. Try a different file.');
    } finally {
      setProcessing(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  const closePending = () => {
    if (pending) URL.revokeObjectURL(pending.previewOriginal);
    setPending(null);
  };

  const uploadButton = (
    <GoldButton
      onClick={() => inputRef.current?.click()}
      startIcon={<CloudUploadOutlinedIcon />}
      disabled={processing}
      sx={{ px: 2.75, py: 1.1, fontSize: '0.95rem' }}
    >
      Upload logo
    </GoldButton>
  );

  const half = Math.ceil(logos.length / 2);

  return (
    <>
      <PageHeader
        title="Client logos"
        description="The logos in the “Our Trusted Visionary Brands” carousel on the website. New logos are added at the end."
        actions={
          <>
            <Button
              component="a"
              href="/#customer-testimonials"
              target="_blank"
              rel="noopener"
              variant="outlined"
              endIcon={<OpenInNewRoundedIcon />}
              sx={{ px: 2.25, py: 1.05, fontSize: '0.95rem', display: { xs: 'none', sm: 'inline-flex' } }}
            >
              View on website
            </Button>
            {uploadButton}
          </>
        }
      />

      {/* Upload area */}
      <DropZone
        className={dragging ? 'dragging' : undefined}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          void handleFile(e.dataTransfer.files[0]);
        }}
        sx={{ mb: 1.5 }}
      >
        <input
          ref={inputRef}
          type="file"
          accept={LOGO_SPEC.acceptedTypes.join(',')}
          onChange={(e) => void handleFile(e.target.files?.[0])}
          disabled={processing}
          style={{ position: 'absolute', width: 1, height: 1, opacity: 0, overflow: 'hidden' }}
          aria-describedby="logo-spec"
        />
        {processing ? (
          <>
            <CircularProgress size={32} />
            <Typography sx={{ fontWeight: 600 }}>Converting…</Typography>
          </>
        ) : (
          <>
            <CloudUploadOutlinedIcon sx={{ fontSize: 36, color: 'primary.main' }} />
            <Typography sx={{ fontWeight: 600 }}>
              Drag a logo here, or <Box component="span" sx={{ color: 'primary.main' }}>choose a file</Box>
            </Typography>
            <Typography id="logo-spec" variant="body2" sx={{ color: 'text.secondary', maxWidth: 560 }}>
              {LOGO_SPEC.acceptedLabel}, up to {formatBytes(LOGO_SPEC.maxUploadBytes)}. Every logo is saved as a {SPEC_TEXT}. Other sizes are
              scaled to fit without stretching or cropping, and transparent padding fills the rest.
            </Typography>
          </>
        )}
      </DropZone>
      {uploadError && (
        <Alert severity="error" variant="outlined" onClose={() => setUploadError('')} sx={{ mb: 1.5, borderRadius: '12px' }}>
          {uploadError}
        </Alert>
      )}

      <Panel sx={{ mt: 3 }}>
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          justifyContent="space-between"
          alignItems={{ xs: 'flex-start', sm: 'center' }}
          spacing={1}
          sx={(theme) => ({ px: { xs: 2, sm: 3 }, py: 2, borderBottom: `1px solid ${theme.custom.border.default}` })}
        >
          <Typography sx={{ fontWeight: 600 }}>
            {logos.length} {logos.length === 1 ? 'logo' : 'logos'} in the carousel
          </Typography>
          {logos.length > 0 && (
            <Stack direction="row" alignItems="center" spacing={0.75} sx={{ color: 'text.secondary' }}>
              <AspectRatioRoundedIcon sx={{ fontSize: 18 }} />
              <Typography variant="body2">
                Top row: {half} · Bottom row: {logos.length - half}
              </Typography>
            </Stack>
          )}
        </Stack>

        {logos.length === 0 ? (
          <EmptyState
            icon={<PhotoLibraryRoundedIcon />}
            title="The carousel is empty"
            text="The client logo carousel is hidden on the website until you add a logo."
            action={uploadButton}
          />
        ) : (
          <Box
            component="ul"
            sx={{
              listStyle: 'none',
              m: 0,
              p: { xs: 2, sm: 3 },
              display: 'grid',
              gap: { xs: 1.5, sm: 2.5 },
              gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', sm: 'repeat(3, minmax(0, 1fr))', md: 'repeat(4, minmax(0, 1fr))', lg: 'repeat(5, minmax(0, 1fr))' },
            }}
          >
            {logos.map((logo) => (
              <Box component="li" key={logo.id} sx={{ minWidth: 0 }}>
                <CarouselTile
                  sx={{
                    '& .remove': { opacity: { xs: 1, md: 0 } },
                    '&:hover .remove, & .remove:focus-visible': { opacity: 1 },
                  }}
                >
                  <img src={logo.src} alt={logo.name} />
                  <Tooltip title="Remove from carousel">
                    <IconButton
                      className="remove"
                      size="small"
                      onClick={() => setRemoving(logo)}
                      aria-label={`Remove ${logo.name}`}
                      sx={(theme) => ({
                        position: 'absolute',
                        top: 8,
                        right: 8,
                        transition: 'opacity 0.15s ease',
                        background: theme.palette.mode === 'dark' ? 'rgba(0,0,0,0.65)' : 'rgba(255,255,255,0.95)',
                        border: `1px solid ${theme.custom.border.default}`,
                        '&:hover': { color: 'error.main', background: theme.palette.mode === 'dark' ? 'rgba(0,0,0,0.85)' : '#fff' },
                      })}
                    >
                      <DeleteOutlineRoundedIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                </CarouselTile>
                <Stack direction="row" alignItems="center" spacing={0.75} sx={{ mt: 1, px: 0.5, minWidth: 0 }}>
                  <Typography variant="body2" sx={{ fontWeight: 500 }} noWrap title={logo.name}>
                    {logo.name}
                  </Typography>
                  {logo.uploaded && (
                    <Chip label="Uploaded" size="small" sx={{ height: 20, fontSize: '0.68rem', fontWeight: 600, flexShrink: 0 }} />
                  )}
                </Stack>
              </Box>
            ))}
          </Box>
        )}
      </Panel>

      {pending && (
        <UploadReviewDialog
          key={pending.previewOriginal}
          pending={pending}
          onCancel={closePending}
          onSaved={(name) => {
            closePending();
            setToast(`Added ${name} to the carousel`);
          }}
        />
      )}

      <ConfirmDialog
        open={Boolean(removing)}
        title={`Remove ${removing?.name ?? 'logo'}?`}
        body={
          removing?.uploaded
            ? 'It disappears from the website’s carousel straight away. To bring it back, upload it again.'
            : 'It disappears from the website’s carousel straight away. This is one of the logos the site shipped with, so bringing it back needs a developer.'
        }
        confirmLabel="Remove logo"
        onConfirm={async () => {
          if (!removing) return;
          const name = removing.name;
          await removeClientLogo(removing.id);
          setToast(`Removed ${name}`);
        }}
        onClose={() => setRemoving(null)}
      />

      {toastElement}
    </>
  );
};

export default LogosPage;
