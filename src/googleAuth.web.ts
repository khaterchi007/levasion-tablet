// Mode web = aperçu de développement uniquement : pas de Google Sign-In natif.
export async function getGoogleIdToken(): Promise<string | null> {
  throw new Error('Connexion Google indisponible en aperçu web : utilisez la connexion de développement.');
}

export async function signOutGoogle() {}
