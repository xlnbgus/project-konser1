import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import React from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Colors, FontFamily, Radius } from '@/constants/theme';
import { useSonata } from '@/context/SonataContext';

interface FloatingTabBarProps {
  state: {
    index: number;
    routes: { key: string; name: string }[];
  };
  emitter: {
    emit: (options: {
      type: 'tabPress';
      target: string;
      canPreventDefault: true;
    }) => { defaultPrevented: boolean };
  };
  navigateToTab: (routeKey: string) => void;
}

const TAB_CONFIG: Record<
  string,
  {
    label: string;
    icon: keyof typeof Ionicons.glyphMap;
    iconActive: keyof typeof Ionicons.glyphMap;
  }
> = {
  index: { label: 'Jelajah', icon: 'compass-outline', iconActive: 'compass' },
  jadwal: { label: 'Jadwal', icon: 'calendar-outline', iconActive: 'calendar' },
  tiket: { label: 'Tiket Saya', icon: 'ticket-outline', iconActive: 'ticket' },
  profil: { label: 'Profil', icon: 'person-outline', iconActive: 'person' },
};

export function FloatingTabBar({ state, emitter, navigateToTab }: FloatingTabBarProps) {
  const insets = useSafeAreaInsets();
  const { tickets, pendingTransactions } = useSonata();
  const totalTickets = tickets.reduce((acc, t) => acc + t.quantity, 0);
  const hasPending = pendingTransactions.length > 0;

  return (
    <View
      pointerEvents="box-none"
      style={[
        styles.outer,
        { paddingBottom: Math.max(insets.bottom, Platform.OS === 'ios' ? 14 : 12) },
      ]}>
      <View style={styles.capsule}>
        {state.routes.map((route, index) => {
          const isFocused = state.index === index;
          const cfg = TAB_CONFIG[route.name] ?? {
            label: route.name,
            icon: 'ellipse-outline',
            iconActive: 'ellipse',
          };

          const onPress = () => {
            const event = emitter.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });
            if (!isFocused && !event.defaultPrevented) {
              Haptics.selectionAsync().catch(() => {});
              navigateToTab(route.key);
            }
          };

          return (
            <Pressable
              key={route.key}
              accessibilityRole="button"
              accessibilityState={isFocused ? { selected: true } : {}}
              onPress={onPress}
              style={[styles.tabItem, isFocused && styles.tabItemActive]}>
              <View style={styles.iconWrap}>
                <Ionicons
                  name={isFocused ? cfg.iconActive : cfg.icon}
                  size={20}
                  color={isFocused ? Colors.gold : 'rgba(245, 242, 235, 0.65)'}
                />
                {route.name === 'tiket' && (totalTickets > 0 || hasPending) && (
                  <View style={[styles.badge, totalTickets === 0 && styles.pendingDot]}>
                    {totalTickets > 0 && (
                      <Text style={styles.badgeText}>
                        {totalTickets > 9 ? '9+' : totalTickets}
                      </Text>
                    )}
                  </View>
                )}
              </View>
              <Text
                style={[styles.label, isFocused && styles.labelActive]}
                numberOfLines={1}>
                {cfg.label}
              </Text>
              {isFocused && <View style={styles.activeDot} />}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  capsule: {
    width: '100%',
    maxWidth: 460,
    backgroundColor: Colors.navy,
    borderRadius: Radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: 'rgba(200, 169, 126, 0.25)',
    shadowColor: '#0D1326',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.24,
    shadowRadius: 18,
    elevation: 12,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
    borderRadius: Radius.pill,
    gap: 3,
  },
  tabItemActive: {
    backgroundColor: 'rgba(200, 169, 126, 0.12)',
  },
  iconWrap: {
    position: 'relative',
  },
  badge: {
    position: 'absolute',
    top: -5,
    right: -10,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: Colors.gold,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  badgeText: {
    fontFamily: FontFamily.sansBold,
    fontSize: 9,
    color: Colors.navy,
  },
  pendingDot: {
    minWidth: 10,
    width: 10,
    height: 10,
    borderRadius: 5,
    top: -2,
    right: -4,
    paddingHorizontal: 0,
  },
  label: {
    fontFamily: FontFamily.sansMedium,
    fontSize: 10,
    color: 'rgba(245, 242, 235, 0.65)',
  },
  labelActive: {
    fontFamily: FontFamily.sansBold,
    color: Colors.gold,
  },
  activeDot: {
    width: 14,
    height: 2,
    borderRadius: 1,
    backgroundColor: Colors.gold,
    marginTop: 1,
  },
});
