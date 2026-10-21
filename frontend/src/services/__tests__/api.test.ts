import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError, api, setAccessToken } from '../api';

afterEach(() => { vi.unstubAllGlobals(); setAccessToken(null); });

describe('CloudMesh API client', () => {
    it('uses same-origin /api paths and attaches the in-memory bearer token', async () => {
        const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify([{ id: 1, name: 'Router', category: 'Network', price: 25, quantity: 4 }]), { status: 200 }));
        vi.stubGlobal('fetch', fetchMock);
        setAccessToken('session-token');
        const result = await api.inventory();
        expect(result).toHaveLength(1);
        expect(fetchMock.mock.calls[0][0]).toBe('/api/inventory');
        expect(new Headers((fetchMock.mock.calls[0][1] as RequestInit).headers).get('Authorization')).toBe('Bearer session-token');
    });

    it('surfaces backend validation details for HTTP 422', async () => {
        vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({ detail: [{ msg: 'price must be greater than zero' }] }), { status: 422 })));
        try { await api.create({ name: 'Cable', category: 'Network', price: 0, quantity: 1 }); throw new Error('expected request to fail'); } catch (error) { expect(error).toBeInstanceOf(ApiError); expect(error).toMatchObject({ status: 422 }); expect((error as Error).message).toBe('price must be greater than zero'); }
    });

    it('clears the token and signals the app on an expired 401', async () => {
        const dispatch = vi.fn();
        vi.stubGlobal('window', { dispatchEvent: dispatch });
        const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ detail: 'Invalid or expired token' }), { status: 401 }));
        vi.stubGlobal('fetch', fetchMock);
        setAccessToken('expired');
        try { await api.inventory(); } catch (error) { expect(error).toBeInstanceOf(ApiError); }
        expect(dispatch).toHaveBeenCalledWith(expect.objectContaining({ type: 'cloudmesh:unauthorized' }));
        expect(new Headers((fetchMock.mock.calls[0][1] as RequestInit).headers).get('Authorization')).toBe('Bearer expired');
    });
});
