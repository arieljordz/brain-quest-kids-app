import { useState } from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet, View } from 'react-native';
import { Button, Card, FormError, Placeholder, Screen, Text, TextField } from '../../components';
import { changePassword, logOut, updateName } from '../../auth/session';
import { errorsFromApi } from '../../auth/formErrors';
import { useAuthStore } from '../../stores/authStore';
import strings from '../../strings';
import { colors, spacing } from '../../theme';

const t = strings.account;
const NO_ERRORS = { form: null, fields: {} };
const PASSWORD_MIN = 8;

// P3 Account settings: change name and password (Phase 4.4), log out. Data export, account
// deletion and the policies come in Phase 5.2.
export default function Account() {
  const parent = useAuthStore((s) => s.parent);
  const [busy, setBusy] = useState(false);

  // Ends the session on the server and wipes it from this device; the route guards then show
  // the welcome screen.
  const onLogOut = async () => {
    setBusy(true);
    await logOut();
  };

  return (
    <KeyboardAvoidingView
      style={styles.fill}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <Screen scroll edges={['bottom']}>
        {parent ? (
          <Card>
            <View style={styles.gap}>
              <Text variant="caption" color="textMuted">
                {strings.parent.loggedInAs}
              </Text>
              <Text variant="heading">{parent.name}</Text>
              <Text variant="body" color="textMuted">
                {parent.email}
              </Text>
            </View>
          </Card>
        ) : null}

        {parent ? <NameForm current={parent.name} /> : null}
        <PasswordForm />

        <Placeholder
          id="P3"
          title="More account settings"
          phase="5.2"
          note={'Export data, delete account, privacy policy and terms.'}
        />
        <Button
          title={busy ? strings.parent.loggingOut : strings.parent.logOut}
          onPress={onLogOut}
          disabled={busy}
          variant="secondary"
          size="compact"
        />
        {__DEV__ ? (
          <Button
            title="🛠 Dev tools: all screens"
            href="/dev/playground"
            variant="ghost"
            size="compact"
          />
        ) : null}
      </Screen>
    </KeyboardAvoidingView>
  );
}

function NameForm({ current }) {
  const [name, setName] = useState(current);
  const [errors, setErrors] = useState(NO_ERRORS);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const unchanged = name.trim() === current;

  const submit = async () => {
    if (!name.trim()) {
      setErrors({ form: null, fields: { name: strings.auth.errors.nameRequired } });
      return;
    }
    setErrors(NO_ERRORS);
    setSaving(true);
    try {
      const parent = await updateName(name.trim());
      setName(parent.name);
      setSaved(true);
    } catch (err) {
      setErrors(errorsFromApi(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card style={styles.gap}>
      <Text variant="heading">{t.nameTitle}</Text>
      <FormError message={errors.form} />
      <TextField
        label={t.name}
        value={name}
        onChangeText={(v) => {
          setName(v);
          setSaved(false);
          setErrors(NO_ERRORS);
        }}
        error={errors.fields.name}
        autoCapitalize="words"
        autoComplete="name"
        maxLength={50}
      />
      {saved ? <Text color="successText">{t.nameSaved}</Text> : null}
      <Button
        title={saving ? t.saving : t.saveName}
        onPress={submit}
        disabled={saving || unchanged}
        size="compact"
      />
    </Card>
  );
}

function PasswordForm() {
  const [form, setForm] = useState({ currentPassword: '', newPassword: '' });
  const [errors, setErrors] = useState(NO_ERRORS);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const set = (key, value) => {
    setForm((f) => ({ ...f, [key]: value }));
    setSaved(false);
    setErrors((e) => ({ form: e.form, fields: { ...e.fields, [key]: undefined } }));
  };

  const submit = async () => {
    const fields = {};
    if (!form.currentPassword) fields.currentPassword = strings.auth.errors.passwordRequired;
    if (form.newPassword.length < PASSWORD_MIN)
      fields.newPassword = strings.auth.errors.passwordShort;
    if (Object.keys(fields).length) {
      setErrors({ form: null, fields });
      return;
    }
    setErrors(NO_ERRORS);
    setSaving(true);
    try {
      await changePassword(form);
      setForm({ currentPassword: '', newPassword: '' });
      setSaved(true);
    } catch (err) {
      const result = errorsFromApi(err);
      // The server's words are for developers; show friendlier ones.
      if (result.fields.currentPassword) result.fields.currentPassword = t.errors.currentWrong;
      if (result.fields.newPassword === 'same as the current password') {
        result.fields.newPassword = t.errors.samePassword;
      }
      setErrors(result);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card style={styles.gap}>
      <Text variant="heading">{t.passwordTitle}</Text>
      <FormError message={errors.form} />
      <TextField
        label={t.currentPassword}
        value={form.currentPassword}
        onChangeText={(v) => set('currentPassword', v)}
        error={errors.fields.currentPassword}
        secure
        autoComplete="current-password"
        textContentType="password"
        autoCapitalize="none"
        autoCorrect={false}
      />
      <TextField
        label={t.newPassword}
        value={form.newPassword}
        onChangeText={(v) => set('newPassword', v)}
        error={errors.fields.newPassword}
        hint={t.passwordHint}
        secure
        autoComplete="new-password"
        textContentType="newPassword"
        autoCapitalize="none"
        autoCorrect={false}
      />
      {saved ? <Text color="successText">{t.passwordSaved}</Text> : null}
      <Button
        title={saving ? t.saving : t.savePassword}
        onPress={submit}
        disabled={saving}
        size="compact"
      />
    </Card>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.background },
  gap: { gap: spacing.sm },
});
