import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { api, ApiError } from '../api';
import { FormModal, type Field } from '../components/FormModal';
import { confirm, notify } from '../confirm';
import { colors } from '../theme';
import { useLayout } from '../useLayout';
import { euros, parseEuros, type Category, type MenuItem, type Role, type TeamMember } from '../types';

/**
 * Back-office (rôle admin uniquement — vérifié aussi côté API) :
 *  - Carte : catégories et articles (créer, renommer / modifier nom, description, prix, supprimer)
 *  - Équipe : qui peut se connecter à la tablette, et avec quel rôle
 */
export function BackofficeScreen({
  token,
  currentEmail,
  onUnauthorized,
}: {
  token: string;
  currentEmail: string;
  onUnauthorized: () => void;
}) {
  const [section, setSection] = useState<'menu' | 'team'>('menu');

  const fail = useCallback(
    (e: unknown) => {
      if (e instanceof ApiError && e.status === 401) return onUnauthorized();
      notify('Action impossible', (e as Error).message);
    },
    [onUnauthorized],
  );

  return (
    <View style={{ flex: 1 }}>
      <View style={styles.subtabs}>
        <SubTab label="Carte" on={section === 'menu'} onPress={() => setSection('menu')} />
        <SubTab label="Équipe" on={section === 'team'} onPress={() => setSection('team')} />
      </View>
      {section === 'menu' ? (
        <MenuEditor token={token} fail={fail} />
      ) : (
        <TeamEditor token={token} currentEmail={currentEmail} fail={fail} />
      )}
    </View>
  );
}

// ------------------------------------------------------------------------------------------- Carte

type ModalState =
  | { kind: 'none' }
  | { kind: 'newCategory' }
  | { kind: 'renameCategory'; category: Category }
  | { kind: 'newItem'; category: Category }
  | { kind: 'editItem'; item: MenuItem };

const itemFields: Field[] = [
  { key: 'name', label: 'Nom', placeholder: 'Ex : Chicha menthe glacée' },
  { key: 'description', label: 'Description (optionnelle)', placeholder: 'Parfum, contenance…', multiline: true },
  { key: 'price', label: 'Prix (€)', placeholder: '12,50', keyboardType: 'decimal-pad' },
];
const categoryFields: Field[] = [{ key: 'name', label: 'Nom de la catégorie', placeholder: 'Ex : Cocktails sans alcool' }];

function readItem(v: Record<string, string>) {
  const name = (v.name ?? '').trim();
  if (!name) throw new Error('Le nom est obligatoire');
  const priceCents = parseEuros(v.price ?? '');
  if (priceCents === null) throw new Error('Prix invalide (exemple : 12,50)');
  return { name, description: (v.description ?? '').trim(), priceCents };
}

function MenuEditor({ token, fail }: { token: string; fail: (e: unknown) => void }) {
  const [categories, setCategories] = useState<Category[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [modal, setModal] = useState<ModalState>({ kind: 'none' });
  const { compact } = useLayout();

  const load = useCallback(() => {
    setLoading(true);
    api
      .menu(token)
      .then(setCategories, fail)
      .finally(() => setLoading(false));
  }, [token, fail]);

  useEffect(load, [load]);

  // Exécute une action puis recharge ; les erreurs des formulaires remontent dans le formulaire
  const run = async (action: () => Promise<unknown>) => {
    try {
      await action();
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) fail(e);
      throw e;
    } finally {
      load();
    }
  };

  const removeItem = async (item: MenuItem) => {
    if (!(await confirm(`Supprimer « ${item.name} » ?`, 'Supprimer', 'Il disparaîtra du menu des clients. Les commandes passées ne sont pas modifiées.')))
      return;
    run(() => api.deleteItem(token, item.id)).catch(fail);
  };

  const removeCategory = async (c: Category) => {
    if (c.items.length) return notify('Catégorie non vide', "Supprimez d'abord ses articles.");
    if (!(await confirm(`Supprimer la catégorie « ${c.name} » ?`, 'Supprimer'))) return;
    run(() => api.deleteCategory(token, c.id)).catch(fail);
  };

  if (!categories) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.accent} />
      </View>
    );
  }

  const close = () => setModal({ kind: 'none' });

  return (
    <>
      <ScrollView
        contentContainerStyle={styles.root}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={load} tintColor={colors.accent} />}
      >
        <View style={[styles.toolbar, compact && styles.toolbarCompact]}>
          <Text style={styles.hint}>Les modifications sont visibles immédiatement par les clients.</Text>
          <Btn label="+ Catégorie" onPress={() => setModal({ kind: 'newCategory' })} primary />
        </View>

        {categories.map((c) => (
          <View key={c.id} style={styles.card}>
            <View style={styles.catHead}>
              <Text style={styles.catName}>{c.name}</Text>
              <View style={styles.row}>
                <Btn label="+ Article" onPress={() => setModal({ kind: 'newItem', category: c })} primary />
                <Btn label="Renommer" onPress={() => setModal({ kind: 'renameCategory', category: c })} />
                <Btn label="Supprimer" onPress={() => removeCategory(c)} danger />
              </View>
            </View>
            {c.items.length === 0 && <Text style={styles.empty}>Aucun article</Text>}
            {c.items.map((item) => (
              <View key={item.id} style={[styles.item, compact && styles.itemCompact]}>
                <View style={styles.itemMain}>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.itemName, !item.available && styles.off]}>
                      {item.name}
                      {!item.available && <Text style={styles.badge}>  épuisé</Text>}
                    </Text>
                    {!!item.description && <Text style={styles.desc}>{item.description}</Text>}
                  </View>
                  <Text style={styles.price}>{euros(item.priceCents)}</Text>
                </View>
                <View style={[styles.row, compact && styles.actionsCompact]}>
                  <Btn label="Modifier" onPress={() => setModal({ kind: 'editItem', item })} />
                  <Btn label="Supprimer" onPress={() => removeItem(item)} danger />
                </View>
              </View>
            ))}
          </View>
        ))}
      </ScrollView>

      <FormModal
        visible={modal.kind === 'newCategory'}
        title="Nouvelle catégorie"
        fields={categoryFields}
        initial={{ name: '' }}
        submitLabel="Créer"
        onClose={close}
        onSubmit={(v) => run(() => api.createCategory(token, requireName(v.name)))}
      />
      <FormModal
        visible={modal.kind === 'renameCategory'}
        title="Renommer la catégorie"
        fields={categoryFields}
        initial={{ name: modal.kind === 'renameCategory' ? modal.category.name : '' }}
        onClose={close}
        onSubmit={(v) =>
          modal.kind === 'renameCategory' ? run(() => api.renameCategory(token, modal.category.id, requireName(v.name))) : Promise.resolve()
        }
      />
      <FormModal
        visible={modal.kind === 'newItem'}
        title={modal.kind === 'newItem' ? `Nouvel article — ${modal.category.name}` : ''}
        fields={itemFields}
        initial={{ name: '', description: '', price: '' }}
        submitLabel="Ajouter"
        onClose={close}
        onSubmit={(v) =>
          modal.kind === 'newItem'
            ? run(() => api.createItem(token, { categoryId: modal.category.id, ...readItem(v) }))
            : Promise.resolve()
        }
      />
      <FormModal
        visible={modal.kind === 'editItem'}
        title="Modifier l'article"
        fields={itemFields}
        initial={
          modal.kind === 'editItem'
            ? {
                name: modal.item.name,
                description: modal.item.description,
                price: (modal.item.priceCents / 100).toFixed(2).replace('.', ','),
              }
            : {}
        }
        onClose={close}
        onSubmit={(v) => (modal.kind === 'editItem' ? run(() => api.updateItem(token, modal.item.id, readItem(v))) : Promise.resolve())}
      />
    </>
  );
}

function requireName(name: string | undefined) {
  const n = (name ?? '').trim();
  if (!n) throw new Error('Le nom est obligatoire');
  return n;
}

// ------------------------------------------------------------------------------------------- Équipe

const ROLE_LABEL: Record<Role, string> = { admin: 'Administrateur', staff: 'Serveur' };

function TeamEditor({ token, currentEmail, fail }: { token: string; currentEmail: string; fail: (e: unknown) => void }) {
  const [users, setUsers] = useState<TeamMember[] | null>(null);
  const [adding, setAdding] = useState(false);
  const { compact } = useLayout();

  const load = useCallback(() => {
    api.users(token).then(setUsers, fail);
  }, [token, fail]);
  useEffect(load, [load]);

  const toggleRole = async (u: TeamMember) => {
    const next: Role = u.role === 'admin' ? 'staff' : 'admin';
    if (!(await confirm(`${u.email} devient ${ROLE_LABEL[next].toLowerCase()} ?`, 'Confirmer'))) return;
    api.setRole(token, u.email, next).then(load, fail);
  };

  const remove = async (u: TeamMember) => {
    if (!(await confirm(`Retirer ${u.email} de l'équipe ?`, 'Retirer', "Cette personne ne pourra plus se connecter à la tablette."))) return;
    api.deleteUser(token, u.email).then(load, fail);
  };

  if (!users) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.accent} />
      </View>
    );
  }

  return (
    <>
      <ScrollView contentContainerStyle={styles.root}>
        <View style={[styles.toolbar, compact && styles.toolbarCompact]}>
          <Text style={styles.hint}>
            Seuls ces comptes Google peuvent se connecter. Un <Text style={styles.strong}>serveur</Text> gère les commandes et les
            disponibilités ; un <Text style={styles.strong}>administrateur</Text> a en plus accès au back-office.
          </Text>
          <Btn label="+ Membre" onPress={() => setAdding(true)} primary />
        </View>

        <View style={styles.card}>
          {users.map((u) => (
            <View key={u.email} style={[styles.item, compact && styles.itemCompact]}>
              <View style={styles.itemMain}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.itemName}>
                    {u.name || u.email}
                    {u.email === currentEmail && <Text style={styles.badge}>  vous</Text>}
                  </Text>
                  <Text style={styles.desc}>
                    {u.email}
                    {u.lastLoginAt
                      ? ` · dernière connexion ${new Date(u.lastLoginAt).toLocaleDateString('fr-FR')}`
                      : ' · jamais connecté'}
                  </Text>
                </View>
                <Text style={[styles.role, u.role === 'admin' && { color: colors.accent }]}>{ROLE_LABEL[u.role]}</Text>
              </View>
              {u.locked ? (
                <Text style={[styles.locked, compact && styles.actionsCompact]}>principal</Text>
              ) : u.email === currentEmail ? null : (
                <View style={[styles.row, compact && styles.actionsCompact]}>
                  <Btn label={u.role === 'admin' ? 'Rétrograder' : 'Promouvoir'} onPress={() => toggleRole(u)} />
                  <Btn label="Retirer" onPress={() => remove(u)} danger />
                </View>
              )}
            </View>
          ))}
        </View>
      </ScrollView>

      <FormModal
        visible={adding}
        title="Ajouter un membre"
        fields={[
          { key: 'email', label: 'Adresse Gmail / Google', placeholder: 'prenom@gmail.com', keyboardType: 'email-address', autoCapitalize: 'none' },
          { key: 'role', label: 'Rôle : « serveur » ou « admin »', placeholder: 'serveur', autoCapitalize: 'none' },
        ]}
        initial={{ email: '', role: 'serveur' }}
        submitLabel="Ajouter"
        onClose={() => setAdding(false)}
        onSubmit={async (v) => {
          const email = (v.email ?? '').trim();
          if (!email) throw new Error("L'email est obligatoire");
          const r = (v.role ?? '').trim().toLowerCase();
          const role: Role | null = r === 'admin' || r === 'administrateur' ? 'admin' : r === 'serveur' || r === 'staff' ? 'staff' : null;
          if (!role) throw new Error('Rôle : « serveur » ou « admin »');
          await api.addUser(token, email, role);
          load();
        }}
      />
    </>
  );
}

// ------------------------------------------------------------------------------------------- UI

function SubTab({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[styles.subtab, on && styles.subtabOn]}>
      <Text style={[styles.subtabText, on && styles.subtabTextOn]}>{label}</Text>
    </Pressable>
  );
}

function Btn({ label, onPress, primary, danger }: { label: string; onPress: () => void; primary?: boolean; danger?: boolean }) {
  return (
    <Pressable
      onPress={onPress}
      hitSlop={6}
      style={({ pressed }) => [styles.btn, primary && styles.btnPrimary, danger && styles.btnDanger, pressed && { opacity: 0.7 }]}
    >
      <Text style={[styles.btnText, primary && styles.btnPrimaryText, danger && styles.btnDangerText]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { padding: 16, paddingBottom: 48 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  subtabs: { flexDirection: 'row', gap: 8, paddingHorizontal: 16, paddingTop: 12 },
  subtab: { paddingVertical: 8, paddingHorizontal: 16, borderBottomWidth: 2, borderBottomColor: 'transparent' },
  subtabOn: { borderBottomColor: colors.accent },
  subtabText: { color: colors.muted, fontSize: 17 },
  subtabTextOn: { color: colors.text, fontWeight: '700' },
  toolbar: { flexDirection: 'row', alignItems: 'center', gap: 16, marginBottom: 12 },
  toolbarCompact: { flexDirection: 'column', alignItems: 'stretch', gap: 10 },
  hint: { color: colors.muted, flex: 1, fontSize: 14 },
  strong: { color: colors.text, fontWeight: '700' },
  card: { backgroundColor: colors.surface, borderRadius: 14, borderWidth: 1, borderColor: colors.line, padding: 12, marginBottom: 14 },
  catHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 6, flexWrap: 'wrap' },
  catName: { color: colors.accent, fontSize: 20, fontWeight: '700' },
  row: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: colors.line,
  },
  itemCompact: { flexDirection: 'column', alignItems: 'stretch', gap: 8 },
  itemMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
  actionsCompact: { justifyContent: 'flex-end' },
  itemName: { color: colors.text, fontSize: 17 },
  off: { color: colors.muted },
  badge: { color: colors.warn, fontSize: 13 },
  desc: { color: colors.muted, fontSize: 13, marginTop: 2 },
  price: { color: colors.text, fontSize: 17, fontWeight: '600', minWidth: 80, textAlign: 'right' },
  empty: { color: colors.muted, paddingVertical: 8 },
  role: { color: colors.muted, fontWeight: '600', textAlign: 'right' },
  locked: { color: colors.muted, fontStyle: 'italic', fontSize: 13 },
  btn: { paddingVertical: 8, paddingHorizontal: 12, borderRadius: 10, borderWidth: 1, borderColor: colors.line },
  btnText: { color: colors.text, fontSize: 14 },
  btnPrimary: { backgroundColor: colors.accent, borderColor: colors.accent },
  btnPrimaryText: { color: colors.accentInk, fontWeight: '700' },
  btnDanger: { borderColor: colors.warn },
  btnDangerText: { color: colors.warn },
});
