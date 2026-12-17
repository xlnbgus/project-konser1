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
import { RegisterFieldErrors, validateRegisterInput } from '@/utils/auth';

export default function RegisterScreen() {
  const insets = useSafeAreaInsets();
  const { register, showToast } = useSonata();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<RegisterFieldErrors>({});
  const [formError, setFormError] = useState('');

  const handleRegister = async () => {
    if (submitting) return;
    const check = validateRegisterInput({
      name,
      email,
      phone,
      password,
      confirmPassword,
    });

    if (!check.valid) {
      setErrors(check.errors);
      setFormError('');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
      return;
    }

    setErrors({});
    setSubmitting(true);
    const result = await register({
      name,
      email,
      phone,
      password,
    });
    setSubmitting(false);

    if (!result.ok) {
      if (result.field === 'email') {
        setErrors({ email: result.error });
      } else {
        setFormError(result.error ?? 'Pendaftaran gagal. Silakan coba lagi.');
      }
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
      return;
    }

    setFormError('');
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    showToast('Pendaftaran berhasil! Silakan masuk dengan email & kata sandimu.', 'success');
    router.replace('/login');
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
            paddingTop: Math.max(insets.top + 18, 32),
            paddingBottom: Math.max(insets.bottom + 28, 36),
          },
        ]}>
        <View style={styles.container}>
          {/* Top Bar */}
          <View style={styles.topRow}>
            <Pressable
              onPress={() => {
                Haptics.selectionAsync().catch(() => {});
                if (router.canGoBack()) {
                  router.back();
                } else {
                  router.replace('/login');
                }
              }}
              style={styles.backBtn}
              hitSlop={8}>
              <Ionicons name="arrow-back" size={19} color={Colors.navy} />
            </Pressable>

            <View style={styles.brandMini}>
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
              <Text style={styles.brandWordmark}>sonata</Text>
            </View>

            <View style={{ width: 38 }} />
          </View>

          {/* Heading */}
          <View style={styles.headingBox}>
            <Text style={styles.kicker}>KEANGGOTAAN BARU</Text>
            <Text style={styles.title}>Daftar Akun Sonata</Text>
            <Text style={styles.subtitle}>
              Buat akun pemesan resmi untuk akses cepat checkout tiket dan dompet e-tiket konsermu.
            </Text>
          </View>

          {/* Form Card */}
          <View style={styles.card}>
            {formError ? (
              <View style={styles.errorBanner}>
                <Ionicons name="alert-circle" size={17} color={Colors.danger} />
                <Text style={styles.errorBannerText}>{formError}</Text>
              </View>
            ) : null}

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Nama Lengkap (Sesuai KTP/SIM) *</Text>
              <View style={[styles.inputWrap, errors.name && styles.inputWrapError]}>
                <Ionicons name="person-outline" size={18} color={Colors.textSubtle} />
                <TextInput
                  value={name}
                  onChangeText={(val) => {
                    setName(val);
                    if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
                  }}
                  placeholder="Contoh: Nabil Pratama"
                  placeholderTextColor={Colors.textSubtle}
                  returnKeyType="next"
                  style={styles.input}
                />
              </View>
              {errors.name ? <Text style={styles.fieldError}>{errors.name}</Text> : null}
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Alamat Email *</Text>
              <View style={[styles.inputWrap, errors.email && styles.inputWrapError]}>
                <Ionicons name="mail-outline" size={18} color={Colors.textSubtle} />
                <TextInput
                  value={email}
                  onChangeText={(val) => {
                    setEmail(val);
                    if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }));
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
              {errors.email ? <Text style={styles.fieldError}>{errors.email}</Text> : null}
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Nomor WhatsApp / HP *</Text>
              <View style={[styles.inputWrap, errors.phone && styles.inputWrapError]}>
                <Ionicons name="call-outline" size={18} color={Colors.textSubtle} />
                <TextInput
                  value={phone}
                  onChangeText={(val) => {
                    setPhone(val.replace(/\D/g, '').slice(0, 15));
                    if (errors.phone) setErrors((prev) => ({ ...prev, phone: undefined }));
                  }}
                  placeholder="08xxxxxxxxxx"
                  placeholderTextColor={Colors.textSubtle}
                  keyboardType="phone-pad"
                  returnKeyType="next"
                  style={styles.input}
                />
              </View>
              {errors.phone ? <Text style={styles.fieldError}>{errors.phone}</Text> : null}
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Kata Sandi *</Text>
              <View style={[styles.inputWrap, errors.password && styles.inputWrapError]}>
                <Ionicons name="lock-closed-outline" size={18} color={Colors.textSubtle} />
                <TextInput
                  value={password}
                  onChangeText={(val) => {
                    setPassword(val);
                    if (errors.password) setErrors((prev) => ({ ...prev, password: undefined }));
                  }}
                  placeholder="Minimal 6 karakter"
                  placeholderTextColor={Colors.textSubtle}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  returnKeyType="next"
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
              {errors.password ? <Text style={styles.fieldError}>{errors.password}</Text> : null}
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Konfirmasi Kata Sandi *</Text>
              <View style={[styles.inputWrap, errors.confirmPassword && styles.inputWrapError]}>
                <Ionicons name="shield-checkmark-outline" size={18} color={Colors.textSubtle} />
                <TextInput
                  value={confirmPassword}
                  onChangeText={(val) => {
                    setConfirmPassword(val);
                    if (errors.confirmPassword) {
                      setErrors((prev) => ({ ...prev, confirmPassword: undefined }));
                    }
                  }}
                  placeholder="Ulangi kata sandi"
                  placeholderTextColor={Colors.textSubtle}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  returnKeyType="done"
                  onSubmitEditing={handleRegister}
                  style={styles.input}
                />
              </View>
              {errors.confirmPassword ? (
                <Text style={styles.fieldError}>{errors.confirmPassword}</Text>
              ) : null}
            </View>

            <Pressable
              onPress={handleRegister}
              disabled={submitting}
              style={({ pressed }) => [
                styles.primaryBtn,
                (pressed || submitting) && { opacity: 0.85 },
              ]}>
              {submitting ? (
                <ActivityIndicator size="small" color={Colors.navy} />
              ) : (
                <>
                  <Text style={styles.primaryBtnText}>Daftar Akun</Text>
                  <Ionicons name="arrow-forward" size={17} color={Colors.navy} />
                </>
              )}
            </Pressable>
          </View>

          {/* Switch to Login */}
          <View style={styles.switchRow}>
            <Text style={styles.switchText}>Sudah punya akun Sonata?</Text>
            <Pressable
              onPress={() => {
                Haptics.selectionAsync().catch(() => {});
                router.replace('/login');
              }}
              hitSlop={8}>
              <Text style={styles.switchLink}>Masuk di sini</Text>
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
    paddingHorizontal: 20,
  },
  container: {
    width: '100%',
    maxWidth: 440,
    alignSelf: 'center',
    gap: 16,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandMini: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  logoFrame: {
    width: 34,
    height: 34,
    borderRadius: 10,
    overflow: 'hidden',
    backgroundColor: Colors.navy,
    borderWidth: 1,
    borderColor: Colors.gold,
  },
  logoImg: {
    width: 34,
    height: 34,
    transform: [{ scale: 1.85 }, { translateY: 2 }],
  },
  brandWordmark: {
    fontFamily: FontFamily.serifBold,
    fontSize: 22,
    color: Colors.navy,
    letterSpacing: 1,
  },
  headingBox: {
    gap: 4,
  },
  kicker: {
    fontFamily: FontFamily.sansBold,
    fontSize: 10,
    letterSpacing: 1.4,
    color: Colors.gold,
  },
  title: {
    fontFamily: FontFamily.serifBold,
    fontSize: 28,
    color: Colors.navy,
  },
  subtitle: {
    fontFamily: FontFamily.sans,
    fontSize: 13,
    lineHeight: 19,
    color: Colors.textMuted,
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 20,
    gap: 13,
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
    marginTop: 6,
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
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 6,
  },
  switchText: {
    fontFamily: FontFamily.sans,
    fontSize: 13,
    color: Colors.textMuted,
  },
  switchLink: {
    fontFamily: FontFamily.sansBold,
    fontSize: 13,
    color: Colors.navy,
    textDecorationLine: 'underline',
  },
});
