import { GoogleSignin, isErrorWithCode, isSuccessResponse, statusCodes } from '@react-native-google-signin/google-signin';
import { GOOGLE_IOS_CLIENT_ID, GOOGLE_WEB_CLIENT_ID } from './config';

GoogleSignin.configure({
  // L'ID token retourné aura pour audience le client "Web" : c'est lui que l'API vérifie.
  webClientId: GOOGLE_WEB_CLIENT_ID,
  iosClientId: GOOGLE_IOS_CLIENT_ID || undefined,
});

/** Ouvre Google Sign-In et retourne l'ID token, ou null si l'utilisateur annule. */
export async function getGoogleIdToken(): Promise<string | null> {
  try {
    await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
    const res = await GoogleSignin.signIn();
    if (!isSuccessResponse(res)) return null;
    if (!res.data.idToken) throw new Error("Google n'a pas renvoyé d'ID token (vérifier GOOGLE_WEB_CLIENT_ID)");
    return res.data.idToken;
  } catch (e) {
    // On déconnecte le compte Google pour pouvoir en choisir un autre au prochain essai
    await GoogleSignin.signOut().catch(() => {});
    if (isErrorWithCode(e) && e.code === statusCodes.IN_PROGRESS) return null;
    throw e;
  }
}

export async function signOutGoogle() {
  await GoogleSignin.signOut().catch(() => {});
}
