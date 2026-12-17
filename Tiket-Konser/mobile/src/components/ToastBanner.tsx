import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Colors, FontFamily, Radius } from '@/constants/theme';
import { useSonata } from '@/context/SonataContext';

export function ToastBanner() {
  const insets = useSafeAreaInsets();
  const { toast, dismissToast } = useSonata();

  if (!toast) return null;

  const isSuccess = toast.tone === 'success';
  const isError = toast.tone === 'error';
  const iconName = isSuccess
    ? 'checkmark-circle'
    : isError
      ? 'alert-circle'
      : 'information-circle';
  const iconColor = isSuccess ? '#7EE2B8' : isError ? '#FCA5A5' : Colors.gold;

  return (
    <View
      pointerEvents="box-none"
      style={[styles.container, { top: Math.max(insets.top + 8, 18) }]}>
      <Pressable
        onPress={dismissToast}
        style={[
          styles.pill,
          isError && styles.pillError,
          isSuccess && styles.pillSuccess,
        ]}>
        <Ionicons name={iconName} size={18} color={iconColor} />
        <Text style={styles.text} numberOfLines={2}>
          {toast.message}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: 20,
    right: 20,
    zIndex: 999,
    alignItems: 'center',
  },
  pill: {
    backgroundColor: Colors.navyDeep,
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderColor: 'rgba(200, 169, 126, 0.45)',
    paddingHorizontal: 16,
    paddingVertical: 11,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    maxWidth: 420,
    shadowColor: '#0D1326',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.22,
    shadowRadius: 14,
    elevation: 8,
  },
  pillSuccess: {
    borderColor: 'rgba(126, 226, 184, 0.45)',
  },
  pillError: {
    backgroundColor: '#5B1A1A',
    borderColor: 'rgba(252, 165, 165, 0.5)',
  },
  text: {
    fontFamily: FontFamily.sansSemiBold,
    fontSize: 12,
    color: Colors.cream,
    flexShrink: 1,
  },
});
