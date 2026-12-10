import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { api } from './api';
import { getGoogleIdToken, signOutGoogle } from './googleAuth';
import { sessionStore } from './sessionStore';
import type { Session } from './types';

const STORE_KEY = 'levasion.session';

type AuthState = {
  session: Session | null;
  ready: boolean;
  signIn: () => Promise<void>;
  /** Aperçu web en développement uniquement : session fournie directement (EXPO_PUBLIC_DEV_TOKEN). */
  devSignIn: (token: string) => Promise<void>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    sessionStore.get(STORE_KEY)
      .then((raw) => raw && setSession(JSON.parse(raw)))
      .catch(() => {})
      .finally(() => setReady(true));
  }, []);

  const save = useCallback(async (s: Session) => {
    await sessionStore.set(STORE_KEY, JSON.stringify(s));
    setSession(s);
  }, []);

  const signIn = useCallback(async () => {
    const idToken = await getGoogleIdToken();
    if (!idToken) return; // annulé par l'utilisateur
    await save(await api.loginWithGoogle(idToken));
  }, [save]);

  const devSignIn = useCallback(
    async (token: string) => {
      if (!__DEV__) throw new Error('Connexion de développement désactivée');
      await save({ token, user: { email: 'dev@example.com', name: 'Dev local', picture: null } });
    },
    [save],
  );

  const signOut = useCallback(async () => {
    await sessionStore.remove(STORE_KEY).catch(() => {});
    await signOutGoogle();
    setSession(null);
  }, []);

  return (
    <AuthContext.Provider value={{ session, ready, signIn, devSignIn, signOut }}>{children}</AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth hors AuthProvider');
  return ctx;
}
