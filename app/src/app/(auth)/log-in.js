import { useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { Button, FormError, Screen, Text, TextField } from '../../components';
import { logIn } from '../../auth/session';
import { errorsFromApi, isEmail } from '../../auth/formErrors';
import strings from '../../strings';

const t = strings.auth;

// A3 Log in. A wrong password gets the same message as an unknown email (from the API).
export default function LogIn() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({ form: null, fields: {} });
  const [busy, setBusy] = useState(false);
  const passwordRef = useRef(null);

  const submit = async () => {
    if (busy) return;
    const fields = {};
    if (!isEmail(email)) fields.email = t.errors.emailInvalid;
    if (!password) fields.password = t.errors.passwordRequired;
    if (Object.keys(fields).length) {
      setErrors({ form: null, fields });
      return;
    }
    setBusy(true);
    setErrors({ form: null, fields: {} });
    try {
      await logIn({ email: email.trim(), password });
    } catch (err) {
      setErrors(errorsFromApi(err));
      setPassword('');
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.fill}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <Screen scroll edges={['bottom']}>
        <Text variant="title">{t.logInTitle}</Text>

        <FormError message={errors.form} />

        <TextField
          label={t.email}
          value={email}
          onChangeText={(v) => {
            setEmail(v);
            setErrors((e) => ({ ...e, fields: { ...e.fields, email: undefined } }));
          }}
          error={errors.fields.email}
          autoComplete="email"
          textContentType="username"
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
          value={password}
          onChangeText={(v) => {
            setPassword(v);
            setErrors((e) => ({ ...e, fields: { ...e.fields, password: undefined } }));
          }}
          error={errors.fields.password}
          secure
          autoComplete="current-password"
          textContentType="password"
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="go"
          onSubmitEditing={submit}
        />

        <Button
          title={busy ? t.loggingIn : t.logIn}
          onPress={submit}
          disabled={busy}
          size="compact"
        />
        <Button
          title={t.noAccount}
          onPress={() => router.replace('/sign-up')}
          variant="ghost"
          size="compact"
        />
      </Screen>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
});
