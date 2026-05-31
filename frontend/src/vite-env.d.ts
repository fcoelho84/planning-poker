/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_URL: string;
  readonly VITE_SOCKET_URL: string;
  readonly VITE_ROLL_ANIMATION_MS: string;
  readonly VITE_DEFAULT_LOCALE: string;
  readonly VITE_SUPPORTED_LOCALES: string;
  readonly VITE_MAX_USERS: string;
  readonly VITE_MAX_USERNAME_LENGTH: string;
  readonly VITE_GOOGLE_ADS_CLIENT?: string;
  readonly VITE_GOOGLE_ADS_SLOT_HOME?: string;
  readonly VITE_GOOGLE_ADS_SLOT_ROOM?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
