// Aperçu web (développement) : sessionStorage, effacé à la fermeture de l'onglet
export const sessionStore = {
  get: async (key: string) => sessionStorage.getItem(key),
  set: async (key: string, value: string) => sessionStorage.setItem(key, value),
  remove: async (key: string) => sessionStorage.removeItem(key),
};
