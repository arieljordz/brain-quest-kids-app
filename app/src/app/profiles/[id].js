import { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import { Redirect, Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { Avatar, Button, Card, FormError, Screen, Text, TextField } from '../../components';
import { useChild, useDeleteChild, useSaveChild } from '../../api/children';
import { errorsFromApi } from '../../auth/formErrors';
import { AVATARS } from '../../avatars';
import { useGateRedirect } from '../../gate/useGate';
import strings from '../../strings';
import { colors, radius, spacing, touch } from '../../theme';

const t = strings.profiles;
const GRADES = [1, 2, 3, 4, 5, 6];
// Same rule as the API: a first name or nickname, letters only.
const NAME_RE = /^\p{L}[\p{L}\p{M} '’.-]*$/u;

function validate({ displayName, avatarId, grade }) {
  const fields = {};
  const name = displayName.trim();
  if (!name) fields.displayName = t.errors.nameRequired;
  else if (!NAME_RE.test(name)) fields.displayName = t.errors.nameLetters;
  if (!avatarId) fields.avatarId = t.errors.avatarRequired;
  if (!grade) fields.grade = t.errors.gradeRequired;
  return fields;
}

// C2 Add / edit child (gated). Route: /profiles/new to add, /profiles/<childId> to edit.
export default function EditChildScreen() {
  const { id } = useLocalSearchParams();
  const gateHref = useGateRedirect();
  const isNew = id === 'new';
  const { child, isPending } = useChild(isNew ? null : id);

  if (gateHref) return <Redirect href={gateHref} />;
  if (!isNew && isPending) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }
  if (!isNew && !child) {
    return (
      <Screen edges={['bottom']}>
        <Text>{t.notFound}</Text>
      </Screen>
    );
  }
  // `key` resets the form if another child is opened.
  return <ChildForm key={id} child={isNew ? null : child} />;
}

function ChildForm({ child }) {
  const router = useRouter();
  const save = useSaveChild();
  const del = useDeleteChild();
  const [form, setForm] = useState({
    displayName: child?.displayName ?? '',
    avatarId: child?.avatarId ?? null,
    grade: child?.grade ?? null,
  });
  const [errors, setErrors] = useState({ form: null, fields: {} });
  const [confirmDelete, setConfirmDelete] = useState(false);

  const set = (key, value) => {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => ({ form: e.form, fields: { ...e.fields, [key]: undefined } }));
  };

  const close = () => (router.canGoBack() ? router.back() : router.replace('/profiles'));

  const submit = async () => {
    const fields = validate(form);
    if (Object.keys(fields).length) {
      setErrors({ form: null, fields });
      return;
    }
    setErrors({ form: null, fields: {} });
    const body = { ...form, displayName: form.displayName.trim() };
    try {
      await save.mutateAsync(child ? { id: child.id, ...body } : body);
      close();
    } catch (err) {
      setErrors(
        err.code === 'LIMIT_REACHED' ? { form: err.message, fields: {} } : errorsFromApi(err),
      );
    }
  };

  const remove = async () => {
    try {
      await del.mutateAsync(child.id);
      close();
    } catch (err) {
      setConfirmDelete(false);
      setErrors(errorsFromApi(err));
    }
  };

  const busy = save.isPending || del.isPending;
  const fe = errors.fields;

  return (
    <KeyboardAvoidingView
      style={styles.fill}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <Stack.Screen options={{ title: child ? t.editChild : t.newChild }} />
      <Screen scroll edges={['bottom']}>
        <FormError message={errors.form} />

        <TextField
          label={t.name}
          value={form.displayName}
          onChangeText={(v) => set('displayName', v)}
          error={fe.displayName}
          hint={t.nameHint}
          autoCapitalize="words"
          autoCorrect={false}
          autoComplete="off"
          maxLength={20}
        />

        <View style={styles.section}>
          <Text variant="bodyStrong">{t.avatar}</Text>
          <View style={styles.avatars} accessibilityRole="radiogroup">
            {AVATARS.map((a) => {
              const selected = form.avatarId === a.id;
              return (
                <Pressable
                  key={a.id}
                  onPress={() => set('avatarId', a.id)}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: selected }}
                  accessibilityLabel={a.label}
                  style={({ pressed }) => [styles.avatarOption, pressed && styles.pressed]}
                >
                  <Avatar avatarId={a.id} size={64} selected={selected} />
                </Pressable>
              );
            })}
          </View>
          {fe.avatarId ? (
            <Text variant="caption" color="error">
              ⚠️ {fe.avatarId}
            </Text>
          ) : null}
        </View>

        <View style={styles.section}>
          <Text variant="bodyStrong">{t.grade}</Text>
          <View style={styles.grades} accessibilityRole="radiogroup">
            {GRADES.map((g) => {
              const selected = form.grade === g;
              return (
                <Pressable
                  key={g}
                  onPress={() => set('grade', g)}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: selected }}
                  accessibilityLabel={t.gradeLabel(g)}
                  style={[styles.gradeChip, selected && styles.gradeChipSelected]}
                >
                  <Text variant="heading" color={selected ? 'textOnPrimary' : 'text'}>
                    {g}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <Text variant="caption" color={fe.grade ? 'error' : 'textMuted'}>
            {fe.grade ? `⚠️ ${fe.grade}` : t.gradeHint}
          </Text>
        </View>

        <Button
          title={save.isPending ? t.saving : child ? t.save : t.create}
          onPress={submit}
          disabled={busy}
          size="compact"
        />

        {child ? (
          confirmDelete ? (
            <Card style={styles.confirm}>
              <Text>{t.deleteConfirm(child.displayName)}</Text>
              <Button
                title={del.isPending ? t.deleting : t.deleteYes}
                onPress={remove}
                disabled={busy}
                size="compact"
                style={styles.danger}
              />
              <Button
                title={t.cancel}
                onPress={() => setConfirmDelete(false)}
                disabled={busy}
                variant="ghost"
                size="compact"
              />
            </Card>
          ) : (
            <Button
              title={t.deleteChild(child.displayName)}
              icon="🗑️"
              onPress={() => setConfirmDelete(true)}
              disabled={busy}
              variant="ghost"
              size="compact"
            />
          )
        ) : null}
      </Screen>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fill: { flex: 1 },
  section: { gap: spacing.sm },
  avatars: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  avatarOption: {
    minWidth: touch.child,
    minHeight: touch.child,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { opacity: 0.7 },
  grades: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  gradeChip: {
    width: touch.min + 4,
    height: touch.min + 4,
    borderRadius: radius.pill,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gradeChipSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  confirm: { gap: spacing.md },
  danger: { backgroundColor: colors.error, borderColor: '#B4282D' },
});
