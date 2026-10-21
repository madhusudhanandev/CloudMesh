import { Boxes, ShieldCheck } from 'lucide-react';
import { Brand } from './Brand';

export function AuthFrame({ children }: { children: React.ReactNode }) {
    return (
        <div className="auth-page">
            <div className="auth-art">
                <div className="auth-art-top">
                    <Brand />
                    <span className="secure">
                        <ShieldCheck size={15} /> Secure workspace
                    </span>
                </div>
                <div className="art-copy">
                    <div className="art-orb">
                        <Boxes size={28} />
                    </div>
                    <div className="eyebrow">INVENTORY MANAGEMENT</div>
                    <h1>
                        Every resource.<br />One clear view.
                    </h1>
                    <p>Keep your product inventory accurate and your stock levels clear.</p>
                    <div className="art-stats">
                        <span>
                            <i /> Secure by design
                        </span>
                        <span>
                            <i /> Built for scale
                        </span>
                    </div>
                </div>
                <div className="auth-art-footer">
                    CLOUDMESH <span>•</span> INVENTORY, IN SYNC
                </div>
            </div>
            <div className="auth-content">{children}</div>
        </div>
    );
}