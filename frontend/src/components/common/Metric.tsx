import type { ReactNode } from 'react';

export function Metric({
    icon,
    label,
    value,
    caption,
    tone,
}: {
    icon: ReactNode;
    label: string;
    value: ReactNode;
    caption: string;
    tone: string;
}) {
    return (
        <div className="metric-card">
            <div className={`metric-icon ${tone}`}>{icon}</div>
            <div className="metric-label">{label}</div>
            <div className="metric-value">{value}</div>
            <div className="metric-caption">{caption}</div>
        </div>
    );
}