import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { ToastBanner } from '@/components/ToastBanner';
import { Colors } from '@/constants/theme';
import { SonataProvider, useSonata } from '@/context/SonataContext';
import { ensureWebIoniconsRegistered, loadAppFontsSafely } from '@/utils/fonts';

ensureWebIoniconsRegistered();
SplashScreen.preventAutoHideAsync().catch(() => {});

function AppNavigationShell({ fontsReady }: { fontsReady: boolean }) {
  const { hydrated, isAuthenticated } = useSonata();
  const appReady = fontsReady && hydrated;

  useEffect(() => {
    if (appReady) {
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [appReady]);

  if (!appReady) {
    return (
      <View style={styles.bootScreen}>
        <ActivityIndicator size="small" color={Colors.gold} />
      </View>
    );
  }

  return (
    <>
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: Colors.cream },
        }}>
        {/* Unauthenticated Auth Screens */}
        <Stack.Protected guard={!isAuthenticated} redirectTo="/(tabs)">
          <Stack.Screen
            name="login"
            options={{
              animation: 'fade',
            }}
          />
          <Stack.Screen
            name="register"
            options={{
              animation: 'slide_from_right',
            }}
          />
        </Stack.Protected>

        {/* Buyer Screens */}
        <Stack.Protected guard={isAuthenticated} redirectTo="/login">
          <Stack.Screen name="(tabs)" />
          <Stack.Screen
            name="concert/[id]"
            options={{
              animation: 'slide_from_right',
            }}
          />
          <Stack.Screen
            name="checkout"
            options={{
              animation: 'slide_from_right',
            }}
          />
          <Stack.Screen
            name="transaction/[id]"
            options={{
              animation: 'slide_from_bottom',
            }}
          />
        </Stack.Protected>
      </Stack>
      <ToastBanner />
    </>
  );
}

export default function RootLayout() {
  const [fontsReady, setFontsReady] = useState(false);

  useEffect(() => {
    let active = true;
    loadAppFontsSafely().finally(() => {
      if (active) setFontsReady(true);
    });
    return () => {
      active = false;
    };
  }, []);

  return (
    <GestureHandlerRootView style={styles.root}>
      <SonataProvider>
        <StatusBar style="dark" />
        <AppNavigationShell fontsReady={fontsReady} />
      </SonataProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.cream,
  },
  bootScreen: {
    flex: 1,
    backgroundColor: Colors.cream,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
