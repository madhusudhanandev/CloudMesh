import { describe, expect, it } from 'vitest';
import { canAccessOperations } from './access';
import type { User } from '../types';

const regular: User = { id: 1, username: 'member', email: 'member@example.test', role: 'user' };
const admin: User = { id: 2, username: 'operator', email: 'operator@example.test', role: 'admin' };

describe('Operations access', () => {
  it('does not grant access before the backend identity is loaded', () => {
    expect(canAccessOperations(null)).toBe(false);
  });

  it('keeps regular accounts out and allows an authoritative admin identity', () => {
    expect(canAccessOperations(regular)).toBe(false);
    expect(canAccessOperations(admin)).toBe(true);
  });
});
