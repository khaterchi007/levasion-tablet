import { useState } from 'react';
import { ActivityIndicator, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useAuth } from '../auth';
import { API_URL } from '../config';
import { colors } from '../theme';

// Aperçu web local uniquement : jeton de session généré par le développeur (voir README).
const DEV_TOKEN = Platform.OS === 'web' && __DEV__ ? process.env.EXPO_PUBLIC_DEV_TOKEN : undefined;

export function LoginScreen() {
  const { signIn, devSignIn } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onPress = async () => {
    setBusy(true);
    setError(null);
    try {
      await signIn();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.root}>
      <Text style={styles.brand}>L'Évasion</Text>
      <Text style={styles.sub}>Espace serveurs</Text>

      <Pressable style={({ pressed }) => [styles.btn, pressed && { opacity: 0.8 }]} onPress={onPress} disabled={busy}>
        {busy ? <ActivityIndicator color={colors.accentInk} /> : <Text style={styles.btnText}>Se connecter avec Google</Text>}
      </Pressable>

      {DEV_TOKEN && (
        <Pressable style={({ pressed }) => [styles.devBtn, pressed && { opacity: 0.8 }]} onPress={() => devSignIn(DEV_TOKEN)}>
          <Text style={styles.devText}>Connexion de développement (aperçu web)</Text>
        </Pressable>
      )}

      {error && <Text style={styles.error}>{error}</Text>}
      <Text style={styles.hint}>Seuls les comptes autorisés par le gérant peuvent accéder aux commandes.</Text>
      <Text style={styles.server}>{API_URL}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center', padding: 24 },
  brand: { color: colors.accent, fontSize: 48, fontFamily: 'serif' },
  sub: { color: colors.muted, letterSpacing: 4, textTransform: 'uppercase', marginBottom: 48 },
  btn: {
    backgroundColor: colors.accent,
    paddingVertical: 18,
    paddingHorizontal: 36,
    borderRadius: 14,
    width: '100%',
    maxWidth: 360,
    alignItems: 'center',
  },
  btnText: { color: colors.accentInk, fontSize: 18, fontWeight: '800' },
  devBtn: { marginTop: 16, paddingVertical: 12, paddingHorizontal: 24, borderRadius: 12, borderWidth: 1, borderColor: colors.accent },
  devText: { color: colors.accent, fontSize: 15 },
  error: { color: colors.warn, marginTop: 20, textAlign: 'center', maxWidth: 480 },
  hint: { color: colors.muted, marginTop: 28, textAlign: 'center', maxWidth: 420 },
  server: { color: colors.line, position: 'absolute', bottom: 24, fontSize: 12 },
});
