/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Demo clock override (YYYY-MM-DD); defaults to the fixed demo date. */
  readonly VITE_DEMO_TODAY?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
