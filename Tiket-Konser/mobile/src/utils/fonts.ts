import {
  PlayfairDisplay_600SemiBold,
  PlayfairDisplay_600SemiBold_Italic,
  PlayfairDisplay_700Bold,
} from '@expo-google-fonts/playfair-display';
import {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
} from '@expo-google-fonts/plus-jakarta-sans';
import { Ionicons } from '@expo/vector-icons';
import * as Font from 'expo-font';
import { Platform } from 'react-native';

const EXPO_FONT_STYLE_ID = 'expo-generated-fonts';
let webGuardInstalled = false;

function isFontTimeoutRejection(reason: unknown): boolean {
  if (!reason || typeof reason !== 'object') return false;
  const msg = 'message' in reason ? String((reason as { message?: unknown }).message ?? '') : '';
  const code = 'code' in reason ? String((reason as { code?: unknown }).code ?? '') : '';
  return (
    (code === 'ERR_DOWNLOAD' || msg.includes('Fetching the font family')) &&
    msg.includes('timed out')
  );
}

/**
 * Registers `@font-face` for `ionicons` inside `#expo-generated-fonts` on web before
 * any `<Ionicons>` mounts, so `Font.isLoaded('ionicons')` is immediately `true` and
 * `@expo/vector-icons` never triggers unguarded 12000ms `document.fonts.load` timeouts.
 */
export function ensureWebIoniconsRegistered(): void {
  if (Platform.OS !== 'web' || typeof window === 'undefined' || typeof document === 'undefined') {
    return;
  }

  if (!webGuardInstalled) {
    webGuardInstalled = true;
    window.addEventListener('unhandledrejection', (event) => {
      if (isFontTimeoutRejection(event.reason)) {
        event.preventDefault();
      }
    });
  }

  if (!document.head) return;

  let styleEl = document.getElementById(EXPO_FONT_STYLE_ID) as HTMLStyleElement | null;
  if (!styleEl) {
    styleEl = document.createElement('style');
    styleEl.id = EXPO_FONT_STYLE_ID;
    document.head.appendChild(styleEl);
  }

  const rule =
    '@font-face{font-family:"ionicons";src:url("/fonts/Ionicons.ttf") format("truetype");font-display:swap}';

  try {
    const sheet = styleEl.sheet;
    if (sheet) {
      const hasIonicons = Array.from(sheet.cssRules).some(
        (r) =>
          r instanceof CSSFontFaceRule &&
          r.style.fontFamily.replace(/['"]/g, '').trim().toLowerCase() === 'ionicons'
      );
      if (!hasIonicons) {
        sheet.insertRule(rule, sheet.cssRules.length);
      }
    } else if (!styleEl.textContent?.includes('"ionicons"')) {
      styleEl.appendChild(document.createTextNode(rule));
    }
  } catch {
    if (!styleEl.textContent?.includes('"ionicons"')) {
      styleEl.appendChild(document.createTextNode(rule));
    }
  }

  // Trigger non-blocking browser font fetch in background without expo-font's 12s reject timer.
  if (typeof document.fonts?.load === 'function') {
    document.fonts.load('1em "ionicons"').catch(() => {});
  }
}

export async function loadAppFontsSafely(): Promise<void> {
  ensureWebIoniconsRegistered();

  const fontMap: Record<string, Font.FontSource> =
    Platform.OS === 'web'
      ? {
          PlayfairDisplay_600SemiBold: {
            uri: PlayfairDisplay_600SemiBold as unknown as string,
            display: Font.FontDisplay.SWAP,
          },
          PlayfairDisplay_700Bold: {
            uri: PlayfairDisplay_700Bold as unknown as string,
            display: Font.FontDisplay.SWAP,
          },
          PlayfairDisplay_600SemiBold_Italic: {
            uri: PlayfairDisplay_600SemiBold_Italic as unknown as string,
            display: Font.FontDisplay.SWAP,
          },
          PlusJakartaSans_400Regular: {
            uri: PlusJakartaSans_400Regular as unknown as string,
            display: Font.FontDisplay.SWAP,
          },
          PlusJakartaSans_500Medium: {
            uri: PlusJakartaSans_500Medium as unknown as string,
            display: Font.FontDisplay.SWAP,
          },
          PlusJakartaSans_600SemiBold: {
            uri: PlusJakartaSans_600SemiBold as unknown as string,
            display: Font.FontDisplay.SWAP,
          },
          PlusJakartaSans_700Bold: {
            uri: PlusJakartaSans_700Bold as unknown as string,
            display: Font.FontDisplay.SWAP,
          },
        }
      : {
          PlayfairDisplay_600SemiBold,
          PlayfairDisplay_700Bold,
          PlayfairDisplay_600SemiBold_Italic,
          PlusJakartaSans_400Regular,
          PlusJakartaSans_500Medium,
          PlusJakartaSans_600SemiBold,
          PlusJakartaSans_700Bold,
          ...Ionicons.font,
        };

  const timeoutMs = Platform.OS === 'web' ? 2200 : 4000;

  let timer: ReturnType<typeof setTimeout> | undefined;
  const fallbackTimeout = new Promise<void>((resolve) => {
    timer = setTimeout(resolve, timeoutMs);
  });

  const loadTask = Font.loadAsync(fontMap).catch(() => {});

  await Promise.race([loadTask, fallbackTimeout]);
  if (timer) clearTimeout(timer);
}
