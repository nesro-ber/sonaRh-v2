export const LARAVEL_BASE_URL = 'http://localhost:8000';

export const TOKEN_KEY = 'portail_rh_token';

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string): void {
  localStorage.setItem(TOKEN_KEY, token);
}

export function removeToken(): void {
  localStorage.removeItem(TOKEN_KEY);
}

export async function laravelRequest(
  method: string,
  path: string,
  data?: unknown,
): Promise<Response> {
  const token = getToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
    'ngrok-skip-browser-warning': 'true',
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  const res = await fetch(`${LARAVEL_BASE_URL}${path}`, {
    method,
    headers,
    body: data ? JSON.stringify(data) : undefined,
  });
  return res;
}

export async function laravelFormDataRequest(
  method: string,
  path: string,
  formData: FormData,
): Promise<Response> {
  const token = getToken();
  const headers: Record<string, string> = {
    'Accept': 'application/json',
    'ngrok-skip-browser-warning': 'true',
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  const res = await fetch(`${LARAVEL_BASE_URL}${path}`, {
    method,
    headers,
    body: formData,
  });
  return res;
}
