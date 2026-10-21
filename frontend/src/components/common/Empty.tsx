import { Boxes } from 'lucide-react';

export function Empty({ message }: { message: string }) {
    return (
        <div className="empty-state">
            <span className="empty-icon">
                <Boxes size={21} />
            </span>
            <p>{message}</p>
        </div>
    );
}