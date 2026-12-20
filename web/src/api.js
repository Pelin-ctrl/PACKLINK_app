const HEADERS = { 'X-Requested-With': 'packlink', 'Content-Type': 'application/json', Accept: 'application/json' };

export class ApiError extends Error {
  constructor(status, code) { super(code || String(status)); this.status = status; this.code = code; }
}

export async function call(method, url, body) {
  const res = await fetch(url, { method, headers: HEADERS, credentials: 'same-origin', body: body ? JSON.stringify(body) : undefined });
  let data = null;
  try { data = await res.json(); } catch (e) { }
  if (!res.ok) throw new ApiError(res.status, data && data.error);
  return data;
}

export const get = (url) => call('GET', url);
