export function normalizeSupabaseUrl(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  let url = raw.trim().replace(/^["']+|["']+$/g, '').trim();
  url = url.replace(/\/+$/, '');
  url = url.replace(/\/(rest|auth)\/v1$/i, '');
  url = url.replace(/\/+$/, '');
  return url;
}

export function normalizeSupabaseKey(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw.trim().replace(/^["']+|["']+$/g, '').trim();
}

export const appEnv = {
  supabaseUrl: normalizeSupabaseUrl(import.meta.env.VITE_SUPABASE_URL),
  supabasePublishableKey: normalizeSupabaseKey(import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY),
  appEnvironment: import.meta.env.VITE_APP_ENV ?? 'development',
};

export const isSupabaseConfigured = Boolean(
  appEnv.supabaseUrl && appEnv.supabasePublishableKey
);
