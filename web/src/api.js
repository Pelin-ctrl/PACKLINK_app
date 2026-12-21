const HEADERS = { 'X-Requested-With': 'packlink', 'Content-Type': 'application/json', Accept: 'application/json' };

export const BASE = __BASE__;
export const READ_ONLY = __STATIC__;

export const rebase = (html) => html.replace(/(href|src)="\/(?!\/)/g, `$1="${BASE}`);

export const routePath = () => {
  const path = window.location.pathname;
  return path.startsWith(BASE) ? `/${path.slice(BASE.length)}` : path;
};

export class ApiError extends Error {
  constructor(status, code) { super(code || String(status)); this.status = status; this.code = code; }
}

const resolve = (url) => {
  if (!READ_ONLY) return url;
  const clean = url.replace(/^\/api\//, '');
  return `${BASE}api/${clean}.json`;
};

export async function call(method, url, body) {
  const res = await fetch(resolve(url), { method, headers: HEADERS, credentials: 'same-origin', body: body ? JSON.stringify(body) : undefined });
  let data = null;
  try { data = await res.json(); } catch (e) { }
  if (!res.ok) throw new ApiError(res.status, data && data.error);
  return data;
}

export const get = (url) => call('GET', url);
