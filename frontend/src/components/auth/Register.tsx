import { useState, type FormEvent } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { api } from '../../services/api';
import { AuthFrame } from '../common/AuthFrame';
import { Brand } from '../common/Brand';
import { Field } from '../common/Field';

export function Register() {
    const nav = useNavigate();
    const [username, setU] = useState('');
    const [email, setE] = useState('');
    const [password, setP] = useState('');
    const [error, setError] = useState('');
    const [ok, setOk] = useState('');
    const [busy, setBusy] = useState(false);

    async function submit(e: FormEvent) {
        e.preventDefault();
        if (password.length < 6) {
            setError('Use at least 6 characters for your password.');
            return;
        }
        setBusy(true);
        setError('');
        try {
            await api.register({ username, email, password });
            setOk('Account created. You can now sign in.');
            setTimeout(() => nav('/login'), 900);
        } catch (e) {
            setError(e instanceof Error ? e.message : 'Registration failed');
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
                <div className="eyebrow">GET STARTED</div>
                <h2>Create your account</h2>
                <p className="muted">Set up access to your inventory workspace.</p>
                {error && <div className="alert error">{error}</div>}
                {ok && <div className="alert success">{ok}</div>}
                <form onSubmit={submit}>
                    <Field
                        label="Username"
                        value={username}
                        onChange={setU}
                        placeholder="Choose a username"
                        autoComplete="username"
                    />
                    <Field
                        label="Email address"
                        type="email"
                        value={email}
                        onChange={setE}
                        placeholder="you@company.com"
                        autoComplete="email"
                    />
                    <Field
                        label="Password"
                        type="password"
                        value={password}
                        onChange={setP}
                        placeholder="At least 6 characters"
                        autoComplete="new-password"
                    />
                    <button className="btn primary full" disabled={busy}>
                        {busy ? 'Creating account…' : 'Create account'} <span>→</span>
                    </button>
                </form>
                <div className="auth-switch">
                    Already registered? <Link to="/login">Sign in</Link>
                </div>
            </div>
        </AuthFrame>
    );
}