import { useEffect, useState } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthContext } from './context/AuthContext';
import { setAccessToken } from './services/api';
import type { User } from './types';
import { Login } from './components/auth/Login';
import { Register } from './components/auth/Register';
// OTP feature 
// import { Verify } from './components/auth/Verify';
import { Shell } from './components/layout/Shell';

export default function App() {
    const [user, setUser] = useState<User | null>(null);
    const [pending, setPending] = useState<{ token: string; username: string } | null>(null);

    const loginUser = (u: User, t: string) => {
        setAccessToken(t);
        setUser(u);
    };

    const logout = () => {
        setAccessToken(null);
        setUser(null);
        setPending(null);
    };

    useEffect(() => {
        const handle = () => logout();
        window.addEventListener('cloudmesh:unauthorized', handle);
        return () => window.removeEventListener('cloudmesh:unauthorized', handle);
    }, []);

    return (
        <AuthContext.Provider value={{ user, pending, setPending, loginUser, logout }}>
            <Routes>
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />
                {/* OTP feature */}
                {/* <Route path="/verify" element={<Verify />} /> */}
                <Route path="/*" element={user ? <Shell /> : <Navigate to="/login" replace />} />
            </Routes>
        </AuthContext.Provider>
    );
}