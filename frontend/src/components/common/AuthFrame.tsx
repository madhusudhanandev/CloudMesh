import { Brand } from './Brand';

export function AuthFrame({ children }: { children: React.ReactNode }) {
    return (
        <div className="auth-page">
            <div className="auth-art">
                <div className="auth-art-top">
                    <Brand />
                </div>
                <div className="art-copy">
                    <div className="eyebrow">INVENTORY MANAGEMENT</div>
                    <h1>
                        Every resource.<br />One clear view.
                    </h1>
                    <p>Keep your product inventory accurate and your stock levels clear.</p>
                </div>
            </div>
            <div className="auth-content">{children}</div>
        </div>
    );
}