export const threshold = Number(import.meta.env.VITE_LOW_STOCK_THRESHOLD) || 10;
export const money = (v: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(v);