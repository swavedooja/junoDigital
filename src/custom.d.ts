/// <reference types="vite/client" />

declare module '*.png';
declare module '*.jpg';
declare module '*.jpeg';
declare module '*.gif';
declare module '*.bmp';
declare module '*.tiff';
declare module '*.svg';
interface ImportMetaEnv {
  /** PBKDF2 hash of the admin portal password, from the git-ignored .env.local. */
  readonly VITE_ADMIN_PASSWORD_HASH?: string;
}
