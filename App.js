import { useEffect, useState } from 'react';
import * as AppleAuthentication from 'expo-apple-authentication';
import * as Google from 'expo-auth-session/providers/google';
import * as WebBrowser from 'expo-web-browser';
import { StatusBar } from 'expo-status-bar';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { authApi } from './src/api/auth';

WebBrowser.maybeCompleteAuthSession();

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const googleConfiguration = {
  webClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID,
  iosClientId: process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID,
  androidClientId: process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID,
};

function validateCredentials(email, password, isSignup) {
  if (!email.trim() || !password) return 'Enter your email and password.';
  if (!emailPattern.test(email.trim())) return 'Enter a valid email address.';
  if (isSignup && password.length < 6) return 'Your password must be at least 6 characters.';
  return null;
}

function GoogleAuthButton({ isSignup, isSubmitting, onComplete, onError }) {
  const [request, , promptAsync] = Google.useIdTokenAuthRequest(googleConfiguration);

  async function handlePress() {
    if (!request) {
      onError('Google sign-in is still preparing. Please try again in a moment.');
      return;
    }
    let result;
    try {
      result = await promptAsync();
    } catch {
      onError('Google sign-in could not be completed. Please try again.');
      return;
    }
    if (result.type !== 'success') return;
    const identityToken = result.authentication?.idToken || result.params?.id_token;
    if (!identityToken) {
      onError('Google did not return an identity token. Please try again.');
      return;
    }
    onComplete(() => isSignup ? authApi.signupWithGoogle(identityToken) : authApi.loginWithGoogle(identityToken));
  }

  return (
    <Pressable accessibilityRole="button" disabled={isSubmitting} onPress={handlePress} style={styles.socialButton}>
      <Text style={styles.socialButtonText}>Continue with Google</Text>
    </Pressable>
  );
}

function CharacterCreationScreen({ email }) {
  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <View style={styles.successContent}>
        <Text style={styles.eyebrow}>ACCOUNT READY</Text>
        <Text style={styles.successTitle}>Choose your fighter</Text>
        <Text selectable style={styles.successText}>{email} is signed in. Your next step is to name and customise your arena fighter.</Text>
        <View style={styles.comingSoon}>
          <Text style={styles.comingSoonText}>Character creation is next</Text>
        </View>
      </View>
    </SafeAreaView>
  );
}

function ArenaHomeScreen({ email }) {
  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <View style={styles.successContent}>
        <Text style={styles.eyebrow}>WELCOME BACK</Text>
        <Text style={styles.successTitle}>Ready for the arena</Text>
        <Text selectable style={styles.successText}>{email} is signed in and ready to fight.</Text>
      </View>
    </SafeAreaView>
  );
}

function AuthenticationScreen({ initialError, onAuthenticated }) {
  const [isSignup, setIsSignup] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(initialError || '');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [appleAvailable, setAppleAvailable] = useState(false);
  const googleClientId = Platform.select({
    ios: googleConfiguration.iosClientId,
    android: googleConfiguration.androidClientId,
    default: googleConfiguration.webClientId,
  });

  useEffect(() => {
    AppleAuthentication.isAvailableAsync().then(setAppleAvailable).catch(() => setAppleAvailable(false));
  }, []);

  async function completeAuthentication(action) {
    setError('');
    setIsSubmitting(true);
    try {
      onAuthenticated(await action());
    } catch (authenticationError) {
      setError(authenticationError.message || 'We could not sign you in. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  }

  function handleEmailSubmit() {
    const validationError = validateCredentials(email, password, isSignup);
    if (validationError) {
      setError(validationError);
      return;
    }
    const normalizedEmail = email.trim().toLowerCase();
    completeAuthentication(() => isSignup
      ? authApi.signupWithEmail(normalizedEmail, password)
      : authApi.loginWithEmail(normalizedEmail, password));
  }

  async function handleAppleSubmit() {
    let credential;
    try {
      credential = await AppleAuthentication.signInAsync({
        requestedScopes: [
          AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
          AppleAuthentication.AppleAuthenticationScope.EMAIL,
        ],
      });
    } catch (appleError) {
      if (appleError.code !== 'ERR_REQUEST_CANCELED') setError('Apple sign-in could not be completed. Please try again.');
      return;
    }
    if (!credential.identityToken) {
      setError('Apple did not return an identity token. Please try again.');
      return;
    }
    completeAuthentication(() => isSignup
      ? authApi.signupWithApple(credential.identityToken, credential.email)
      : authApi.loginWithApple(credential.identityToken, credential.email));
  }

  function switchMode() {
    setIsSignup((current) => !current);
    setError('');
    setPassword('');
  }

  const title = isSignup ? 'Create your account' : 'Welcome back';
  const actionLabel = isSignup ? 'Create account' : 'Sign in';

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <KeyboardAvoidingView behavior={Platform.select({ ios: 'padding' })} style={styles.flex}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.hero}>
            <Text style={styles.title}>{title}</Text>
          </View>
          <View style={styles.form}>
            <View style={styles.field}>
              <Text style={styles.label}>Email</Text>
              <TextInput autoCapitalize="none" autoComplete="email" keyboardType="email-address" onChangeText={setEmail} placeholder="fighter@example.com" placeholderTextColor="#94A3B8" style={styles.input} textContentType="emailAddress" value={email} />
            </View>
            <View style={styles.field}>
              <Text style={styles.label}>Password</Text>
              <TextInput autoComplete={isSignup ? 'new-password' : 'current-password'} onChangeText={setPassword} placeholder={isSignup ? 'At least 6 characters' : 'Your password'} placeholderTextColor="#94A3B8" secureTextEntry style={styles.input} textContentType={isSignup ? 'newPassword' : 'password'} value={password} />
            </View>
            {error ? <Text selectable style={styles.error}>{error}</Text> : null}
            <Pressable accessibilityRole="button" disabled={isSubmitting} onPress={handleEmailSubmit} style={({ pressed }) => [styles.primaryButton, (pressed || isSubmitting) && styles.buttonPressed]}>
              {isSubmitting ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.primaryButtonText}>{actionLabel}</Text>}
            </Pressable>
            <View style={styles.divider}><View style={styles.dividerLine} /><Text style={styles.dividerText}>OR</Text><View style={styles.dividerLine} /></View>
            {googleClientId ? (
              <GoogleAuthButton isSignup={isSignup} isSubmitting={isSubmitting} onComplete={completeAuthentication} onError={setError} />
            ) : (
              <View style={[styles.socialButton, styles.disabledButton]}><Text style={styles.disabledButtonText}>Google sign-in setup pending</Text></View>
            )}
            {appleAvailable ? <AppleAuthentication.AppleAuthenticationButton buttonStyle={AppleAuthentication.AppleAuthenticationButtonStyle.BLACK} buttonType={AppleAuthentication.AppleAuthenticationButtonType.CONTINUE} cornerRadius={12} onPress={handleAppleSubmit} style={styles.appleButton} /> : null}
          </View>
          <Pressable accessibilityRole="button" onPress={switchMode} style={styles.modeSwitch}>
            <Text selectable style={styles.footer}>{isSignup ? 'Already have an account? Sign in' : 'New to Arena Fighters? Create an account'}</Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function AppContent() {
  const [isRestoring, setIsRestoring] = useState(true);
  const [session, setSession] = useState(null);
  const [restoreError, setRestoreError] = useState('');

  useEffect(() => {
    authApi.restoreSession()
      .then(setSession)
      .catch(() => setRestoreError('We could not restore your previous session. Please sign in again.'))
      .finally(() => setIsRestoring(false));
  }, []);

  if (isRestoring) {
    return <SafeAreaView style={styles.loadingScreen}><ActivityIndicator color="#2563EB" size="large" /></SafeAreaView>;
  }
  if (!session) return <AuthenticationScreen initialError={restoreError} onAuthenticated={setSession} />;
  return session.needsCharacterCreation ? <CharacterCreationScreen email={session.user.email} /> : <ArenaHomeScreen email={session.user.email} />;
}

export default function App() {
  return (
    <SafeAreaProvider>
      <AppContent />
      <StatusBar style="dark" />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#F8FAFC' },
  loadingScreen: { alignItems: 'center', backgroundColor: '#F8FAFC', flex: 1, justifyContent: 'center' },
  flex: { flex: 1 },
  content: { flexGrow: 1, justifyContent: 'center', padding: 24, gap: 28 },
  hero: { alignItems: 'center' },
  eyebrow: { color: '#2563EB', fontSize: 12, fontWeight: '800', letterSpacing: 1.5 },
  title: { color: '#0F172A', fontSize: 34, fontWeight: '800', letterSpacing: -1 },
  form: { backgroundColor: '#FFFFFF', borderColor: '#E2E8F0', borderRadius: 20, borderWidth: 1, gap: 16, padding: 20 },
  field: { gap: 7 },
  label: { color: '#334155', fontSize: 14, fontWeight: '700' },
  input: { backgroundColor: '#F8FAFC', borderColor: '#CBD5E1', borderRadius: 12, borderWidth: 1, color: '#0F172A', fontSize: 16, paddingHorizontal: 14, paddingVertical: 13 },
  error: { backgroundColor: '#FEF2F2', borderColor: '#FECACA', borderRadius: 10, borderWidth: 1, color: '#B91C1C', fontSize: 14, padding: 12 },
  primaryButton: { alignItems: 'center', backgroundColor: '#2563EB', borderRadius: 12, minHeight: 50, justifyContent: 'center', paddingHorizontal: 16 },
  buttonPressed: { opacity: 0.7 },
  primaryButtonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '800' },
  divider: { alignItems: 'center', flexDirection: 'row', gap: 10 },
  dividerLine: { backgroundColor: '#E2E8F0', flex: 1, height: 1 },
  dividerText: { color: '#64748B', fontSize: 12, fontWeight: '700' },
  socialButton: { alignItems: 'center', borderColor: '#CBD5E1', borderRadius: 12, borderWidth: 1, minHeight: 50, justifyContent: 'center', paddingHorizontal: 16 },
  socialButtonText: { color: '#0F172A', fontSize: 16, fontWeight: '700' },
  disabledButton: { backgroundColor: '#F1F5F9', borderColor: '#E2E8F0' },
  disabledButtonText: { color: '#94A3B8', fontSize: 16, fontWeight: '700' },
  appleButton: { height: 50, width: '100%' },
  modeSwitch: { alignItems: 'center', padding: 4 },
  footer: { color: '#2563EB', fontSize: 14, fontWeight: '700', textAlign: 'center' },
  successContent: { flex: 1, justifyContent: 'center', padding: 32, gap: 12 },
  successTitle: { color: '#0F172A', fontSize: 34, fontWeight: '800', letterSpacing: -1 },
  successText: { color: '#475569', fontSize: 16, lineHeight: 24 },
  comingSoon: { alignSelf: 'flex-start', backgroundColor: '#DBEAFE', borderRadius: 99, marginTop: 10, paddingHorizontal: 14, paddingVertical: 9 },
  comingSoonText: { color: '#1D4ED8', fontWeight: '700' },
});
