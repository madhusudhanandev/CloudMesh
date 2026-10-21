import { createContext, useContext } from 'react';
import type { User } from '../types';

interface Auth {
    user: User | null;
    pending: { token: string; username: string } | null;
    setPending: (p: { token: string; username: string } | null) => void;
    loginUser: (u: User, token: string) => void;
    logout: () => void;
}

export const AuthContext = createContext<Auth>({
    user: null,
    pending: null,
    setPending: () => { },
    loginUser: () => { },
    logout: () => { },
});

export const useAuth = () => useContext(AuthContext);