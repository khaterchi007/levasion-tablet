import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useKeepAwake } from 'expo-keep-awake';
import { AuthProvider, useAuth } from './src/auth';
import { LoginScreen } from './src/screens/LoginScreen';
import { OrdersScreen } from './src/screens/OrdersScreen';
import { MenuScreen } from './src/screens/MenuScreen';
import { BackofficeScreen } from './src/screens/BackofficeScreen';
import { api, ApiError } from './src/api';
import { useOrders } from './src/useOrders';
import { useLayout } from './src/useLayout';
import { colors } from './src/theme';
import type { Role, Session } from './src/types';

export default function App() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <StatusBar style="light" />
        <Root />
      </AuthProvider>
    </SafeAreaProvider>
  );
}

function Root() {
  const { session, ready } = useAuth();
  if (!ready)
    return (
      <View style={[styles.fill, styles.center]}>
        <ActivityIndicator color={colors.accent} />
      </View>
    );
  return session ? <Dashboard session={session} /> : <LoginScreen />;
}

function Dashboard({ session }: { session: Session }) {
  useKeepAwake(); // la tablette ne se met pas en veille pendant le service
  const { signOut } = useAuth();
  const [tab, setTab] = useState<'orders' | 'menu' | 'backoffice'>('orders');
  const { orders, connected, error, setStatus } = useOrders(session.token, signOut);
  const newCount = orders.filter((o) => o.status === 'new').length;

  // Le rôle fait foi côté API (il peut changer à tout moment) : on le relit à l'ouverture
  const [role, setRole] = useState<Role | undefined>(session.user.role);
  useEffect(() => {
    api.me(session.token).then(
      (me) => setRole(me.role),
      (e) => {
        if (e instanceof ApiError && e.status === 401) signOut();
      },
    );
  }, [session.token, signOut, connected]);
  const isAdmin = role === 'admin';
  const { wide } = useLayout();
  useEffect(() => {
    if (!isAdmin && tab === 'backoffice') setTab('orders');
  }, [isAdmin, tab]);

  const tabs = (
    <View style={[styles.tabs, wide && styles.tabsWide]}>
      <Tab label={`Commandes${newCount ? ` (${newCount})` : ''}`} on={tab === 'orders'} onPress={() => setTab('orders')} />
      <Tab label="Disponibilités" on={tab === 'menu'} onPress={() => setTab('menu')} />
      {isAdmin && <Tab label="Back-office" on={tab === 'backoffice'} onPress={() => setTab('backoffice')} />}
    </View>
  );

  return (
    <SafeAreaView style={styles.fill} edges={['top', 'left', 'right']}>
      {/* Paysage : tout sur une ligne. Portrait / téléphone : marque + compte, puis onglets défilables. */}
      <View style={[styles.bar, !wide && styles.barStacked]}>
        <View style={styles.barTop}>
          <Text style={styles.brand}>L'Évasion</Text>
          {wide && tabs}
          <View style={styles.right}>
            <View style={[styles.dot, { backgroundColor: connected ? colors.ok : colors.warn }]} />
            <Text style={styles.user} numberOfLines={1}>
              {connected ? `${session.user.name}${isAdmin ? ' · admin' : ''}` : 'Reconnexion…'}
            </Text>
            <Pressable onPress={signOut} hitSlop={10}>
              <Text style={styles.logout}>Déconnexion</Text>
            </Pressable>
          </View>
        </View>
        {!wide && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabsScroll}>
            {tabs}
          </ScrollView>
        )}
      </View>
      {error && <Text style={styles.error}>{error}</Text>}
      {tab === 'orders' && <OrdersScreen orders={orders} onStatus={setStatus} />}
      {tab === 'menu' && <MenuScreen token={session.token} onUnauthorized={signOut} />}
      {tab === 'backoffice' && isAdmin && (
        <BackofficeScreen token={session.token} currentEmail={session.user.email} onUnauthorized={signOut} />
      )}
    </SafeAreaView>
  );
}

function Tab({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[styles.tab, on && styles.tabOn]}>
      <Text style={[styles.tabText, on && styles.tabTextOn]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.bg },
  center: { alignItems: 'center', justifyContent: 'center' },
  bar: { paddingHorizontal: 16, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.line },
  barStacked: { paddingBottom: 6, gap: 10 },
  barTop: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  tabsScroll: { paddingBottom: 4 },
  brand: { color: colors.accent, fontSize: 24, fontFamily: 'serif' },
  tabs: { flexDirection: 'row', gap: 8 },
  tabsWide: { flex: 1 },
  tab: { paddingVertical: 10, paddingHorizontal: 18, borderRadius: 999, borderWidth: 1, borderColor: colors.line },
  tabOn: { backgroundColor: colors.accent, borderColor: colors.accent },
  tabText: { color: colors.text, fontSize: 16 },
  tabTextOn: { color: colors.accentInk, fontWeight: '700' },
  right: { flexDirection: 'row', alignItems: 'center', gap: 10, marginLeft: 'auto', flexShrink: 1, maxWidth: 360 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  user: { color: colors.muted, flexShrink: 1 },
  logout: { color: colors.accent },
  error: { color: colors.warn, paddingHorizontal: 16, paddingTop: 8 },
});
