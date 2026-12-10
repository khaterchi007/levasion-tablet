import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type KeyboardTypeOptions,
} from 'react-native';
import { colors } from '../theme';

export type Field = {
  key: string;
  label: string;
  placeholder?: string;
  keyboardType?: KeyboardTypeOptions;
  multiline?: boolean;
  autoCapitalize?: 'none' | 'sentences';
};

/**
 * Petit formulaire modal générique. onSubmit peut lever une erreur : elle est affichée dans le formulaire.
 */
export function FormModal({
  visible,
  title,
  fields,
  initial,
  submitLabel = 'Enregistrer',
  onSubmit,
  onClose,
}: {
  visible: boolean;
  title: string;
  fields: Field[];
  initial: Record<string, string>;
  submitLabel?: string;
  onSubmit: (values: Record<string, string>) => Promise<void>;
  onClose: () => void;
}) {
  const [values, setValues] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (visible) {
      setValues(initial);
      setError(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  const submit = async () => {
    setBusy(true);
    setError(null);
    try {
      await onSubmit(values);
      onClose();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.backdrop}>
        <View style={styles.sheet}>
          <Text style={styles.title}>{title}</Text>
          {fields.map((f, i) => (
            <View key={f.key} style={styles.field}>
              <Text style={styles.label}>{f.label}</Text>
              <TextInput
                style={[styles.input, f.multiline && styles.multiline]}
                value={values[f.key] ?? ''}
                onChangeText={(t) => setValues((v) => ({ ...v, [f.key]: t }))}
                placeholder={f.placeholder}
                placeholderTextColor={colors.muted}
                keyboardType={f.keyboardType}
                multiline={f.multiline}
                autoCapitalize={f.autoCapitalize ?? 'sentences'}
                autoFocus={i === 0}
                onSubmitEditing={f.multiline ? undefined : submit}
              />
            </View>
          ))}
          {error && <Text style={styles.error}>{error}</Text>}
          <View style={styles.actions}>
            <Pressable onPress={onClose} style={({ pressed }) => [styles.btn, styles.ghost, pressed && styles.pressed]}>
              <Text style={styles.ghostText}>Annuler</Text>
            </Pressable>
            <Pressable
              onPress={submit}
              disabled={busy}
              style={({ pressed }) => [styles.btn, styles.main, pressed && styles.pressed]}
            >
              {busy ? <ActivityIndicator color={colors.accentInk} /> : <Text style={styles.mainText}>{submitLabel}</Text>}
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', alignItems: 'center', justifyContent: 'center', padding: 24 },
  sheet: {
    width: '100%',
    maxWidth: 520,
    backgroundColor: colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 20,
  },
  title: { color: colors.text, fontSize: 22, fontWeight: '700', marginBottom: 12 },
  field: { marginBottom: 12 },
  label: { color: colors.muted, marginBottom: 6, fontSize: 14 },
  input: {
    backgroundColor: colors.surface2,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 10,
    color: colors.text,
    fontSize: 17,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  multiline: { minHeight: 80, textAlignVertical: 'top' },
  error: { color: colors.warn, marginBottom: 8 },
  actions: { flexDirection: 'row', gap: 10, marginTop: 8 },
  btn: { flex: 1, paddingVertical: 14, borderRadius: 12, alignItems: 'center' },
  main: { backgroundColor: colors.accent },
  mainText: { color: colors.accentInk, fontWeight: '800', fontSize: 16 },
  ghost: { borderWidth: 1, borderColor: colors.line },
  ghostText: { color: colors.muted, fontSize: 16 },
  pressed: { opacity: 0.7 },
});
