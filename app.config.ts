import type { ExpoConfig } from 'expo/config';

/**
 * Valeurs injectées au build (eas.json > build.<profil>.env, ou variables EAS).
 * Les identifiants OAuth Google ne sont PAS des secrets : ils peuvent être commités.
 */
const API_URL = process.env.EXPO_PUBLIC_API_URL ?? 'https://levasion-bar.com';
const GOOGLE_WEB_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID ?? '';
const GOOGLE_IOS_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID ?? '';

// Schéma d'URL iOS requis par Google Sign-In = client iOS "inversé"
const iosUrlScheme = GOOGLE_IOS_CLIENT_ID
  ? `com.googleusercontent.apps.${GOOGLE_IOS_CLIENT_ID.replace('.apps.googleusercontent.com', '')}`
  : 'com.googleusercontent.apps.placeholder';

const config: ExpoConfig = {
  name: "L'Évasion Staff",
  slug: 'levasion-tablet',
  owner: 'ebar0081',
  version: '1.0.0',
  orientation: 'default',
  icon: './assets/icon.png',
  userInterfaceStyle: 'dark',
  backgroundColor: '#14110f',
  ios: {
    supportsTablet: true,
    bundleIdentifier: 'com.levasionbar.staff',
  },
  android: {
    package: 'com.levasionbar.staff',
    adaptiveIcon: {
      backgroundColor: '#14110f',
      foregroundImage: './assets/android-icon-foreground.png',
      backgroundImage: './assets/android-icon-background.png',
      monochromeImage: './assets/android-icon-monochrome.png',
    },
    predictiveBackGestureEnabled: false,
  },
  // EAS Update : mises à jour du code JS « over the air » (eas update --channel preview|production)
  // sans réinstaller l'APK. Une mise à jour ne s'applique qu'aux APK de même version (runtimeVersion).
  updates: { url: 'https://u.expo.dev/ca1db44a-571a-445c-b18f-2ada6492799b' },
  runtimeVersion: { policy: 'appVersion' },
  plugins: [
    'expo-secure-store',
    'expo-audio',
    ['@react-native-google-signin/google-signin', { iosUrlScheme }],
  ],
  extra: {
    apiUrl: API_URL,
    googleWebClientId: GOOGLE_WEB_CLIENT_ID,
    googleIosClientId: GOOGLE_IOS_CLIENT_ID,
    // Projet EAS @ebar0081/levasion-tablet (créé par `eas init`)
    eas: { projectId: 'ca1db44a-571a-445c-b18f-2ada6492799b' },
  },
};

export default config;
