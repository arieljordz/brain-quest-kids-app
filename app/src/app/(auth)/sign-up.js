import { useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Button, Checkbox, FormError, Screen, Text, TextField } from '../../components';
import { signUp } from '../../auth/session';
import { errorsFromApi, isEmail } from '../../auth/formErrors';
import strings from '../../strings';
import { spacing } from '../../theme';

const t = strings.auth;

function validate({ name, email, password, isAdult, consent }) {
  const fields = {};
  if (!name.trim()) fields.name = t.errors.nameRequired;
  if (!isEmail(email)) fields.email = t.errors.emailInvalid;
  if (password.length < 8) fields.password = t.errors.passwordShort;
  if (!isAdult) fields.isAdultConfirmed = t.errors.adultRequired;
  if (!consent) fields.consentVersion = t.errors.consentRequired;
  return fields;
}

// A2 Sign up. On success the route guards move to the profile chooser.
export default function SignUp() {
  const router = useRouter();
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    isAdult: false,
    consent: false,
  });
  const [errors, setErrors] = useState({ form: null, fields: {} });
  const [busy, setBusy] = useState(false);
  const emailRef = useRef(null);
  const passwordRef = useRef(null);

  const update = (key) => (value) => {
    setForm((f) => ({ ...f, [key]: value }));
    // Clear that field's error as soon as the parent changes it.
    const field = { isAdult: 'isAdultConfirmed', consent: 'consentVersion' }[key] ?? key;
    setErrors((e) => ({ form: e.form, fields: { ...e.fields, [field]: undefined } }));
  };

  const submit = async () => {
    if (busy) return;
    const fields = validate(form);
    if (Object.keys(fields).length) {
      setErrors({ form: null, fields });
      return;
    }
    setBusy(true);
    setErrors({ form: null, fields: {} });
    try {
      await signUp({ name: form.name.trim(), email: form.email.trim(), password: form.password });
    } catch (err) {
      setErrors(errorsFromApi(err));
      setBusy(false);
    }
  };

  const fe = errors.fields;
  return (
    <KeyboardAvoidingView
      style={styles.fill}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <Screen scroll edges={['bottom']}>
        <View style={styles.header}>
          <Text variant="title">{t.signUpTitle}</Text>
          <Text variant="body" color="textMuted">
            {t.signUpIntro}
          </Text>
        </View>

        <FormError message={errors.form} />

        <TextField
          label={t.name}
          value={form.name}
          onChangeText={update('name')}
          error={fe.name}
          autoComplete="name"
          textContentType="name"
          autoCapitalize="words"
          maxLength={50}
          returnKeyType="next"
          onSubmitEditing={() => emailRef.current?.focus()}
          submitBehavior="submit"
        />
        <TextField
          ref={emailRef}
          label={t.email}
          value={form.email}
          onChangeText={update('email')}
          error={fe.email}
          autoComplete="email"
          textContentType="emailAddress"
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="next"
          onSubmitEditing={() => passwordRef.current?.focus()}
          submitBehavior="submit"
        />
        <TextField
          ref={passwordRef}
          label={t.password}
          value={form.password}
          onChangeText={update('password')}
          error={fe.password}
          hint={t.passwordHint}
          secure
          autoComplete="new-password"
          textContentType="newPassword"
          autoCapitalize="none"
          autoCorrect={false}
          maxLength={128}
          returnKeyType="done"
          onSubmitEditing={submit}
        />

        <Checkbox
          checked={form.isAdult}
          onChange={update('isAdult')}
          label={t.adultConfirm}
          error={fe.isAdultConfirmed}
        />
        <Checkbox
          checked={form.consent}
          onChange={update('consent')}
          label={t.consent}
          error={fe.consentVersion}
        />
        <Text variant="caption" color="textMuted">
          {t.consentNote}
        </Text>

        <Button
          title={busy ? t.creatingAccount : t.createAccount}
          onPress={submit}
          disabled={busy}
          size="compact"
        />
        <Button
          title={t.haveAccount}
          onPress={() => router.replace('/log-in')}
          variant="ghost"
          size="compact"
        />
      </Screen>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  header: { gap: spacing.sm },
});
