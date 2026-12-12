import type { AuthUser } from '../types/clinic';

async function csrfToken() {
  const response = await fetch('/api/csrf', { credentials: 'include' });
  if (!response.ok) throw new Error('Impossible de préparer une session sécurisée.');
  const data = await response.json() as { csrf_token: string };
  return data.csrf_token;
}

type ApiResponse = { error?: string; errors?: string[]; user?: AuthUser; verification_required?: boolean };

async function readError(response: Response): Promise<ApiResponse> {
  const data = await response.json().catch(() => ({})) as ApiResponse;
  if (!response.ok) throw new Error(data.error || data.errors?.join(', ') || 'Une erreur est survenue.');
  return data;
}

async function postJson(path: string, payload: Record<string, string>, method = 'POST') {
  const token = await csrfToken();
  const response = await fetch(path, {
    method,
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': token },
    body: JSON.stringify(payload),
  });
  return { response, data: await readError(response) };
}

export async function authenticate(mode: 'login' | 'register', payload: Record<string, FormDataEntryValue>): Promise<AuthUser | null> {
  const { response, data } = await postJson(mode === 'register' ? '/api/users' : '/api/session', Object.fromEntries(
    Object.entries(payload).map(([key, value]) => [key, String(value)]),
  ));
  if (mode === 'register' && response.status === 202 && data.verification_required) return null;
  if (!data.user) throw new Error('La réponse du serveur est incomplète.');
  const user = data.user as AuthUser;
  await verifyDashboardRole(user.role);
  return user;
}

async function verifyDashboardRole(role: string) {
  const response = await fetch(`/api/dashboard/${encodeURIComponent(role)}`, { credentials: 'include' });
  if (response.ok) return;
  const data = await response.json().catch(() => ({})) as { error?: string };
  throw new Error(data.error || 'Vous n’avez pas accès à cet espace.');
}

export async function requestPasswordReset(email: string) {
  await postJson('/api/password_resets', { email });
}

export async function resetPassword(token: string, password: string, password_confirmation: string) {
  await postJson('/api/password_resets', { token, password, password_confirmation }, 'PATCH');
}

export async function verifyEmail(token: string) {
  await postJson('/api/email_verifications', { token });
}

export async function resendVerification(email: string) {
  await postJson('/api/email_verifications/resend', { email });
}

export async function endSession() {
  const token = await csrfToken();
  const response = await fetch('/api/session', {
    method: 'DELETE',
    credentials: 'include',
    headers: { 'X-CSRF-Token': token },
  });
  if (!response.ok) throw new Error('La déconnexion a échoué.');
}

export async function currentSession() {
  const response = await fetch('/api/session', { credentials: 'include' });
  if (!response.ok) return null;
  const data = await response.json() as { user: AuthUser };
  await verifyDashboardRole(data.user.role);
  return data.user;
}
