import { createLocalStore, newId } from './localStore';

import logo7Star from '../assets/client-logos/7star.jpeg';
import logoAbdullah from '../assets/client-logos/Abdullah.png';
import logoAlRahman from '../assets/client-logos/alrahman.jpeg';
import logoBabbuHotel from '../assets/client-logos/Babbu_Hotel.png';
import logoBombaywala from '../assets/client-logos/bombaywala.jpg';
import logoBurhanpur from '../assets/client-logos/burhanpur.jpeg';
import logoChaapGuru from '../assets/client-logos/chaap-guru.jpg';
import logoDahiyaMomos from '../assets/client-logos/Dahiya_Momos.png';
import logoDarshanTowers from '../assets/client-logos/Darshan_Towers.png';
import logoFouShack from '../assets/client-logos/Fou_Shack.png';
import logoGhatesFoodHub from '../assets/client-logos/ghates-food-hub.jpg';
import logoHyderabadBiryani from '../assets/client-logos/Hyderabad_Biryani.png';
import logoMrSalad from '../assets/client-logos/Mr_salad.png';
import logoMrSandwich from '../assets/client-logos/Mr_sandwich.png';
import logoMullaji from '../assets/client-logos/Mullaji.png';
import logoMangaluruKitchen from '../assets/client-logos/mangaluru-kitchen.jpg';
import logoNanania from '../assets/client-logos/nanania.jpeg';
import logoNavyasKitchen from '../assets/client-logos/navyas-kitchen.jpg';
import logoNirvana from '../assets/client-logos/Nirvana.png';
import logoOishi from '../assets/client-logos/oishi.jpeg';
import logoPintuSaoji from '../assets/client-logos/Pintu_Saoji.png';
import logoRenuRestaurant from '../assets/client-logos/renu-restaurant.jpg';
import logoRoyalDumBiryani from '../assets/client-logos/royaldumbiryani.jpeg';
import logoShabanaBakery from '../assets/client-logos/Shabana_Bakery.png';
import logoShrutiRestaurant from '../assets/client-logos/Shruti_Restaurant.png';
import logoSuryakantSaoji from '../assets/client-logos/Suryakant_Saoji.png';
import logoLovelysBakerSt from '../assets/client-logos/lovelys-baker-st.jpg';

// ─── Client logos (the "Our Trusted Visionary Brands" carousel) ──────

/** Every uploaded logo is converted to exactly this before it is saved. */
export const LOGO_SPEC = {
  width: 280,
  height: 240,
  mimeType: 'image/png',
  formatLabel: 'PNG',
  /** Upload limit for the original file, before conversion. */
  maxUploadBytes: 5 * 1024 * 1024,
  acceptedTypes: ['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml', 'image/gif'],
  acceptedLabel: 'PNG, JPG, WebP, SVG or GIF',
} as const;

/** Logos bundled with the site. Keyed so stored lists survive rebuilds (asset URLs change per build). */
export const BUILT_IN_LOGOS = {
  sevenStar:        { name: '7 Star',            src: logo7Star },
  abdullah:         { name: 'Abdullah',          src: logoAbdullah },
  alRahman:         { name: 'Al Rahman',         src: logoAlRahman },
  babbuHotel:       { name: 'Babbu Hotel',       src: logoBabbuHotel },
  bombaywala:       { name: 'Bombaywala',        src: logoBombaywala },
  burhanpur:        { name: 'Burhanpur',         src: logoBurhanpur },
  chaapGuru:        { name: 'Chaap Guru',        src: logoChaapGuru },
  dahiyaMomos:      { name: 'Dahiya Momos',      src: logoDahiyaMomos },
  darshanTowers:    { name: 'Darshan Towers',    src: logoDarshanTowers },
  fouShack:         { name: 'Fou Shack',         src: logoFouShack },
  ghatesFoodHub:    { name: "Ghate's Food Hub",  src: logoGhatesFoodHub },
  hyderabadBiryani: { name: 'Hyderabad Biryani', src: logoHyderabadBiryani },
  mrSalad:          { name: 'Mr Salad',          src: logoMrSalad },
  mrSandwich:       { name: 'Mr Sandwich',       src: logoMrSandwich },
  mullaji:          { name: 'Mullaji',           src: logoMullaji },
  mangaluruKitchen: { name: 'The Mangaluru Kitchen', src: logoMangaluruKitchen },
  nanania:          { name: 'Nanania',           src: logoNanania },
  navyasKitchen:    { name: "Navya's Kitchen",   src: logoNavyasKitchen },
  nirvana:          { name: 'Nirvana',           src: logoNirvana },
  oishi:            { name: 'Oishi',             src: logoOishi },
  pintuSaoji:       { name: 'Pintu Saoji',       src: logoPintuSaoji },
  renuRestaurant:   { name: 'Renu Restaurant & Mess', src: logoRenuRestaurant },
  royalDumBiryani:  { name: 'Royal Dum Biryani', src: logoRoyalDumBiryani },
  shabanaBakery:    { name: 'Shabana Bakery',    src: logoShabanaBakery },
  shrutiRestaurant: { name: 'Shruti Restaurant', src: logoShrutiRestaurant },
  suryakantSaoji:   { name: 'Suryakant Saoji',   src: logoSuryakantSaoji },
  lovelysBakerSt:   { name: "Lovely's Baker St.", src: logoLovelysBakerSt },
} as const;

export type BuiltInLogoKey = keyof typeof BUILT_IN_LOGOS;

type StoredLogo =
  | { id: string; kind: 'builtin'; key: BuiltInLogoKey }
  | { id: string; kind: 'upload'; name: string; dataUrl: string; addedAt: string };

/** A logo ready to render. */
export interface ClientLogo {
  id: string;
  name: string;
  src: string;
  uploaded: boolean;
  addedAt?: string;
}

const seed = (): StoredLogo[] =>
  (Object.keys(BUILT_IN_LOGOS) as BuiltInLogoKey[]).map((key) => ({ id: `builtin-${key}`, kind: 'builtin', key }));

const store = createLocalStore<StoredLogo[]>('juno-client-logos:v1', seed);

const KNOWN_BUILTINS_KEY = 'juno-client-logos:v1:known-builtins';

/** Appends built-in logos added in a later release, without undoing a later removal. */
const syncBuiltInLogos = () => {
  if (typeof localStorage === 'undefined') return;
  const allKeys = Object.keys(BUILT_IN_LOGOS) as BuiltInLogoKey[];
  let known: string[] | null = null;
  try {
    const raw = localStorage.getItem(KNOWN_BUILTINS_KEY);
    known = raw ? (JSON.parse(raw) as string[]) : null;
  } catch {
    known = null;
  }
  const stored = store.read();
  const present = new Set(stored.flatMap((logo) => (logo.kind === 'builtin' ? [logo.key] : [])));
  const candidates = known ? allKeys.filter((key) => !known.includes(key)) : allKeys;
  const toAdd = candidates.filter((key) => !present.has(key));
  try {
    if (toAdd.length > 0) {
      store.write([
        ...stored,
        ...toAdd.map((key) => ({ id: `builtin-${key}`, kind: 'builtin' as const, key })),
      ]);
    }
    localStorage.setItem(KNOWN_BUILTINS_KEY, JSON.stringify(allKeys));
  } catch {
    // Storage full: leave the known-list unset so the next visit tries again.
  }
};

syncBuiltInLogos();

const resolve = (stored: StoredLogo[]): ClientLogo[] =>
  stored.flatMap((logo): ClientLogo[] => {
    if (logo.kind === 'upload') {
      return [{ id: logo.id, name: logo.name, src: logo.dataUrl, uploaded: true, addedAt: logo.addedAt }];
    }
    const builtIn = BUILT_IN_LOGOS[logo.key];
    return builtIn ? [{ id: logo.id, name: builtIn.name, src: builtIn.src, uploaded: false }] : [];
  });

// Memoised so useSyncExternalStore gets a stable array between changes.
let lastStored: StoredLogo[] | undefined;
let lastResolved: ClientLogo[] = [];
const readResolved = () => {
  const stored = store.read();
  if (stored !== lastStored) {
    lastStored = stored;
    lastResolved = resolve(stored);
  }
  return lastResolved;
};

/** The carousel's logos, in display order. Re-renders when an admin changes them. */
export const useClientLogos = (): ClientLogo[] => {
  store.useValue();
  return readResolved();
};

/** Adds an already-converted logo (see normalizeLogo) to the end of the carousel. */
export const addClientLogo = async (name: string, dataUrl: string): Promise<void> => {
  const logo: StoredLogo = { id: newId(), kind: 'upload', name: name.trim(), dataUrl, addedAt: new Date().toISOString() };
  store.write([...store.read(), logo]);
};

export const removeClientLogo = async (id: string): Promise<void> => {
  store.write(store.read().filter((logo) => logo.id !== id));
};
