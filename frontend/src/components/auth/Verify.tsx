// OTP Feature 
/*
import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';
import { AuthFrame } from '../common/AuthFrame';
import { Brand } from '../common/Brand';
import { Field } from '../common/Field';

export function Verify() {
    const nav = useNavigate();
    const auth = useAuth();
    const [code, setCode] = useState('');
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);
    const username = auth.pending?.username || 'your account';

    async function submit(e: FormEvent) {
        e.preventDefault();
        const token = auth.pending?.token;
        if (!token) {
            setError('Your sign-in session expired. Start again.');
            return;
        }
        setBusy(true);
        try {
            const r = await api.verifyOtp({ otp_token: token, otp_code: code });
            auth.setPending(null);
            auth.loginUser({ id: 0, username, email: '' }, r.access_token);
            nav('/');
        } catch (e) {
            setError(e instanceof Error ? e.message : 'Could not verify code');
        } finally {
            setBusy(false);
        }
    }

    return (
        <AuthFrame>
            <div className="auth-form-wrap">
                <div className="mobile-brand">
                    <Brand />
                </div>
                <div className="step-icon">
                    <ShieldCheck />
                </div>
                <div className="eyebrow">TWO-STEP VERIFICATION</div>
                <h2>Check your OTP</h2>
                <p className="muted">
                    Password verified for <b>{username}</b>. Enter the six-digit code to finish signing in.
                </p>
                <div className="alert info">
                    Development OTP: check the FastAPI server console. This backend does not send email or SMS.
                </div>
                {error && <div className="alert error">{error}</div>}
                <form onSubmit={submit}>
                    <Field
                        label="One-time password"
                        value={code}
                        onChange={setCode}
                        placeholder="000000"
                        autoComplete="one-time-code"
                    />
                    <button className="btn primary full" disabled={busy}>
                        {busy ? 'Verifying…' : 'Verify and sign in'} <span>→</span>
                    </button>
                </form>
                <div className="auth-switch">
                    <button className="link-button" onClick={() => nav('/login')}>
                        ← Back to sign in
                    </button>
                </div>
            </div>
        </AuthFrame>
    );
}
*/

export function Verify() {
    return (
        <div style={{ padding: '2rem', textAlign: 'center' }}>
            <p>OTP verification is currently disabled.</p>
            <a href="/login" style={{ color: '#536fdb' }}>Return to login</a>
        </div>
    );
}
