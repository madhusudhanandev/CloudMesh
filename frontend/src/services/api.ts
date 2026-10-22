import type { InventoryInput, InventoryItem, User } from '../types';

const base = import.meta.env.VITE_API_BASE_URL?.replace(/\/$/, '') || '/api';
let token: string | null = null;
export const setAccessToken = (t: string | null) => { token = t; };

export class ApiError extends Error {
    constructor(message: string, public status?: number) { super(message); }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);
    const headers = new Headers(init.headers);
    headers.set('Accept', 'application/json');
    if (init.body) headers.set('Content-Type', 'application/json');
    if (token) headers.set('Authorization', `Bearer ${token}`);

    try {
        const res = await fetch(`${base}${path}`, { ...init, headers, signal: controller.signal });
        if (!res.ok) {
            let msg = `Request failed (${res.status})`;
            try {
                const b = await res.json();
                msg = typeof b.detail === 'string' ? b.detail : Array.isArray(b.detail) ? b.detail.map((x: { msg: string }) => x.msg).join(', ') : msg;
            } catch { }
            if (res.status === 401) { token = null; window.dispatchEvent(new Event('cloudmesh:unauthorized')); }
            if (res.status === 403) msg = 'You do not have permission to do that.';
            if (res.status === 404) msg = 'The requested record was not found.';
            if (res.status >= 500) msg = 'The API encountered an error. Please try again.';
            throw new ApiError(msg, res.status);
        }
        return res.status === 204 ? (undefined as T) : await res.json();
    } catch (e) {
        if (e instanceof ApiError) throw e;
        throw new ApiError(e instanceof Error && e.name === 'AbortError' ? 'The request timed out. Try again.' : 'Could not connect to the API.');
    } finally {
        clearTimeout(timer);
    }
}

export const api = {
    health: () => request<{ status: string }>('/health'),
    register: (body: { username: string; email: string; password: string }) => request<User>('/register', { method: 'POST', body: JSON.stringify(body) }),
    login: (body: { username: string; password: string }) => request<{ message: string; access_token?: string; token_type?: string; otp_token?: string }>('/login', { method: 'POST', body: JSON.stringify(body) }),
    // OTP feature
    // verifyOtp: (body: { otp_token: string; otp_code: string }) => request<{ access_token: string; token_type: string }>('/verify-otp', { method: 'POST', body: JSON.stringify(body) }),
    inventory: () => request<InventoryItem[]>('/inventory'),
    item: (id: number) => request<InventoryItem>(`/inventory/${id}`),
    create: (body: InventoryInput) => request<InventoryItem>('/inventory', { method: 'POST', body: JSON.stringify(body) }),
    update: (id: number, body: InventoryInput) => request<InventoryItem>(`/inventory/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
    remove: (id: number) => request<void>(`/inventory/${id}`, { method: 'DELETE' }),
};
