import type { AdminOperationsResponse, InventoryInput, InventoryItem, User } from '../types';
const base = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, '') || '/api';
let accessToken: string | null = null;
export const setAccessToken = (token: string | null) => { accessToken = token; };
export class ApiError extends Error { constructor(message: string, public status?: number) { super(message); } }
async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const controller = new AbortController(); const timer = setTimeout(() => controller.abort(), 12000);
  const headers = new Headers(init.headers); headers.set('Accept','application/json');
  if (init.body) headers.set('Content-Type','application/json');
  if (accessToken) headers.set('Authorization', `Bearer ${accessToken}`);
  try {
    const response = await fetch(`${base}${path}`, { ...init, headers, signal: controller.signal });
    if (!response.ok) {
      let message = `Request failed (${response.status})`;
      try { const body = await response.json(); message = typeof body.detail === 'string' ? body.detail : Array.isArray(body.detail) ? body.detail.map((x: {msg:string}) => x.msg).join(', ') : message; } catch { /* response had no JSON body */ }
      if (response.status === 401) { setAccessToken(null); window.dispatchEvent(new Event('cloudmesh:unauthorized')); }
      if (response.status === 403) message = 'You do not have permission to do that.';
      if (response.status === 404) message = 'The requested record was not found.';
      if (response.status >= 500) message = 'The API encountered an error. Please try again.';
      throw new ApiError(message, response.status);
    }
    if (response.status === 204) return undefined as T;
    return await response.json() as T;
  } catch (e) { if (e instanceof ApiError) throw e; throw new ApiError(e instanceof Error && e.name === 'AbortError' ? 'The request timed out. Try again.' : 'Could not connect to the CloudMesh API. Check that the backend is running.'); }
  finally { clearTimeout(timer); }
}
export const api = {
  health: () => request<{status:string}>('/health'),
  me: () => request<User>('/me'),
  operations: () => request<AdminOperationsResponse>('/admin/operations'),
  register: (body: {username:string;email:string;password:string}) => request<User>('/register',{method:'POST',body:JSON.stringify(body)}),
  login: (body: {username:string;password:string}) => request<{message:string;otp_token:string}>('/login',{method:'POST',body:JSON.stringify(body)}),
  verifyOtp: (body: {otp_token:string;otp_code:string}) => request<{access_token:string;token_type:string}>('/verify-otp',{method:'POST',body:JSON.stringify(body)}),
  inventory: () => request<InventoryItem[]>('/inventory'),
  item: (id:number) => request<InventoryItem>(`/inventory/${id}`),
  create: (body:InventoryInput) => request<InventoryItem>('/inventory',{method:'POST',body:JSON.stringify(body)}),
  update: (id:number,body:InventoryInput) => request<InventoryItem>(`/inventory/${id}`,{method:'PUT',body:JSON.stringify(body)}),
  remove: (id:number) => request<void>(`/inventory/${id}`,{method:'DELETE'}),
};
