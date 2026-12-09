import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import * as SecureStore from 'expo-secure-store';
import { GoogleSignin, isErrorWithCode, isSuccessResponse, statusCodes } from '@react-native-google-signin/google-signin';
import { api } from './api';
import { GOOGLE_IOS_CLIENT_ID, GOOGLE_WEB_CLIENT_ID } from './config';
import type { Session } from './types';

const STORE_KEY = 'levasion.session';

type AuthState = {
  session: Session | null;
  ready: boolean;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthState | null>(null);

GoogleSignin.configure({
  // L'ID token retourné aura pour audience le client "Web" : c'est lui que l'API vérifie.
  webClientId: GOOGLE_WEB_CLIENT_ID,
  iosClientId: GOOGLE_IOS_CLIENT_ID || undefined,
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    SecureStore.getItemAsync(STORE_KEY)
      .then((raw) => raw && setSession(JSON.parse(raw)))
      .catch(() => {})
      .finally(() => setReady(true));
  }, []);

  const signIn = useCallback(async () => {
    try {
      await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
      const res = await GoogleSignin.signIn();
      if (!isSuccessResponse(res)) return; // annulé par l'utilisateur
      const idToken = res.data.idToken;
      if (!idToken) throw new Error("Google n'a pas renvoyé d'ID token (vérifier GOOGLE_WEB_CLIENT_ID)");
      const s = await api.loginWithGoogle(idToken);
      await SecureStore.setItemAsync(STORE_KEY, JSON.stringify(s));
      setSession(s);
    } catch (e) {
      // On déconnecte le compte Google pour pouvoir en choisir un autre au prochain essai
      await GoogleSignin.signOut().catch(() => {});
      if (isErrorWithCode(e) && e.code === statusCodes.IN_PROGRESS) return;
      throw e;
    }
  }, []);

  const signOut = useCallback(async () => {
    await SecureStore.deleteItemAsync(STORE_KEY).catch(() => {});
    await GoogleSignin.signOut().catch(() => {});
    setSession(null);
  }, []);

  return <AuthContext.Provider value={{ session, ready, signIn, signOut }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth hors AuthProvider');
  return ctx;
}
