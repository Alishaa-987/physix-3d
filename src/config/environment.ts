/** Runtime configuration. Keep deployment-specific values in Vite env files. */
const rawBaseUrl = import.meta.env.VITE_API_BASE_URL?.trim() ?? '';

export const environment = Object.freeze({
  appName: import.meta.env.VITE_APP_NAME?.trim() || 'Physix 3D',
  apiBaseUrl: rawBaseUrl.replace(/\/$/, ''),
  textbookUrl: import.meta.env.VITE_TEXTBOOK_URL?.trim() || '/book/physics-11.pdf',
  storagePrefix: import.meta.env.VITE_STORAGE_PREFIX?.trim() || 'physix',
});

export function apiUrl(path: string) {
  if (/^https?:\/\//i.test(path)) return path;
  return `${environment.apiBaseUrl}${path.startsWith('/') ? path : `/${path}`}`;
}
