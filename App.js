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
const palette = {
  black: '#111111',
  charcoal: '#27272A',
  gray: '#71717A',
  muted: '#A1A1AA',
  line: '#E4E4E7',
  canvas: '#F7F7F7',
  white: '#FFFFFF',
  red: '#940000',
  redDark: '#6E0000',
  redSoft: '#FFF1F1',
};
const fighterClasses = [
  { id: 'warrior', label: 'Warrior', color: palette.black, symbol: 'W' },
  { id: 'assassin', label: 'Assassin', color: palette.charcoal, symbol: 'A' },
  { id: 'mage', label: 'Mage', color: palette.muted, symbol: 'M' },
  { id: 'archer', label: 'Archer', color: palette.red, symbol: 'A' },
];
const statLabels = {
  health: 'HP',
  strength: 'Strength',
  speed: 'Speed',
  agility: 'Agility',
  mana: 'Mana',
  intelligence: 'Intelligence',
};

function formatItemBonuses(attributes = {}) {
  return Object.entries(attributes)
    .filter(([key, value]) => statLabels[key] && Number.isFinite(value) && value !== 0)
    .map(([key, value]) => `${value > 0 ? '+' : ''}${value} ${statLabels[key]}`)
    .join(' · ');
}

function validateEmail(email) {
  if (!email.trim()) return 'Enter your email address.';
  if (!emailPattern.test(email.trim())) return 'Enter a valid email address.';
  return null;
}

function validatePassword(password, isExistingUser) {
  if (!password) return 'Enter your password.';
  if (!isExistingUser && password.length < 6) return 'Your password must be at least 6 characters.';
  return null;
}

function GoogleAuthButton({ isSubmitting, onComplete, onError }) {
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
    onComplete(() => authApi.signupWithGoogle(identityToken));
  }

  return (
    <Pressable accessibilityRole="button" disabled={isSubmitting} onPress={handlePress} style={styles.socialButton}>
      <Text style={styles.socialButtonText}>Continue with Google</Text>
    </Pressable>
  );
}

function CharacterCreationScreen({ onCharacterCreated }) {
  const [name, setName] = useState('');
  const [fighterClass, setFighterClass] = useState(fighterClasses[0].id);
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const selectedClass = fighterClasses.find((option) => option.id === fighterClass);

  async function createCharacter() {
    const trimmedName = name.trim();
    if (trimmedName.length < 3 || trimmedName.length > 20) {
      setError('Character name must be between 3 and 20 characters.');
      return;
    }
    if (!/^[\p{L}\p{N}_ -]+$/u.test(trimmedName)) {
      setError('Use letters, numbers, spaces, underscores, or hyphens only.');
      return;
    }

    setError('');
    setIsSubmitting(true);
    try {
      const { character } = await authApi.createCharacter(trimmedName, fighterClass);
      onCharacterCreated(character);
    } catch (creationError) {
      setError(creationError.message || 'Unable to create your character. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <ScrollView contentContainerStyle={styles.characterContent} keyboardShouldPersistTaps="handled">
        <View style={styles.hero}>
          <Text style={styles.eyebrow}>YOUR FIGHTER</Text>
          <Text style={styles.title}>Choose your class</Text>
        </View>
        <View style={styles.previewCard}>
          <View style={[styles.avatarPreview, { backgroundColor: selectedClass.color }]}>
            <Text style={styles.avatarSymbol}>{selectedClass.symbol}</Text>
          </View>
          <Text selectable style={styles.previewName}>{name.trim() || 'Your fighter'}</Text>
          <Text style={styles.previewAppearance}>{selectedClass.label}</Text>
        </View>
        <View style={styles.form}>
          <View style={styles.field}>
            <Text style={styles.label}>Character name</Text>
            <TextInput autoCapitalize="words" maxLength={20} onChangeText={setName} placeholder="Choose a name" placeholderTextColor={palette.muted} style={styles.input} value={name} />
            <Text style={styles.fieldHint}>3–20 characters</Text>
          </View>
          <View style={styles.field}>
            <Text style={styles.label}>Class</Text>
            <View style={styles.appearanceGrid}>
              {fighterClasses.map((option) => {
                const isSelected = option.id === fighterClass;
                return (
                  <Pressable accessibilityLabel={`Select ${option.label}`} accessibilityRole="button" disabled={isSubmitting} key={option.id} onPress={() => setFighterClass(option.id)} style={[styles.appearanceOption, isSelected && styles.appearanceOptionSelected]}>
                    <View style={[styles.appearanceSwatch, { backgroundColor: option.color }]}><Text style={styles.appearanceSymbol}>{option.symbol}</Text></View>
                    <Text style={[styles.appearanceLabel, isSelected && styles.appearanceLabelSelected]}>{option.label}</Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
          {error ? <Text selectable style={styles.error}>{error}</Text> : null}
          <Pressable accessibilityRole="button" disabled={isSubmitting} onPress={createCharacter} style={({ pressed }) => [styles.primaryButton, (pressed || isSubmitting) && styles.buttonPressed]}>
            {isSubmitting ? <ActivityIndicator color={palette.white} /> : <Text style={styles.primaryButtonText}>Create fighter</Text>}
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function TutorialScreen({ character, onTutorialCompleted }) {
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function completeTutorial() {
    setError('');
    setIsSubmitting(true);
    try {
      const { character: updatedCharacter } = await authApi.completeTutorial();
      onTutorialCompleted(updatedCharacter);
    } catch (completionError) {
      setError(completionError.message || 'Unable to continue. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <ScrollView contentContainerStyle={styles.tutorialContent}>
        <View style={styles.hero}>
          <Text style={styles.eyebrow}>FIGHTER CREATED</Text>
          <Text selectable style={styles.successTitle}>Welcome, {character.name}</Text>
        </View>
        <View style={styles.tutorialCard}>
          <Text style={styles.tutorialStep}>YOUR FIRST FIGHT</Text>
          <Text selectable style={styles.tutorialTitle}>Enter the arena</Text>
          <Text selectable style={styles.successText}>Choose an opponent, then watch your fighter battle automatically. Win fights to earn XP and gold.</Text>
          <View style={styles.tutorialRule}>
            <Text style={styles.tutorialRuleText}>Your first arena visit is ready.</Text>
          </View>
        </View>
        {error ? <Text selectable style={styles.error}>{error}</Text> : null}
        <Pressable accessibilityLabel="Continue to the arena" accessibilityRole="button" disabled={isSubmitting} onPress={completeTutorial} style={({ pressed }) => [styles.primaryButton, (pressed || isSubmitting) && styles.buttonPressed]}>
          {isSubmitting ? <ActivityIndicator color={palette.white} /> : <Text style={styles.primaryButtonText}>Continue to arena</Text>}
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

function ArenaHomeScreen({ initialCharacter, onSelectEquipment }) {
  const [profile, setProfile] = useState({ character: initialCharacter, equipment: {} });
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const equipmentSlots = [
    ['weapon', 'Weapon'],
    ['secondary', 'Secondary'],
    ['armor', 'Armor'],
    ['accessory', 'Accessory'],
  ];

  async function loadProfile() {
    setError('');
    setIsLoading(true);
    try {
      setProfile(await authApi.getCharacterProfile());
    } catch (profileError) {
      setError(profileError.message || 'We could not load your fighter. Please try again.');
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    loadProfile();
  }, []);

  if (isLoading && !profile.character) {
    return <SafeAreaView style={styles.loadingScreen}><ActivityIndicator color={palette.red} size="large" /></SafeAreaView>;
  }

  const character = profile.character;
  const effectiveStats = profile.stats || character || {};
  const levelProgress = Math.max(0, Math.min(profile.levelProgress?.percent ?? 0, 100));
  const characterStats = [
    ['HP', effectiveStats.health ?? 100],
    ['Strength', effectiveStats.strength ?? 20],
    ['Speed', effectiveStats.speed ?? 50],
    ['Agility', effectiveStats.agility ?? 10],
    ['Mana', effectiveStats.mana ?? 100],
    ['Intelligence', effectiveStats.intelligence ?? 20],
  ];
  return (
    <SafeAreaView style={styles.homeSafeArea} edges={['top', 'bottom']}>
      <View style={styles.homeContent}>
        <View style={styles.profileSheet}>
          <View style={styles.profileHeader}>
            <View style={styles.profileMetric}>
              <Text style={styles.metricLabel}>Level</Text>
              <Text selectable style={styles.metricValue}>{character?.level ?? 1}</Text>
              <View accessibilityLabel="Experience progress toward the next level" style={styles.experienceTrack}>
                <View style={[styles.experienceFill, { width: `${levelProgress}%` }]} />
              </View>
            </View>
            <View style={styles.profileIdentity}>
              <Text selectable ellipsizeMode="tail" numberOfLines={1} style={styles.profileName}>{character?.name || 'Fighter'}</Text>
              <Text selectable style={styles.profileClass}>{character?.fighter_class || 'warrior'}</Text>
            </View>
            <View style={styles.profileMetric}>
              <Text style={styles.metricLabel}>Gold</Text>
              <Text selectable style={styles.metricValue}>{character?.gold ?? 0}</Text>
            </View>
          </View>
          <View style={styles.statsSection}>
            {characterStats.map(([label, value]) => <View key={label} style={styles.statCell}>
              <Text style={styles.statLabel}>{label}</Text>
              <Text selectable style={styles.statValue}>{value}</Text>
            </View>)}
          </View>
          <View style={styles.equipmentGrid}>
            {equipmentSlots.map(([id, label]) => <Pressable accessibilityLabel={`Choose ${label}`} accessibilityRole="button" key={id} onPress={() => onSelectEquipment(id)} style={styles.equipmentCell}>
              <Text style={styles.equipmentLabel}>{label}</Text>
              <View style={styles.emptyEquipmentSlot}>
                <Text style={styles.emptySlotText}>{profile.equipment[id]?.name || '—'}</Text>
              </View>
            </Pressable>)}
          </View>
        </View>
        {error ? <View style={styles.homeError}><Text selectable style={styles.error}>{error}</Text><Pressable accessibilityRole="button" onPress={loadProfile}><Text style={styles.retryText}>Retry</Text></Pressable></View> : null}
        <View style={styles.fightArea}>
          <Pressable accessibilityHint="Matchmaking will be available in a later story" accessibilityRole="button" disabled style={styles.fightButton}>
            <Text style={styles.fightButtonText}>Fight!</Text>
          </Pressable>
          <Text selectable style={styles.battleCount}>3/3 battles</Text>
        </View>
        <View style={styles.navigationReserve} />
      </View>
    </SafeAreaView>
  );
}

function EquipmentSelectionScreen({ gear, onBack }) {
  const [items, setItems] = useState([]); const [error, setError] = useState(''); const [isLoading, setIsLoading] = useState(true); const [isSubmitting, setIsSubmitting] = useState(false);
  async function loadItems() { setError(''); setIsLoading(true); try { const result = await authApi.getCompatibleInventory(gear); setItems(result.items); } catch (loadError) { setError(loadError.message || 'Unable to load your inventory.'); } finally { setIsLoading(false); } }
  useEffect(() => { loadItems(); }, [gear]);
  async function chooseItem(itemId) { setError(''); setIsSubmitting(true); try { await authApi.setEquipment(gear, itemId); onBack(); } catch (equipError) { setError(equipError.message || 'Unable to equip that item.'); } finally { setIsSubmitting(false); } }
  async function unequip() { setError(''); setIsSubmitting(true); try { await authApi.setEquipment(gear); onBack(); } catch (equipError) { setError(equipError.message || 'Unable to unequip that item.'); } finally { setIsSubmitting(false); } }
  const title = gear.charAt(0).toUpperCase() + gear.slice(1);
  return <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}><View style={styles.selectionContent}>
    <View style={styles.selectionHeader}><Pressable accessibilityRole="button" onPress={onBack}><Text style={styles.backButtonText}>Back</Text></Pressable><Text style={styles.pageTitle}>{title}</Text></View>
    {isLoading ? <View style={styles.selectionLoading}><ActivityIndicator color={palette.red} size="large" /></View> : <ScrollView style={styles.inventoryScroll} contentContainerStyle={styles.inventoryList}>
      {items.map((item) => <Pressable accessibilityRole="button" disabled={isSubmitting} key={item.id} onPress={() => chooseItem(item.id)} style={({ pressed }) => [styles.inventoryItem, pressed && styles.buttonPressed]}><Text selectable style={styles.inventoryName}>{item.name}</Text><Text selectable style={styles.inventoryMeta}>{item.fighter_class} · {item.rarity}</Text>{formatItemBonuses(item.attributes) ? <Text selectable style={styles.inventoryBonuses}>{formatItemBonuses(item.attributes)}</Text> : null}</Pressable>)}
      {!items.length ? <Text selectable style={styles.successText}>No compatible {gear} items yet.</Text> : null}
    </ScrollView>}
    {error ? <View style={styles.selectionError}><Text selectable style={styles.error}>{error}</Text><Pressable accessibilityRole="button" onPress={loadItems}><Text style={styles.retryText}>Retry</Text></Pressable></View> : null}
    <Pressable accessibilityRole="button" disabled={isLoading || isSubmitting} onPress={unequip} style={({ pressed }) => [styles.unequipButton, (pressed || isLoading || isSubmitting) && styles.buttonPressed]}>{isSubmitting ? <ActivityIndicator color={palette.white} /> : <Text style={styles.unequipText}>Unequip {title}</Text>}</Pressable>
  </View></SafeAreaView>;
}

function AccountSettingsScreen({ user, character, onBack, onSignedOut }) {
  const [error, setError] = useState('');
  const [isSigningOut, setIsSigningOut] = useState(false);

  async function signOut() {
    setError('');
    setIsSigningOut(true);
    try {
      await authApi.clearSession();
      onSignedOut();
    } catch {
      setError('We could not sign you out on this device. Please try again.');
      setIsSigningOut(false);
    }
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <ScrollView contentContainerStyle={styles.settingsContent}>
        <View style={styles.settingsHeader}>
          <Text style={styles.eyebrow}>ACCOUNT</Text>
          <Text style={styles.successTitle}>Settings</Text>
        </View>
        <View style={styles.settingsCard}>
          <View style={styles.settingsRow}>
            <Text style={styles.settingsLabel}>Email</Text>
            <Text selectable style={styles.settingsValue}>{user.email}</Text>
          </View>
          {character ? <View style={styles.settingsRow}>
            <Text style={styles.settingsLabel}>Fighter</Text>
            <Text selectable style={styles.settingsValue}>{character.name}</Text>
          </View> : null}
        </View>
        {error ? <Text selectable style={styles.error}>{error}</Text> : null}
        <Pressable accessibilityRole="button" disabled={isSigningOut} onPress={signOut} style={({ pressed }) => [styles.dangerButton, (pressed || isSigningOut) && styles.buttonPressed]}>
          {isSigningOut ? <ActivityIndicator color={palette.red} /> : <Text style={styles.dangerButtonText}>Sign out</Text>}
        </Pressable>
        <Pressable accessibilityRole="button" disabled={isSigningOut} onPress={onBack} style={({ pressed }) => [styles.backButton, pressed && styles.buttonPressed]}>
          <Text style={styles.backButtonText}>Back to arena</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

function AuthenticationScreen({ initialError, onAuthenticated }) {
  const [step, setStep] = useState('email');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(initialError || '');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isExistingUser, setIsExistingUser] = useState(false);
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

  async function handleEmailContinue() {
    const validationError = validateEmail(email);
    if (validationError) {
      setError(validationError);
      return;
    }
    const normalizedEmail = email.trim().toLowerCase();
    setError('');
    setIsSubmitting(true);
    try {
      const { exists } = await authApi.checkEmail(normalizedEmail);
      setEmail(normalizedEmail);
      setIsExistingUser(exists);
      setStep('password');
    } catch (emailError) {
      setError(emailError.message || 'We could not check that email. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  }

  function handlePasswordSubmit() {
    const validationError = validatePassword(password, isExistingUser);
    if (validationError) {
      setError(validationError);
      return;
    }
    completeAuthentication(() => isExistingUser
      ? authApi.loginWithEmail(email, password)
      : authApi.signupWithEmail(email, password));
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
    completeAuthentication(() => authApi.signupWithApple(credential.identityToken, credential.email));
  }

  function chooseAnotherEmail() {
    setStep('email');
    setError('');
    setPassword('');
  }

  const passwordTitle = isExistingUser ? 'Welcome back' : 'Create your account';
  const actionLabel = isExistingUser ? 'Sign in' : 'Create account';

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <View style={styles.authHeader}>
        <Text style={styles.authBrand}>Arena Fighters</Text>
      </View>
      <KeyboardAvoidingView behavior={Platform.select({ ios: 'padding' })} style={styles.flex}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          {step === 'password' ? <View style={styles.hero}><Text style={styles.pageTitle}>{passwordTitle}</Text></View> : null}
          <View style={styles.form}>
            {step === 'email' ? <View style={styles.field}>
              <Text style={styles.label}>Email</Text>
              <TextInput autoCapitalize="none" autoComplete="email" keyboardType="email-address" onChangeText={setEmail} placeholder="fighter@example.com" placeholderTextColor={palette.muted} style={styles.input} textContentType="emailAddress" value={email} />
            </View> : <>
              <View style={styles.emailSummary}>
                <Text selectable style={styles.emailSummaryText}>{email}</Text>
                <Pressable accessibilityRole="button" disabled={isSubmitting} onPress={chooseAnotherEmail}><Text style={styles.changeEmailText}>Change</Text></Pressable>
              </View>
              <View style={styles.field}>
                <Text style={styles.label}>Password</Text>
                <TextInput autoComplete={isExistingUser ? 'current-password' : 'new-password'} autoFocus onChangeText={setPassword} placeholder={isExistingUser ? 'Your password' : 'At least 6 characters'} placeholderTextColor={palette.muted} secureTextEntry style={styles.input} textContentType={isExistingUser ? 'password' : 'newPassword'} value={password} />
              </View>
            </>}
            {error ? <Text selectable style={styles.error}>{error}</Text> : null}
            <Pressable accessibilityRole="button" disabled={isSubmitting} onPress={step === 'email' ? handleEmailContinue : handlePasswordSubmit} style={({ pressed }) => [styles.primaryButton, (pressed || isSubmitting) && styles.buttonPressed]}>
              {isSubmitting ? <ActivityIndicator color={palette.white} /> : <Text style={styles.primaryButtonText}>{step === 'email' ? 'Enter the arena' : actionLabel}</Text>}
            </Pressable>
            {step === 'email' ? <>
              <View style={styles.divider}><View style={styles.dividerLine} /><Text style={styles.dividerText}>OR</Text><View style={styles.dividerLine} /></View>
              {googleClientId ? (
                <GoogleAuthButton isSubmitting={isSubmitting} onComplete={completeAuthentication} onError={setError} />
              ) : (
                <View style={[styles.socialButton, styles.disabledButton]}><Text style={styles.disabledButtonText}>Google sign-in setup pending</Text></View>
              )}
              {appleAvailable ? <AppleAuthentication.AppleAuthenticationButton buttonStyle={AppleAuthentication.AppleAuthenticationButtonStyle.BLACK} buttonType={AppleAuthentication.AppleAuthenticationButtonType.CONTINUE} cornerRadius={12} onPress={handleAppleSubmit} style={styles.appleButton} /> : null}
            </> : null}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function AppContent() {
  const [isRestoring, setIsRestoring] = useState(true);
  const [session, setSession] = useState(null);
  const [restoreError, setRestoreError] = useState('');
  const [showSettings, setShowSettings] = useState(false);
  const [selectedEquipmentSlot, setSelectedEquipmentSlot] = useState(null);

  useEffect(() => {
    authApi.restoreSession()
      .then(setSession)
      .catch(() => setRestoreError('We could not restore your previous session. Please sign in again.'))
      .finally(() => setIsRestoring(false));
  }, []);

  if (isRestoring) {
    return <SafeAreaView style={styles.loadingScreen}><ActivityIndicator color={palette.red} size="large" /></SafeAreaView>;
  }
  if (!session) return <AuthenticationScreen initialError={restoreError} onAuthenticated={setSession} />;
  if (session.needsCharacterCreation) {
    return <CharacterCreationScreen onCharacterCreated={(character) => {
      setSession((current) => ({ ...current, character, needsCharacterCreation: false, needsTutorial: true }));
    }} />;
  }
  if (session.needsTutorial) {
    return <TutorialScreen character={session.character} onTutorialCompleted={(character) => {
      setSession((current) => ({ ...current, character, needsTutorial: false }));
    }} />;
  }
  if (showSettings) {
    return <AccountSettingsScreen character={session.character} onBack={() => setShowSettings(false)} onSignedOut={() => {
      setShowSettings(false);
      setSession(null);
    }} user={session.user} />;
  }
  if (selectedEquipmentSlot) return <EquipmentSelectionScreen gear={selectedEquipmentSlot} onBack={() => setSelectedEquipmentSlot(null)} />;
  return <ArenaHomeScreen initialCharacter={session.character} onSelectEquipment={setSelectedEquipmentSlot} />;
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
  safeArea: { flex: 1, backgroundColor: palette.canvas },
  homeSafeArea: { flex: 1, backgroundColor: palette.white },
  loadingScreen: { alignItems: 'center', backgroundColor: palette.canvas, flex: 1, justifyContent: 'center' },
  flex: { flex: 1 },
  authHeader: { alignItems: 'center', minHeight: 58, justifyContent: 'center', paddingHorizontal: 24 },
  authBrand: { color: palette.black, fontSize: 20, fontWeight: '800', letterSpacing: -0.4 },
  content: { flexGrow: 1, justifyContent: 'center', padding: 24, gap: 28 },
  homeContent: { backgroundColor: palette.white, flex: 1 },
  profileSheet: { backgroundColor: palette.white, borderBottomLeftRadius: 46, borderBottomRightRadius: 46, boxShadow: '0 12px 16px rgba(0, 0, 0, 0.14)', gap: 0, paddingHorizontal: 24, paddingBottom: 38, paddingTop: 22 },
  profileHeader: { alignItems: 'center', flexDirection: 'row', gap: 8 },
  profileIdentity: { alignItems: 'center', flex: 1, minWidth: 0 },
  profileName: { alignSelf: 'stretch', color: palette.black, flexShrink: 1, fontSize: 28, fontWeight: '500', letterSpacing: -1.1, textAlign: 'center' },
  profileClass: { color: palette.red, fontSize: 12, fontWeight: '800', letterSpacing: 1.5, marginTop: 2, textTransform: 'uppercase' },
  profileMetric: { alignItems: 'center', gap: 2, width: 62 },
  metricLabel: { color: palette.charcoal, fontSize: 14, fontWeight: '500' },
  metricValue: { color: palette.black, fontSize: 20, fontWeight: '700' },
  experienceTrack: { backgroundColor: palette.line, borderRadius: 99, height: 4, marginTop: 2, overflow: 'hidden', width: '100%' },
  experienceFill: { backgroundColor: palette.red, borderRadius: 99, height: '100%' },
  statsSection: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 20, paddingVertical: 12, rowGap: 10 },
  statCell: { alignItems: 'center', flexBasis: '33.33%', gap: 1 },
  statLabel: { color: palette.gray, fontSize: 11, fontWeight: '700' },
  statValue: { color: palette.black, fontSize: 17, fontWeight: '800', fontVariant: ['tabular-nums'] },
  equipmentGrid: { columnGap: 28, flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginTop: 26, rowGap: 16 },
  equipmentCell: { alignItems: 'center', flexBasis: '42%', gap: 8 },
  equipmentLabel: { color: palette.black, fontSize: 18, fontWeight: '500' },
  emptyEquipmentSlot: { alignItems: 'center', backgroundColor: palette.black, borderRadius: 20, height: 104, justifyContent: 'center', width: 104 },
  emptySlotText: { color: palette.muted, fontSize: 26, fontWeight: '300' },
  homeError: { alignItems: 'center', gap: 4, paddingHorizontal: 24, paddingTop: 8 },
  retryText: { color: palette.red, fontSize: 15, fontWeight: '800' },
  fightArea: { alignItems: 'center', gap: 8, marginTop: 34, paddingBottom: 12, paddingHorizontal: 24, paddingTop: 14 },
  fightButton: { alignItems: 'center', backgroundColor: palette.red, borderRadius: 20, justifyContent: 'center', minHeight: 62, width: '64%' },
  fightButtonText: { color: palette.white, fontSize: 36, fontWeight: '400', letterSpacing: -1 },
  battleCount: { color: palette.black, fontSize: 18, fontWeight: '500' },
  navigationReserve: { flex: 1, minHeight: 92 },
  selectionContent: { flex: 1, padding: 24, gap: 16 },
  selectionHeader: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' },
  selectionLoading: { alignItems: 'center', flex: 1, justifyContent: 'center' },
  inventoryScroll: { flex: 1 },
  inventoryList: { gap: 12, paddingBottom: 16 },
  inventoryItem: { backgroundColor: palette.white, borderColor: palette.line, borderRadius: 14, borderWidth: 1, gap: 4, padding: 16 },
  inventoryName: { color: palette.black, fontSize: 17, fontWeight: '800' },
  inventoryMeta: { color: palette.gray, fontSize: 13, fontWeight: '700', textTransform: 'capitalize' },
  inventoryBonuses: { color: palette.red, fontSize: 13, fontWeight: '800' },
  unequipButton: { alignItems: 'center', backgroundColor: palette.red, borderRadius: 20, justifyContent: 'center', minHeight: 62 },
  unequipText: { color: palette.white, fontSize: 16, fontWeight: '800' },
  selectionError: { alignItems: 'center', gap: 6 },
  characterContent: { padding: 24, gap: 22 },
  tutorialContent: { flexGrow: 1, justifyContent: 'center', padding: 24, gap: 22 },
  hero: { alignItems: 'center' },
  eyebrow: { color: palette.red, fontSize: 12, fontWeight: '800', letterSpacing: 1.5 },
  title: { color: palette.black, fontSize: 34, fontWeight: '800', letterSpacing: -1 },
  pageTitle: { color: palette.black, fontSize: 28, fontWeight: '800', letterSpacing: -0.7 },
  form: { backgroundColor: palette.white, borderColor: palette.line, borderRadius: 20, borderWidth: 1, gap: 16, padding: 20 },
  field: { gap: 7 },
  emailSummary: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' },
  emailSummaryText: { color: palette.charcoal, fontSize: 15, fontWeight: '700' },
  changeEmailText: { color: palette.red, fontSize: 14, fontWeight: '800' },
  label: { color: palette.charcoal, fontSize: 14, fontWeight: '700' },
  input: { backgroundColor: palette.white, borderColor: palette.line, borderRadius: 12, borderWidth: 1, color: palette.black, fontSize: 16, paddingHorizontal: 14, paddingVertical: 13 },
  fieldHint: { color: palette.gray, fontSize: 12 },
  error: { backgroundColor: palette.redSoft, borderColor: '#E9B7B7', borderRadius: 10, borderWidth: 1, color: palette.redDark, fontSize: 14, padding: 12 },
  primaryButton: { alignItems: 'center', backgroundColor: palette.red, borderRadius: 12, minHeight: 50, justifyContent: 'center', paddingHorizontal: 16 },
  secondaryButton: { alignItems: 'center', borderColor: palette.black, borderRadius: 12, borderWidth: 1, minHeight: 50, justifyContent: 'center', marginTop: 8, paddingHorizontal: 16 },
  secondaryButtonText: { color: palette.black, fontSize: 16, fontWeight: '800' },
  buttonPressed: { opacity: 0.7 },
  primaryButtonText: { color: palette.white, fontSize: 16, fontWeight: '800' },
  divider: { alignItems: 'center', flexDirection: 'row', gap: 10 },
  dividerLine: { backgroundColor: palette.line, flex: 1, height: 1 },
  dividerText: { color: palette.gray, fontSize: 12, fontWeight: '700' },
  socialButton: { alignItems: 'center', borderColor: palette.line, borderRadius: 12, borderWidth: 1, minHeight: 50, justifyContent: 'center', paddingHorizontal: 16 },
  socialButtonText: { color: palette.black, fontSize: 16, fontWeight: '700' },
  disabledButton: { backgroundColor: '#EFEFEF', borderColor: palette.line },
  disabledButtonText: { color: palette.muted, fontSize: 16, fontWeight: '700' },
  appleButton: { height: 50, width: '100%' },
  modeSwitch: { alignItems: 'center', padding: 4 },
  footer: { color: palette.red, fontSize: 14, fontWeight: '700', textAlign: 'center' },
  successContent: { flex: 1, justifyContent: 'center', padding: 32, gap: 12 },
  settingsContent: { flexGrow: 1, justifyContent: 'center', padding: 24, gap: 18 },
  settingsHeader: { gap: 4 },
  settingsCard: { backgroundColor: palette.white, borderColor: palette.line, borderRadius: 20, borderWidth: 1, gap: 16, padding: 20 },
  settingsRow: { gap: 4 },
  settingsLabel: { color: palette.gray, fontSize: 13, fontWeight: '700' },
  settingsValue: { color: palette.black, fontSize: 17, fontWeight: '700' },
  dangerButton: { alignItems: 'center', backgroundColor: palette.redSoft, borderColor: '#E9B7B7', borderRadius: 12, borderWidth: 1, minHeight: 50, justifyContent: 'center', paddingHorizontal: 16 },
  dangerButtonText: { color: palette.redDark, fontSize: 16, fontWeight: '800' },
  backButton: { alignItems: 'center', minHeight: 44, justifyContent: 'center', paddingHorizontal: 16 },
  backButtonText: { color: palette.red, fontSize: 15, fontWeight: '700' },
  tutorialCard: { backgroundColor: palette.white, borderColor: palette.line, borderRadius: 20, borderWidth: 1, gap: 14, padding: 22 },
  tutorialStep: { color: palette.red, fontSize: 12, fontWeight: '800', letterSpacing: 1.4 },
  tutorialTitle: { color: palette.black, fontSize: 26, fontWeight: '800', letterSpacing: -0.5 },
  tutorialRule: { alignSelf: 'flex-start', backgroundColor: palette.redSoft, borderRadius: 99, paddingHorizontal: 14, paddingVertical: 9 },
  tutorialRuleText: { color: palette.redDark, fontWeight: '700' },
  previewCard: { alignItems: 'center', backgroundColor: palette.white, borderColor: palette.line, borderRadius: 20, borderWidth: 1, gap: 6, padding: 20 },
  avatarPreview: { alignItems: 'center', borderRadius: 56, height: 112, justifyContent: 'center', width: 112 },
  avatarSymbol: { color: palette.white, fontSize: 48, fontWeight: '800' },
  previewName: { color: palette.black, fontSize: 21, fontWeight: '800', marginTop: 6 },
  previewAppearance: { color: palette.gray, fontSize: 14 },
  appearanceGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  appearanceOption: { alignItems: 'center', borderColor: palette.line, borderRadius: 12, borderWidth: 1, flexBasis: '47%', gap: 7, padding: 10 },
  appearanceOptionSelected: { backgroundColor: palette.redSoft, borderColor: palette.red },
  appearanceSwatch: { alignItems: 'center', borderRadius: 22, height: 44, justifyContent: 'center', width: 44 },
  appearanceSymbol: { color: palette.white, fontSize: 18, fontWeight: '800' },
  appearanceLabel: { color: palette.charcoal, fontSize: 14, fontWeight: '700' },
  appearanceLabelSelected: { color: palette.red },
  successTitle: { color: palette.black, fontSize: 34, fontWeight: '800', letterSpacing: -1 },
  successText: { color: palette.gray, fontSize: 16, lineHeight: 24 },
  comingSoon: { alignSelf: 'flex-start', backgroundColor: palette.redSoft, borderRadius: 99, marginTop: 10, paddingHorizontal: 14, paddingVertical: 9 },
  comingSoonText: { color: palette.redDark, fontWeight: '700' },
});
