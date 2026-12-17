import { Ionicons } from '@expo/vector-icons';
import React, { useMemo, useState } from 'react';
import {
  Image,
  ImageProps,
  ImageResizeMode,
  ImageSourcePropType,
  ImageStyle,
  Platform,
  StyleProp,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { Colors, FontFamily } from '@/constants/theme';

const LOCAL_FALLBACK_LOGO = require('../../assets/images/sonata-logo.png');
const WEB_FALLBACK_LOGO_URI = '/images/sonata-logo.png';

export interface AppImageProps {
  source?: ImageSourcePropType | string | null;
  webUri?: string;
  fallbackLabel?: string;
  resizeMode?: ImageResizeMode;
  style?: StyleProp<ImageStyle>;
  accessibilityLabel?: string;
  showPlaceholderOnFallback?: boolean;
  onError?: ImageProps['onError'];
}

function normalizeSource(input?: ImageSourcePropType | string | null): ImageSourcePropType | null {
  if (input == null) return null;
  if (typeof input === 'string') {
    const trimmed = input.trim();
    return trimmed ? { uri: trimmed } : null;
  }
  if (typeof input === 'object' && !Array.isArray(input) && 'uri' in input) {
    const uri = typeof input.uri === 'string' ? input.uri.trim() : '';
    return uri ? { ...input, uri } : null;
  }
  return input;
}

function sourceKey(src: ImageSourcePropType): string {
  if (typeof src === 'number') return `asset:${src}`;
  if (Array.isArray(src)) return `arr:${src.length}`;
  if (typeof src === 'object' && src && 'uri' in src) return `uri:${src.uri ?? ''}`;
  return String(src);
}

export function AppImage({
  source,
  webUri,
  fallbackLabel,
  resizeMode = 'cover',
  style,
  accessibilityLabel,
  showPlaceholderOnFallback = true,
  onError,
}: AppImageProps) {
  const candidates = useMemo<ImageSourcePropType[]>(() => {
    const list: ImageSourcePropType[] = [];
    const seen = new Set<string>();
    const pushUnique = (item: ImageSourcePropType | null) => {
      if (!item) return;
      const key = sourceKey(item);
      if (!seen.has(key)) {
        seen.add(key);
        list.push(item);
      }
    };

    const primary = normalizeSource(source);
    const cleanWebUri = webUri?.trim() ? { uri: webUri.trim() } : null;

    if (Platform.OS === 'web') {
      pushUnique(cleanWebUri);
      pushUnique(primary);
      if (!showPlaceholderOnFallback) {
        pushUnique({ uri: WEB_FALLBACK_LOGO_URI });
      }
    } else {
      pushUnique(primary);
      if (!showPlaceholderOnFallback) {
        pushUnique(LOCAL_FALLBACK_LOGO);
      }
    }

    return list;
  }, [showPlaceholderOnFallback, source, webUri]);

  const candidatesSignature = useMemo(
    () => candidates.map(sourceKey).join('|'),
    [candidates]
  );

  const [attemptState, setAttemptState] = useState<{
    signature: string;
    index: number;
    exhausted: boolean;
  }>({
    signature: candidatesSignature,
    index: 0,
    exhausted: candidates.length === 0,
  });

  const isCurrentSignature = attemptState.signature === candidatesSignature;
  const attemptIndex = isCurrentSignature ? attemptState.index : 0;
  const exhausted =
    candidates.length === 0 || (isCurrentSignature && attemptState.exhausted);

  const activeSource = !exhausted ? candidates[attemptIndex] : undefined;

  const flatStyle = StyleSheet.flatten(style) ?? {};
  const numericWidth = typeof flatStyle.width === 'number' ? flatStyle.width : undefined;
  const numericHeight = typeof flatStyle.height === 'number' ? flatStyle.height : undefined;
  const isCompact =
    (numericWidth !== undefined && numericWidth < 56) ||
    (numericHeight !== undefined && numericHeight < 56);

  if (!activeSource || exhausted) {
    return (
      <View
        accessibilityLabel={accessibilityLabel ?? fallbackLabel ?? 'Gambar konser'}
        style={[styles.placeholderBase, style]}>
        <Ionicons
          name="musical-notes"
          size={isCompact ? 14 : 22}
          color={Colors.gold}
        />
        {!isCompact && fallbackLabel ? (
          <Text style={styles.placeholderText} numberOfLines={2}>
            {fallbackLabel}
          </Text>
        ) : null}
      </View>
    );
  }

  return (
    <Image
      source={activeSource}
      resizeMode={resizeMode}
      accessibilityLabel={accessibilityLabel ?? fallbackLabel}
      style={[styles.imageBase, style]}
      onError={(event) => {
        onError?.(event);
        if (attemptIndex + 1 < candidates.length) {
          setAttemptState({
            signature: candidatesSignature,
            index: attemptIndex + 1,
            exhausted: false,
          });
        } else {
          setAttemptState({
            signature: candidatesSignature,
            index: attemptIndex,
            exhausted: true,
          });
        }
      }}
    />
  );
}

const styles = StyleSheet.create({
  imageBase: {
    backgroundColor: Colors.navyDeep,
    overflow: 'hidden',
  },
  placeholderBase: {
    backgroundColor: Colors.navy,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 6,
    gap: 4,
    overflow: 'hidden',
  },
  placeholderText: {
    fontFamily: FontFamily.sansSemiBold,
    fontSize: 10,
    color: Colors.goldLight,
    textAlign: 'center',
  },
});
