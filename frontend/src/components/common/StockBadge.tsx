import { threshold } from '../../utils/formatters';

export function StockBadge({ quantity }: { quantity: number }) {
    return (
        <span className={`stock-badge ${quantity === 0 ? 'out' : quantity <= threshold ? 'low' : 'good'}`}>
            <i />
            {quantity === 0 ? 'Out of stock' : quantity <= threshold ? 'Low stock' : 'In stock'}
        </span>
    );
}