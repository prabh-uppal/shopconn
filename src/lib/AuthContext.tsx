import React, { createContext, useContext, useState } from 'react';

export interface AppUser {
  uid: string;
  displayName: string;
  email: string;
  photoURL: string;
  isLocalGuest?: boolean;
}

interface AuthContextType {
  user: AppUser | null;
  loading: boolean;
  signIn: () => Promise<void>;
  signInAnonymouslyUser: () => Promise<void>;
  logout: () => Promise<void>;
  authError: string | null;
  setAuthError: (error: string | null) => void;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signUpWithEmail: (email: string, password: string, displayName: string) => Promise<void>;
}

const STORAGE_KEY = 'shopconn_user';

function loadUser(): AppUser | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function saveUser(user: AppUser | null) {
  if (user) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
  } else {
    localStorage.removeItem(STORAGE_KEY);
  }
}

// Simple in-memory "accounts" store (persisted to localStorage)
const ACCOUNTS_KEY = 'shopconn_accounts';
function loadAccounts(): Record<string, { password: string; user: AppUser }> {
  try {
    const raw = localStorage.getItem(ACCOUNTS_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}
function saveAccounts(accounts: Record<string, { password: string; user: AppUser }>) {
  localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AppUser | null>(loadUser);
  const [loading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const signIn = async () => {
    // No Google OAuth without Firebase — prompt email sign-in instead
    setAuthError('Google Sign-In is not available. Please use email/password.');
  };

  const signInAnonymouslyUser = async () => {
    const uid = 'guest_' + Math.random().toString(36).slice(2, 11);
    const guest: AppUser = {
      uid,
      displayName: `Guest_${uid.slice(6)}`,
      email: `guest_${uid.slice(6)}@shopconn.local`,
      photoURL: '',
      isLocalGuest: true,
    };
    saveUser(guest);
    setUser(guest);
  };

  const logout = async () => {
    saveUser(null);
    setUser(null);
    setAuthError(null);
  };

  const signInWithEmail = async (email: string, password: string) => {
    setAuthError(null);
    const accounts = loadAccounts();
    const entry = accounts[email.toLowerCase()];
    if (!entry || entry.password !== password) {
      const err = 'Invalid email or password.';
      setAuthError(err);
      throw new Error(err);
    }
    saveUser(entry.user);
    setUser(entry.user);
  };

  const signUpWithEmail = async (email: string, password: string, displayName: string) => {
    setAuthError(null);
    const accounts = loadAccounts();
    const key = email.toLowerCase();
    if (accounts[key]) {
      const err = 'An account with this email already exists.';
      setAuthError(err);
      throw new Error(err);
    }
    const uid = 'user_' + Math.random().toString(36).slice(2, 11);
    const newUser: AppUser = { uid, displayName, email, photoURL: '' };
    accounts[key] = { password, user: newUser };
    saveAccounts(accounts);
    saveUser(newUser);
    setUser(newUser);
  };

  return (
    <AuthContext.Provider value={{
      user,
      loading,
      signIn,
      signInAnonymouslyUser,
      logout,
      authError,
      setAuthError,
      signInWithEmail,
      signUpWithEmail,
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
