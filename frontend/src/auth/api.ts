const API_URL = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

// Log API URL at module load for debugging
console.log('[api.ts] VITE_API_URL is:', API_URL);

async function fetchWithRetry(input: RequestInfo, init?: RequestInit, triedRefresh = false): Promise<Response> {
  const url = API_URL + input;
  console.log('[api.ts] fetch', url, init?.method || 'GET');
  const res = await fetch(url, {
    ...init,
    credentials: 'include'
  });

  if (res.status === 401 && !triedRefresh) {
    // try refresh
    const r = await fetch(API_URL + '/users/refresh-token', { method: 'POST', credentials: 'include' });
    if (r.ok) {
      // retry original
      return fetchWithRetry(input, init, true);
    }
  }
  return res;
}

export async function postJSON(path: string, body: any) {
  const res = await fetchWithRetry(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  return res;
}

export async function getJSON(path: string) {
  const res = await fetchWithRetry(path, { method: 'GET' });
  return res;
}
