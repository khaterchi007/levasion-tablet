import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, RefreshControl, SectionList, StyleSheet, Switch, Text, View } from 'react-native';
import { api, ApiError } from '../api';
import { colors } from '../theme';
import { euros, type Category } from '../types';

/** Activer / désactiver les articles (rupture de stock) — visible immédiatement côté clients. */
export function MenuScreen({ token, onUnauthorized }: { token: string; onUnauthorized: () => void }) {
  const [categories, setCategories] = useState<Category[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fail = useCallback(
    (e: unknown) => (e instanceof ApiError && e.status === 401 ? onUnauthorized() : setError((e as Error).message)),
    [onUnauthorized],
  );

  const load = useCallback(() => {
    setLoading(true);
    api
      .menu(token)
      .then((c) => (setCategories(c), setError(null)), fail)
      .finally(() => setLoading(false));
  }, [token, fail]);

  useEffect(load, [load]);

  const toggle = async (id: string, available: boolean) => {
    setCategories((cs) =>
      cs?.map((c) => ({ ...c, items: c.items.map((i) => (i.id === id ? { ...i, available } : i)) })) ?? null,
    );
    try {
      await api.setAvailable(token, id, available);
    } catch (e) {
      fail(e);
      load();
    }
  };

  if (!categories) {
    return (
      <View style={styles.center}>
        {error ? <Text style={styles.error}>{error}</Text> : <ActivityIndicator color={colors.accent} />}
      </View>
    );
  }

  return (
    <SectionList
      contentContainerStyle={styles.root}
      sections={categories.map((c) => ({ title: c.name, data: c.items }))}
      keyExtractor={(i) => i.id}
      refreshControl={<RefreshControl refreshing={loading} onRefresh={load} tintColor={colors.accent} />}
      renderSectionHeader={({ section }) => <Text style={styles.section}>{section.title}</Text>}
      renderItem={({ item }) => (
        <View style={styles.row}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.name, !item.available && styles.off]}>{item.name}</Text>
            <Text style={styles.price}>{euros(item.priceCents)}</Text>
          </View>
          <Text style={[styles.state, { color: item.available ? colors.ok : colors.warn }]}>
            {item.available ? 'Disponible' : 'Épuisé'}
          </Text>
          <Switch
            value={item.available}
            onValueChange={(v) => toggle(item.id, v)}
            trackColor={{ true: colors.ok, false: colors.line }}
          />
        </View>
      )}
      ListHeaderComponent={error ? <Text style={styles.error}>{error}</Text> : undefined}
    />
  );
}

const styles = StyleSheet.create({
  root: { padding: 16, paddingBottom: 48 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  section: { color: colors.accent, fontSize: 20, fontWeight: '700', marginTop: 18, marginBottom: 8 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 14,
    marginBottom: 8,
  },
  name: { color: colors.text, fontSize: 18 },
  off: { color: colors.muted, textDecorationLine: 'line-through' },
  price: { color: colors.muted, marginTop: 2 },
  state: { fontSize: 14, fontWeight: '600' },
  error: { color: colors.warn, padding: 8 },
});
