import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import React, { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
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
import { PendingTransactionBanner } from '@/components/PendingTransactionBanner';
import { Colors, FontFamily, Radius } from '@/constants/theme';
import { useSonata } from '@/context/SonataContext';
import {
  FAQ_ITEMS,
  PROMOS,
  SONATA_LOGO_IMAGE,
  SONATA_LOGO_WEB_URI,
} from '@/data/concerts';
import { formatDateShort, formatRupiah } from '@/utils/format';
import { validateBuyerInput } from '@/utils/transaction';

export default function ProfilScreen() {
  const insets = useSafeAreaInsets();
  const {
    user,
    concerts,
    tickets,
    transactions,
    wishlist,
    isPromoActive,
    togglePromo,
    toggleWishlist,
    updateProfile,
    logout,
    showToast,
    resetDemoData,
  } = useSonata();

  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editName, setEditName] = useState(user.name);
  const [editEmail, setEditEmail] = useState(user.email);
  const [editPhone, setEditPhone] = useState(user.phone);
  const [editNik, setEditNik] = useState(user.nik);
  const [editErrors, setEditErrors] = useState<
    Partial<Record<'name' | 'email' | 'phone' | 'nik', string>>
  >({});

  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);

  const wishlistedConcerts = concerts.filter((c) => wishlist.includes(c.id));
  const totalTicketQty = tickets.reduce((sum, t) => sum + t.quantity, 0);
  const recentTransactions = transactions.slice(0, 3);

  const openEditModal = () => {
    setEditName(user.name);
    setEditEmail(user.email);
    setEditPhone(user.phone);
    setEditNik(user.nik);
    setEditErrors({});
    setEditModalOpen(true);
  };

  const handleSaveProfile = () => {
    const check = validateBuyerInput({
      name: editName,
      email: editEmail,
      phone: editPhone,
      nik: editNik,
    });
    if (!check.valid) {
      setEditErrors(check.errors);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
      return;
    }
    updateProfile({
      name: editName.trim(),
      email: editEmail.trim(),
      phone: editPhone.trim(),
      nik: editNik.trim(),
    });
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    showToast('Profil pemesan diperbarui', 'success');
    setEditModalOpen(false);
  };

  const handleReset = () => {
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      const ok = window.confirm(
        'Reset Data Uji Coba? Semua tiket, transaksi, wishlist, dan promo aktif akan kembali ke kondisi awal.'
      );
      if (ok) {
        resetDemoData().catch(() => {});
      }
      return;
    }
    Alert.alert(
      'Reset Data Uji Coba?',
      'Semua tiket yang dibeli, riwayat transaksi, wishlist, dan promo aktif akan dikembalikan ke kondisi awal.',
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Reset',
          style: 'destructive',
          onPress: async () => {
            await resetDemoData();
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
          },
        },
      ]
    );
  };

  return (
    <View style={styles.screen}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingTop: insets.top + 14,
          paddingBottom: 120,
          paddingHorizontal: 20,
        }}>
        {/* Profile Card */}
        <View style={styles.profileCard}>
          <View style={styles.profileTop}>
            <View style={styles.avatarWrap}>
              <AppImage
                source={SONATA_LOGO_IMAGE}
                webUri={SONATA_LOGO_WEB_URI}
                fallbackLabel="S"
                showPlaceholderOnFallback={false}
                style={styles.avatarLogo}
                resizeMode="cover"
              />
            </View>
            <View style={{ flex: 1 }}>
              <View style={styles.memberBadge}>
                <Text style={styles.memberBadgeText}>{user.tier.toUpperCase()}</Text>
              </View>
              <Text style={styles.userName} numberOfLines={1}>
                {user.name}
              </Text>
              <Text style={styles.userEmail} numberOfLines={1}>
                {user.email}
              </Text>
              <Text style={styles.userPhone}>{user.phone}</Text>
            </View>
            <Pressable onPress={openEditModal} style={styles.editBtn} hitSlop={8}>
              <Ionicons name="create-outline" size={16} color={Colors.navy} />
            </Pressable>
          </View>

          <View style={styles.statsRow}>
            <Pressable onPress={() => router.replace('/(tabs)/tiket')} style={styles.statBox}>
              <Text style={styles.statNum}>{totalTicketQty}</Text>
              <Text style={styles.statLabel}>Tiket Aktif</Text>
            </Pressable>
            <View style={styles.statDivider} />
            <Pressable onPress={() => router.replace('/(tabs)/tiket')} style={styles.statBox}>
              <Text style={styles.statNum}>{transactions.length}</Text>
              <Text style={styles.statLabel}>Transaksi</Text>
            </Pressable>
            <View style={styles.statDivider} />
            <View style={styles.statBox}>
              <Text style={styles.statNum}>{wishlistedConcerts.length}</Text>
              <Text style={styles.statLabel}>Wishlist</Text>
            </View>
          </View>
        </View>

        <PendingTransactionBanner horizontalMargin={0} />

        {/* Recent Transactions Section */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Riwayat Transaksi</Text>
          {transactions.length > 0 && (
            <Pressable onPress={() => router.replace('/(tabs)/tiket')}>
              <Text style={styles.sectionLink}>Semua ({transactions.length})</Text>
            </Pressable>
          )}
        </View>

        {recentTransactions.length === 0 ? (
          <View style={styles.emptyCard}>
            <Ionicons name="receipt-outline" size={22} color={Colors.textSubtle} />
            <Text style={styles.emptyText}>
              Belum ada transaksi. Pilih konser favoritmu di tab Jelajah untuk memulai pembelian!
            </Text>
          </View>
        ) : (
          <View style={styles.listGap}>
            {recentTransactions.map((tx) => {
              const isPaid = tx.status === 'paid';
              const isPending = tx.status === 'pending';
              return (
                <Pressable
                  key={tx.id}
                  onPress={() => {
                    Haptics.selectionAsync().catch(() => {});
                    router.push(`/transaction/${tx.id}`);
                  }}
                  style={styles.txItem}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.txOrder}>{tx.orderCode}</Text>
                    <Text style={styles.txTitle} numberOfLines={1}>
                      {tx.concertShortTitle} ({tx.quantity}×)
                    </Text>
                    <Text style={styles.txSub}>
                      {tx.paymentLabel} • {formatRupiah(tx.total)}
                    </Text>
                  </View>
                  <View
                    style={[
                      styles.txStatusPill,
                      isPaid && { backgroundColor: Colors.successBg },
                      isPending && { backgroundColor: Colors.warningBg },
                    ]}>
                    <Text
                      style={[
                        styles.txStatusText,
                        isPaid && { color: Colors.success },
                        isPending && { color: Colors.warning },
                      ]}>
                      {isPaid ? 'Lunas' : isPending ? 'Bayar' : 'Batal'}
                    </Text>
                  </View>
                </Pressable>
              );
            })}
          </View>
        )}

        {/* Wishlist Section */}
        <View style={[styles.sectionHeader, { marginTop: 24 }]}>
          <Text style={styles.sectionTitle}>Konser Wishlist</Text>
          <Text style={styles.sectionCaption}>{wishlistedConcerts.length} tersimpan</Text>
        </View>

        {wishlistedConcerts.length === 0 ? (
          <View style={styles.emptyCard}>
            <Ionicons name="heart-outline" size={22} color={Colors.textSubtle} />
            <Text style={styles.emptyText}>
              Belum ada konser di wishlist. Ketuk ikon hati pada konser favoritmu!
            </Text>
          </View>
        ) : (
          <View style={styles.listGap}>
            {wishlistedConcerts.map((concert) => (
              <Pressable
                key={concert.id}
                onPress={() => router.push(`/concert/${concert.id}`)}
                style={styles.wishItem}>
                <AppImage
                  source={concert.image}
                  webUri={concert.webImage}
                  fallbackLabel={concert.shortTitle}
                  style={styles.wishThumb}
                  resizeMode="cover"
                />
                <View style={{ flex: 1 }}>
                  <Text style={styles.wishTitle} numberOfLines={1}>
                    {concert.title}
                  </Text>
                  <Text style={styles.wishMeta}>
                    {formatDateShort(concert.date)} • {concert.city}
                  </Text>
                  <Text style={styles.wishPrice}>Mulai {formatRupiah(concert.basePrice)}</Text>
                </View>
                <Pressable
                  onPress={(e) => {
                    e.stopPropagation();
                    Haptics.selectionAsync().catch(() => {});
                    toggleWishlist(concert.id);
                  }}
                  hitSlop={8}>
                  <Ionicons name="heart" size={20} color={Colors.danger} />
                </Pressable>
              </Pressable>
            ))}
          </View>
        )}

        {/* Promos Section */}
        <View style={[styles.sectionHeader, { marginTop: 24 }]}>
          <Text style={styles.sectionTitle}>Promo Pembeli</Text>
          <Text style={styles.sectionCaption}>Otomatis di checkout</Text>
        </View>

        <View style={styles.listGap}>
          {PROMOS.map((promo) => {
            const active = isPromoActive(promo.id);
            return (
              <View key={promo.id} style={styles.promoItem}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.promoTitle}>
                    {promo.title} — {promo.benefit}
                  </Text>
                  <Text style={styles.promoSub}>
                    {promo.description} (Kode: {promo.code})
                  </Text>
                </View>
                <Pressable
                  onPress={() => {
                    Haptics.selectionAsync().catch(() => {});
                    togglePromo(promo.id);
                  }}
                  style={[styles.promoToggle, active && styles.promoToggleActive]}>
                  <Text style={[styles.promoToggleText, active && { color: Colors.navy }]}>
                    {active ? 'Aktif ✓' : 'Aktifkan'}
                  </Text>
                </Pressable>
              </View>
            );
          })}
        </View>

        {/* FAQ Accordion */}
        <View style={[styles.sectionHeader, { marginTop: 24 }]}>
          <Text style={styles.sectionTitle}>Pusat Bantuan (FAQ)</Text>
          <Text style={styles.sectionCaption}>Info transaksi & gate</Text>
        </View>

        <View style={styles.listGap}>
          {FAQ_ITEMS.map((item, idx) => {
            const open = openFaqIdx === idx;
            return (
              <Pressable
                key={item.q}
                onPress={() => {
                  Haptics.selectionAsync().catch(() => {});
                  setOpenFaqIdx(open ? null : idx);
                }}
                style={styles.faqItem}>
                <View style={styles.faqHead}>
                  <Text style={styles.faqQuestion}>{item.q}</Text>
                  <Ionicons
                    name={open ? 'chevron-up' : 'chevron-down'}
                    size={16}
                    color={Colors.navy}
                  />
                </View>
                {open && <Text style={styles.faqAnswer}>{item.a}</Text>}
              </Pressable>
            );
          })}
        </View>

        {/* Reset Demo State */}
        <Pressable onPress={handleReset} style={styles.resetBtn}>
          <Ionicons name="refresh-outline" size={16} color={Colors.textMuted} />
          <Text style={styles.resetText}>Reset Data Uji Coba (0 Tiket & Kuota 100%)</Text>
        </Pressable>

        {/* Logout Button */}
        <Pressable
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
            logout();
          }}
          style={({ pressed }) => [styles.logoutBtn, pressed && { opacity: 0.9 }]}>
          <Ionicons name="log-out-outline" size={17} color={Colors.danger} />
          <Text style={styles.logoutText}>Keluar Akun ({user.email})</Text>
        </Pressable>
      </ScrollView>

      {/* Edit Buyer Profile Modal */}
      <Modal
        visible={editModalOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setEditModalOpen(false)}>
        <KeyboardAvoidingView
          style={styles.modalBackdrop}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <Pressable style={{ flex: 1 }} onPress={() => setEditModalOpen(false)} />
          <View style={styles.modalSheet}>
            <View style={styles.sheetHandle} />
            <Text style={styles.modalTitle}>Edit Profil Pemesan</Text>
            <Text style={styles.modalSub}>
              Data ini otomatis mengisi formulir checkout tiketmu.
            </Text>

            <View style={{ gap: 10 }}>
              <View style={styles.fieldGroup}>
                <Text style={styles.inputLabel}>Nama Lengkap *</Text>
                <TextInput
                  value={editName}
                  onChangeText={setEditName}
                  placeholder="Nama sesuai KTP/SIM"
                  placeholderTextColor={Colors.textSubtle}
                  style={styles.input}
                />
                {editErrors.name && <Text style={styles.errText}>{editErrors.name}</Text>}
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.inputLabel}>Alamat Email *</Text>
                <TextInput
                  value={editEmail}
                  onChangeText={setEditEmail}
                  placeholder="nama@email.com"
                  placeholderTextColor={Colors.textSubtle}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  style={styles.input}
                />
                {editErrors.email && <Text style={styles.errText}>{editErrors.email}</Text>}
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.inputLabel}>Nomor WhatsApp / HP *</Text>
                <TextInput
                  value={editPhone}
                  onChangeText={(v) => setEditPhone(v.replace(/\D/g, '').slice(0, 15))}
                  placeholder="08xxxxxxxxxx"
                  placeholderTextColor={Colors.textSubtle}
                  keyboardType="phone-pad"
                  style={styles.input}
                />
                {editErrors.phone && <Text style={styles.errText}>{editErrors.phone}</Text>}
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.inputLabel}>NIK KTP Default (Opsional)</Text>
                <TextInput
                  value={editNik}
                  onChangeText={(v) => setEditNik(v.replace(/\D/g, '').slice(0, 16))}
                  placeholder="16 digit NIK"
                  placeholderTextColor={Colors.textSubtle}
                  keyboardType="number-pad"
                  maxLength={16}
                  style={styles.input}
                />
                {editErrors.nik && <Text style={styles.errText}>{editErrors.nik}</Text>}
              </View>
            </View>

            <Pressable onPress={handleSaveProfile} style={styles.saveBtn}>
              <Text style={styles.saveBtnText}>Simpan Profil</Text>
            </Pressable>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.cream,
  },
  profileCard: {
    backgroundColor: Colors.navy,
    borderRadius: Radius.lg,
    padding: 20,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: Colors.gold,
    gap: 18,
  },
  profileTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  avatarWrap: {
    width: 60,
    height: 60,
    borderRadius: 18,
    overflow: 'hidden',
    backgroundColor: Colors.navyDeep,
    borderWidth: 1.5,
    borderColor: Colors.gold,
  },
  avatarLogo: {
    width: 60,
    height: 60,
    transform: [{ scale: 1.85 }, { translateY: 3 }],
  },
  memberBadge: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(200, 169, 126, 0.2)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    marginBottom: 4,
  },
  memberBadgeText: {
    fontFamily: FontFamily.sansBold,
    fontSize: 9,
    letterSpacing: 1,
    color: Colors.gold,
  },
  userName: {
    fontFamily: FontFamily.serifBold,
    fontSize: 21,
    color: Colors.white,
  },
  userEmail: {
    fontFamily: FontFamily.sans,
    fontSize: 12,
    color: Colors.goldLight,
  },
  userPhone: {
    fontFamily: FontFamily.sans,
    fontSize: 11,
    color: 'rgba(245, 242, 235, 0.72)',
    marginTop: 1,
  },
  editBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: Colors.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statsRow: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: Radius.md,
    paddingVertical: 12,
  },
  statBox: {
    flex: 1,
    alignItems: 'center',
  },
  statNum: {
    fontFamily: FontFamily.serifBold,
    fontSize: 20,
    color: Colors.gold,
  },
  statLabel: {
    fontFamily: FontFamily.sans,
    fontSize: 11,
    color: Colors.cream,
    marginTop: 2,
  },
  statDivider: {
    width: 1,
    backgroundColor: 'rgba(200, 169, 126, 0.25)',
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginBottom: 12,
  },
  sectionTitle: {
    fontFamily: FontFamily.serifBold,
    fontSize: 20,
    color: Colors.navy,
  },
  sectionCaption: {
    fontFamily: FontFamily.sansMedium,
    fontSize: 12,
    color: Colors.textSubtle,
  },
  sectionLink: {
    fontFamily: FontFamily.sansBold,
    fontSize: 12,
    color: Colors.gold,
  },
  emptyCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 18,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  emptyText: {
    flex: 1,
    fontFamily: FontFamily.sans,
    fontSize: 13,
    lineHeight: 19,
    color: Colors.textMuted,
  },
  listGap: {
    gap: 10,
  },
  txItem: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 13,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  txOrder: {
    fontFamily: FontFamily.sansBold,
    fontSize: 10,
    color: Colors.gold,
    letterSpacing: 0.6,
  },
  txTitle: {
    fontFamily: FontFamily.serifBold,
    fontSize: 15,
    color: Colors.navy,
    marginTop: 1,
  },
  txSub: {
    fontFamily: FontFamily.sans,
    fontSize: 11.5,
    color: Colors.textMuted,
    marginTop: 2,
  },
  txStatusPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.pill,
    backgroundColor: Colors.dangerBg,
  },
  txStatusText: {
    fontFamily: FontFamily.sansBold,
    fontSize: 11,
    color: Colors.danger,
  },
  wishItem: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  wishThumb: {
    width: 58,
    height: 58,
    borderRadius: 10,
  },
  wishTitle: {
    fontFamily: FontFamily.serifBold,
    fontSize: 15,
    color: Colors.navy,
  },
  wishMeta: {
    fontFamily: FontFamily.sans,
    fontSize: 12,
    color: Colors.textMuted,
    marginTop: 2,
  },
  wishPrice: {
    fontFamily: FontFamily.sansBold,
    fontSize: 12,
    color: Colors.gold,
    marginTop: 3,
  },
  promoItem: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  promoTitle: {
    fontFamily: FontFamily.sansBold,
    fontSize: 14,
    color: Colors.navy,
  },
  promoSub: {
    fontFamily: FontFamily.sans,
    fontSize: 12,
    color: Colors.textMuted,
    marginTop: 2,
  },
  promoToggle: {
    backgroundColor: Colors.navy,
    borderRadius: Radius.pill,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  promoToggleActive: {
    backgroundColor: Colors.gold,
  },
  promoToggleText: {
    fontFamily: FontFamily.sansBold,
    fontSize: 12,
    color: Colors.white,
  },
  faqItem: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 14,
    gap: 8,
  },
  faqHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },
  faqQuestion: {
    flex: 1,
    fontFamily: FontFamily.sansSemiBold,
    fontSize: 13.5,
    color: Colors.navy,
  },
  faqAnswer: {
    fontFamily: FontFamily.sans,
    fontSize: 12.5,
    lineHeight: 19,
    color: Colors.textMuted,
  },
  resetBtn: {
    marginTop: 28,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  resetText: {
    fontFamily: FontFamily.sansMedium,
    fontSize: 12,
    color: Colors.textMuted,
  },
  logoutBtn: {
    marginTop: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingVertical: 13,
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderColor: 'rgba(180, 60, 60, 0.32)',
    backgroundColor: Colors.dangerBg,
  },
  logoutText: {
    fontFamily: FontFamily.sansBold,
    fontSize: 12.5,
    color: Colors.danger,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(17,25,46,0.52)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: Colors.cream,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: 22,
    paddingBottom: 34,
  },
  sheetHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.border,
    alignSelf: 'center',
    marginBottom: 14,
  },
  modalTitle: {
    fontFamily: FontFamily.serifBold,
    fontSize: 22,
    color: Colors.navy,
  },
  modalSub: {
    fontFamily: FontFamily.sans,
    fontSize: 12.5,
    color: Colors.textMuted,
    marginTop: 3,
    marginBottom: 16,
  },
  fieldGroup: {
    gap: 4,
  },
  inputLabel: {
    fontFamily: FontFamily.sansSemiBold,
    fontSize: 12,
    color: Colors.navy,
  },
  input: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 13,
    paddingVertical: 10,
    fontFamily: FontFamily.sans,
    fontSize: 14,
    color: Colors.navy,
  },
  errText: {
    fontFamily: FontFamily.sansMedium,
    fontSize: 11.5,
    color: Colors.danger,
  },
  saveBtn: {
    marginTop: 18,
    backgroundColor: Colors.gold,
    borderRadius: Radius.pill,
    paddingVertical: 14,
    alignItems: 'center',
  },
  saveBtnText: {
    fontFamily: FontFamily.sansBold,
    fontSize: 15,
    color: Colors.navy,
  },
});
