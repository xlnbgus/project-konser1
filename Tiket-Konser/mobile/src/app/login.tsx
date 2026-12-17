import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import React, { useState } from 'react';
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
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppImage } from '@/components/AppImage';
import { Colors, FontFamily, Radius } from '@/constants/theme';
import { useSonata } from '@/context/SonataContext';
import { SONATA_LOGO_IMAGE, SONATA_LOGO_WEB_URI } from '@/data/concerts';
import { LoginFieldErrors, validateLoginInput } from '@/utils/auth';

export default function LoginScreen() {
  const insets = useSafeAreaInsets();
  const { login, showToast } = useSonata();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<LoginFieldErrors>({});
  const [authError, setAuthError] = useState('');

  const handleLogin = async () => {
    if (submitting) return;
    const check = validateLoginInput({ email, password });
    if (!check.valid) {
      setFieldErrors(check.errors);
      setAuthError('');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
      return;
    }

    setFieldErrors({});
    setSubmitting(true);
    const result = await login(email, password);
    setSubmitting(false);

    if (!result.ok) {
      setAuthError(result.error ?? 'Gagal masuk. Periksa kembali email dan kata sandi.');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
      return;
    }

    setAuthError('');
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    showToast('Selamat datang kembali di sonata!', 'success');
  };

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop: Math.max(insets.top + 28, 44),
            paddingBottom: Math.max(insets.bottom + 28, 36),
          },
        ]}>
        <View style={styles.container}>
          {/* Brand Hero */}
          <View style={styles.brandSection}>
            <View style={styles.logoFrame}>
              <AppImage
                source={SONATA_LOGO_IMAGE}
                webUri={SONATA_LOGO_WEB_URI}
                fallbackLabel="S"
                showPlaceholderOnFallback={false}
                style={styles.logoImg}
                resizeMode="cover"
              />
            </View>
            <Text style={styles.kicker}>OFFICIAL CONCERT PASS</Text>
            <Text style={styles.wordmark}>sonata</Text>
            <Text style={styles.subtitle}>
              Masuk ke akun Anda untuk melanjutkan ke layanan resmi sonata.
            </Text>
          </View>

          {/* Clean Production Login Form Card */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Masuk Akun</Text>

            {authError ? (
              <View style={styles.errorBanner}>
                <Ionicons name="alert-circle" size={17} color={Colors.danger} />
                <Text style={styles.errorBannerText}>{authError}</Text>
              </View>
            ) : null}

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Alamat Email</Text>
              <View style={[styles.inputWrap, fieldErrors.email && styles.inputWrapError]}>
                <Ionicons name="mail-outline" size={18} color={Colors.textSubtle} />
                <TextInput
                  value={email}
                  onChangeText={(val) => {
                    setEmail(val);
                    if (fieldErrors.email) setFieldErrors((prev) => ({ ...prev, email: undefined }));
                    if (authError) setAuthError('');
                  }}
                  placeholder="nama@email.com"
                  placeholderTextColor={Colors.textSubtle}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  returnKeyType="next"
                  style={styles.input}
                />
              </View>
              {fieldErrors.email ? (
                <Text style={styles.fieldError}>{fieldErrors.email}</Text>
              ) : null}
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Kata Sandi</Text>
              <View style={[styles.inputWrap, fieldErrors.password && styles.inputWrapError]}>
                <Ionicons name="lock-closed-outline" size={18} color={Colors.textSubtle} />
                <TextInput
                  value={password}
                  onChangeText={(val) => {
                    setPassword(val);
                    if (fieldErrors.password) {
                      setFieldErrors((prev) => ({ ...prev, password: undefined }));
                    }
                    if (authError) setAuthError('');
                  }}
                  placeholder="Masukkan kata sandi"
                  placeholderTextColor={Colors.textSubtle}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  returnKeyType="done"
                  onSubmitEditing={handleLogin}
                  style={styles.input}
                />
                <Pressable
                  onPress={() => setShowPassword((prev) => !prev)}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel={showPassword ? 'Sembunyikan sandi' : 'Tampilkan sandi'}>
                  <Ionicons
                    name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                    size={19}
                    color={Colors.textMuted}
                  />
                </Pressable>
              </View>
              {fieldErrors.password ? (
                <Text style={styles.fieldError}>{fieldErrors.password}</Text>
              ) : null}
            </View>

            <Pressable
              onPress={handleLogin}
              disabled={submitting}
              style={({ pressed }) => [
                styles.primaryBtn,
                (pressed || submitting) && { opacity: 0.85 },
              ]}>
              {submitting ? (
                <ActivityIndicator size="small" color={Colors.navy} />
              ) : (
                <>
                  <Text style={styles.primaryBtnText}>Masuk</Text>
                  <Ionicons name="arrow-forward" size={17} color={Colors.navy} />
                </>
              )}
            </Pressable>
          </View>

          {/* Switch to Register */}
          <View style={styles.switchBox}>
            <Text style={styles.switchPrompt}>Belum punya akun Sonata?</Text>
            <Pressable
              onPress={() => {
                Haptics.selectionAsync().catch(() => {});
                router.push('/register');
              }}
              style={({ pressed }) => [styles.secondaryBtn, pressed && { opacity: 0.9 }]}>
              <Ionicons name="person-add-outline" size={16} color={Colors.gold} />
              <Text style={styles.secondaryBtnText}>Daftar Akun Baru</Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.cream,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  container: {
    width: '100%',
    maxWidth: 440,
    alignSelf: 'center',
    gap: 20,
  },
  brandSection: {
    alignItems: 'center',
    gap: 6,
  },
  logoFrame: {
    width: 68,
    height: 68,
    borderRadius: 20,
    overflow: 'hidden',
    backgroundColor: Colors.navy,
    borderWidth: 1.5,
    borderColor: Colors.gold,
    marginBottom: 6,
  },
  logoImg: {
    width: 68,
    height: 68,
    transform: [{ scale: 1.85 }, { translateY: 3 }],
  },
  kicker: {
    fontFamily: FontFamily.sansBold,
    fontSize: 10,
    letterSpacing: 1.5,
    color: Colors.gold,
  },
  wordmark: {
    fontFamily: FontFamily.serifBold,
    fontSize: 34,
    color: Colors.navy,
    letterSpacing: 1.2,
    lineHeight: 38,
  },
  subtitle: {
    fontFamily: FontFamily.sans,
    fontSize: 13,
    lineHeight: 20,
    color: Colors.textMuted,
    textAlign: 'center',
    maxWidth: 360,
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 20,
    gap: 14,
  },
  cardTitle: {
    fontFamily: FontFamily.serifBold,
    fontSize: 22,
    color: Colors.navy,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.dangerBg,
    borderWidth: 1,
    borderColor: 'rgba(180, 60, 60, 0.32)',
    borderRadius: Radius.sm,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  errorBannerText: {
    flex: 1,
    fontFamily: FontFamily.sansMedium,
    fontSize: 12,
    lineHeight: 17,
    color: Colors.danger,
  },
  fieldGroup: {
    gap: 5,
  },
  label: {
    fontFamily: FontFamily.sansSemiBold,
    fontSize: 12,
    color: Colors.navy,
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Colors.cream,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 13,
    height: 46,
  },
  inputWrapError: {
    borderColor: Colors.danger,
    backgroundColor: Colors.dangerBg,
  },
  input: {
    flex: 1,
    fontFamily: FontFamily.sans,
    fontSize: 14,
    color: Colors.navy,
  },
  fieldError: {
    fontFamily: FontFamily.sansMedium,
    fontSize: 11.5,
    color: Colors.danger,
  },
  primaryBtn: {
    marginTop: 4,
    backgroundColor: Colors.gold,
    borderRadius: Radius.pill,
    paddingVertical: 14,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  primaryBtnText: {
    fontFamily: FontFamily.sansBold,
    fontSize: 15,
    color: Colors.navy,
  },
  switchBox: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 16,
    alignItems: 'center',
    gap: 10,
  },
  switchPrompt: {
    fontFamily: FontFamily.sansMedium,
    fontSize: 13,
    color: Colors.textMuted,
  },
  secondaryBtn: {
    width: '100%',
    backgroundColor: Colors.navy,
    borderRadius: Radius.pill,
    paddingVertical: 13,
    paddingHorizontal: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  secondaryBtnText: {
    fontFamily: FontFamily.sansBold,
    fontSize: 14,
    color: Colors.gold,
  },
});
