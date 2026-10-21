import { RefreshCw } from 'lucide-react';

export function ChartSkeleton() {
    return (
        <div className="loading-state">
            <RefreshCw className="spin" size={18} /> Loading inventory…
        </div>
    );
}