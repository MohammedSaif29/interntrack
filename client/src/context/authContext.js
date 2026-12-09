import { createContext } from 'react';

/** Holds { user, checking, login, register, logout }. Provided by AuthProvider, read with useAuth(). */
export const AuthContext = createContext(null);
