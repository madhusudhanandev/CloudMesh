import { useState, type FormEvent } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';
import { AuthFrame } from '../common/AuthFrame';
import { Brand } from '../common/Brand';
import { Field } from '../common/Field';

export function Login() {
    const nav = useNavigate();
    const auth = useAuth();
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);

    async function submit(e: FormEvent) {
        e.preventDefault();
        setBusy(true);
        setError('');
        try {
            const r = await api.login({ username, password });
            auth.setPending({ token: r.otp_token, username });
            nav('/verify');
        } catch (e) {
            setError(e instanceof Error ? e.message : 'Login failed');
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
                <div className="eyebrow">WELCOME BACK</div>
                <h2>Sign in to CloudMesh</h2>
                <p className="muted">Enter your account details to continue.</p>
                {error && <div className="alert error">{error}</div>}
                <form onSubmit={submit}>
                    <Field
                        label="Username"
                        value={username}
                        onChange={setUsername}
                        placeholder="Your username"
                        autoComplete="username"
                    />
                    <Field
                        label="Password"
                        type="password"
                        value={password}
                        onChange={setPassword}
                        placeholder="Your password"
                        autoComplete="current-password"
                    />
                    <button className="btn primary full" disabled={busy}>
                        {busy ? 'Checking…' : 'Continue'} <span>→</span>
                    </button>
                </form>
                <div className="auth-switch">
                    New to CloudMesh? <Link to="/register">Create an account</Link>
                </div>
                <div className="auth-footnote">
                    <ShieldCheck size={15} /> Your credentials are sent securely to the CloudMesh API.
                </div>
            </div>
        </AuthFrame>
    );
}