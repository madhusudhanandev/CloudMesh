import type { ReactNode } from 'react';

export function PageHeading({
    eyebrow,
    title,
    desc,
    action,
}: {
    eyebrow: string;
    title: string;
    desc: string;
    action?: ReactNode;
}) {
    return (
        <div className="page-heading">
            <div>
                <div className="eyebrow">{eyebrow}</div>
                <h1>{title}</h1>
                <p>{desc}</p>
            </div>
            {action && <div>{action}</div>}
        </div>
    );
}