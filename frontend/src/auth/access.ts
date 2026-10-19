import type { User } from '../types';

/** Only identity returned by the authenticated backend can expose Operations. */
export function canAccessOperations(user: User | null): boolean {
  return user?.role === 'admin';
}
