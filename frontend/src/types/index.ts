export interface InventoryItem { id: number; name: string; category: string; price: number; quantity: number }
export type InventoryInput = Omit<InventoryItem, 'id'>;
export type UserRole = 'user' | 'admin';
export interface User { id: number; username: string; email: string; role: UserRole }
export interface AdminOperationsResponse { status: 'authorized'; message: string }
