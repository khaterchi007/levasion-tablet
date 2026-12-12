import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { OrderCard } from '../components/OrderCard';
import { colors } from '../theme';
import { useLayout } from '../useLayout';
import type { Order, OrderStatus } from '../types';

export function OrdersScreen({
  orders,
  onStatus,
}: {
  orders: Order[];
  onStatus: (id: string, s: OrderStatus) => void;
}) {
  const { wide } = useLayout();
  const [now, setNow] = useState(Date.now());
  const [shown, setShown] = useState<ColumnKey>('new');

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(t);
  }, []);

  const columns: { key: ColumnKey; title: string; empty: string; list: Order[] }[] = [
    { key: 'new', title: 'Nouvelles', empty: 'Aucune nouvelle commande', list: orders.filter((o) => o.status === 'new') },
    { key: 'accepted', title: 'En préparation', empty: 'Rien en préparation', list: orders.filter((o) => o.status === 'accepted') },
    { key: 'served', title: 'À encaisser', empty: 'Rien à encaisser', list: orders.filter((o) => o.status === 'served') },
  ];

  const cards = (list: Order[], empty: string) => (
    <>
      {list.length === 0 && <Text style={styles.empty}>{empty}</Text>}
      {list.map((o) => (
        <OrderCard key={o.id} order={o} now={now} onStatus={onStatus} />
      ))}
    </>
  );

  // Paysage : les 3 colonnes côte à côte
  if (wide)
    return (
      <ScrollView contentContainerStyle={[styles.root, styles.rootWide]}>
        {columns.map((c) => (
          <View key={c.key} style={styles.col}>
            <Text style={styles.colTitle}>
              {c.title} <Text style={styles.count}>{c.list.length}</Text>
            </Text>
            {cards(c.list, c.empty)}
          </View>
        ))}
      </ScrollView>
    );

  // Portrait / téléphone : une colonne à la fois, choisie par des onglets avec compteurs
  const current = columns.find((c) => c.key === shown)!;
  return (
    <View style={{ flex: 1 }}>
      <View style={styles.segments}>
        {columns.map((c) => (
          <Pressable key={c.key} onPress={() => setShown(c.key)} style={[styles.segment, shown === c.key && styles.segmentOn]}>
            <Text style={[styles.segmentText, shown === c.key && styles.segmentTextOn]} numberOfLines={1}>
              {c.title}
            </Text>
            <Text style={[styles.segmentCount, c.key === 'new' && c.list.length > 0 && styles.segmentHot]}>{c.list.length}</Text>
          </Pressable>
        ))}
      </View>
      <ScrollView contentContainerStyle={styles.root}>{cards(current.list, current.empty)}</ScrollView>
    </View>
  );
}

type ColumnKey = 'new' | 'accepted' | 'served';

const styles = StyleSheet.create({
  root: { padding: 16 },
  rootWide: { flexDirection: 'row', gap: 16, alignItems: 'flex-start' },
  col: { flex: 1 },
  colTitle: { color: colors.text, fontSize: 22, fontWeight: '700', marginBottom: 12 },
  count: { color: colors.accent },
  empty: { color: colors.muted, fontSize: 16, paddingVertical: 24 },
  segments: { flexDirection: 'row', gap: 8, paddingHorizontal: 16, paddingTop: 12 },
  segment: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.line,
  },
  segmentOn: { backgroundColor: colors.surface2, borderColor: colors.accent },
  segmentText: { color: colors.muted, fontSize: 15, flexShrink: 1 },
  segmentTextOn: { color: colors.text, fontWeight: '700' },
  segmentCount: { color: colors.accent, fontWeight: '700', fontSize: 15 },
  segmentHot: { color: colors.accentInk, backgroundColor: colors.accent, borderRadius: 999, paddingHorizontal: 7, overflow: 'hidden' },
});
