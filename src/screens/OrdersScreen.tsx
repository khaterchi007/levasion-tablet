import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { OrderCard } from '../components/OrderCard';
import { colors } from '../theme';
import type { Order, OrderStatus } from '../types';

export function OrdersScreen({
  orders,
  onStatus,
}: {
  orders: Order[];
  onStatus: (id: string, s: OrderStatus) => void;
}) {
  const { width } = useWindowDimensions();
  const wide = width >= 760;
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(t);
  }, []);

  const fresh = orders.filter((o) => o.status === 'new');
  const inProgress = orders.filter((o) => o.status === 'accepted');
  const toPay = orders.filter((o) => o.status === 'served');

  const column = (title: string, list: Order[], empty: string) => (
    <View style={wide ? styles.col : undefined}>
      <Text style={styles.colTitle}>
        {title} <Text style={styles.count}>{list.length}</Text>
      </Text>
      {list.length === 0 && <Text style={styles.empty}>{empty}</Text>}
      {list.map((o) => (
        <OrderCard key={o.id} order={o} now={now} onStatus={onStatus} />
      ))}
    </View>
  );

  return (
    <ScrollView contentContainerStyle={[styles.root, wide && styles.rootWide]}>
      {column('Nouvelles', fresh, 'Aucune nouvelle commande')}
      {column('En préparation', inProgress, 'Rien en préparation')}
      {column('À encaisser', toPay, 'Rien à encaisser')}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { padding: 16 },
  rootWide: { flexDirection: 'row', gap: 16, alignItems: 'flex-start' },
  col: { flex: 1 },
  colTitle: { color: colors.text, fontSize: 22, fontWeight: '700', marginBottom: 12 },
  count: { color: colors.accent },
  empty: { color: colors.muted, fontSize: 16, paddingVertical: 24 },
});
