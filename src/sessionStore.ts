import * as SecureStore from 'expo-secure-store';

// Session chiffrée dans le trousseau Android / iOS
export const sessionStore = {
  get: (key: string) => SecureStore.getItemAsync(key),
  set: (key: string, value: string) => SecureStore.setItemAsync(key, value),
  remove: (key: string) => SecureStore.deleteItemAsync(key),
};
