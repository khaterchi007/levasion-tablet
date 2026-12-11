import { Pressable, StyleSheet, Text, View } from 'react-native';
import { confirm } from '../confirm';
import { colors } from '../theme';
import { euros, type Order, type OrderStatus } from '../types';

function minutesAgo(iso: string, now: number) {
  const m = Math.max(0, Math.floor((now - new Date(iso).getTime()) / 60000));
  return m === 0 ? "à l'instant" : `il y a ${m} min`;
}

export function OrderCard({
  order,
  now,
  onStatus,
}: {
  order: Order;
  now: number;
  onStatus: (id: string, s: OrderStatus) => void;
}) {
  const isNew = order.status === 'new';
  const waiting = (now - new Date(order.createdAt).getTime()) / 60000;

  const pay = async () => {
    if (await confirm(`Table ${order.table} : ${euros(order.totalCents)} encaissés ?`, 'Payée'))
      onStatus(order.id, 'paid');
  };

  const cancel = async () => {
    if (await confirm(`Annuler la commande de la table ${order.table} ?`, 'Annuler la commande'))
      onStatus(order.id, 'cancelled');
  };

  return (
    <View style={[styles.card, isNew && styles.cardNew, isNew && waiting > 5 && styles.cardLate]}>
      <View style={styles.head}>
        <Text style={styles.table}>Table {order.table}</Text>
        <Text style={[styles.time, waiting > 5 && { color: colors.warn }]}>{minutesAgo(order.createdAt, now)}</Text>
      </View>

      {order.lines.map((l, i) => (
        <View key={i} style={styles.line}>
          <Text style={styles.qty}>{l.qty}×</Text>
          <View style={{ flex: 1 }}>
            <Text style={styles.item}>{l.name}</Text>
            {!!l.note && <Text style={styles.note}>→ {l.note}</Text>}
          </View>
        </View>
      ))}

      {!!order.note && <Text style={styles.orderNote}>« {order.note} »</Text>}

      <View style={styles.foot}>
        <Text style={styles.total}>{euros(order.totalCents)}</Text>
        {order.handledBy && <Text style={styles.by}>{order.handledBy.split('@')[0]}</Text>}
      </View>

      <View style={styles.actions}>
        <Pressable onPress={cancel} style={({ pressed }) => [styles.btn, styles.btnGhost, pressed && styles.pressed]}>
          <Text style={styles.btnGhostText}>Annuler</Text>
        </Pressable>
        {order.status === 'new' && (
          <Pressable
            onPress={() => onStatus(order.id, 'accepted')}
            style={({ pressed }) => [styles.btn, styles.btnMain, pressed && styles.pressed]}
          >
            <Text style={styles.btnMainText}>Accepter</Text>
          </Pressable>
        )}
        {order.status === 'accepted' && (
          <Pressable
            onPress={() => onStatus(order.id, 'served')}
            style={({ pressed }) => [styles.btn, styles.btnOk, pressed && styles.pressed]}
          >
            <Text style={styles.btnMainText}>Servie ✓</Text>
          </Pressable>
        )}
        {order.status === 'served' && (
          <Pressable onPress={pay} style={({ pressed }) => [styles.btn, styles.btnPay, pressed && styles.pressed]}>
            <Text style={styles.btnMainText}>Payée · {euros(order.totalCents)}</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 16,
    marginBottom: 12,
  },
  cardNew: { borderColor: colors.accent, borderWidth: 2 },
  cardLate: { borderColor: colors.warn },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 10 },
  table: { color: colors.text, fontSize: 28, fontWeight: '800' },
  time: { color: colors.muted, fontSize: 15 },
  line: { flexDirection: 'row', gap: 10, paddingVertical: 4 },
  qty: { color: colors.accent, fontSize: 19, fontWeight: '700', minWidth: 34 },
  item: { color: colors.text, fontSize: 19 },
  note: { color: colors.muted, fontSize: 15, fontStyle: 'italic' },
  orderNote: { color: colors.text, fontStyle: 'italic', marginTop: 8, fontSize: 15 },
  foot: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 10 },
  total: { color: colors.muted, fontSize: 15 },
  by: { color: colors.muted, fontSize: 13 },
  actions: { flexDirection: 'row', gap: 10, marginTop: 14 },
  btn: { flex: 1, paddingVertical: 14, borderRadius: 12, alignItems: 'center' },
  btnMain: { backgroundColor: colors.accent, flex: 2 },
  btnOk: { backgroundColor: colors.ok, flex: 2 },
  btnPay: { backgroundColor: colors.info, flex: 2 },
  btnMainText: { color: colors.accentInk, fontWeight: '800', fontSize: 17 },
  btnGhost: { borderWidth: 1, borderColor: colors.line },
  btnGhostText: { color: colors.muted, fontSize: 16 },
  pressed: { opacity: 0.7 },
});
