import { Cloud } from 'lucide-react';

export function Brand({ compact = false }: { compact?: boolean }) {
    return (
        <div className="brand">
            <div className="brand-mark">
                <Cloud size={19} />
            </div>
            {!compact && (
                <div>
                    <b>CloudMesh</b>
                    <small>INVENTORY CONTROL</small>
                </div>
            )}
        </div>
    );
}