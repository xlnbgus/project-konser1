import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Animated,
  Easing,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { QrMatrix } from '@/components/QrMatrix';
import { Colors, FontFamily, Radius } from '@/constants/theme';
import { useSonata } from '@/context/SonataContext';
import { formatDateShort, formatDateTimeShort, formatRupiah } from '@/utils/format';
import {
  buildReceiptShareText,
  formatRemainingTimer,
  getRemainingSeconds,
} from '@/utils/transaction';

export default function TransactionScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const {
    tickets,
    getTransactionById,
    completeTransaction,
    cancelTransaction,
    expireTransaction,
    showToast,
  } = useSonata();

  const tx = id ? getTransactionById(id) : undefined;
  const linkedTicket = tx?.ticketId
    ? tickets.find((t) => t.id === tx.ticketId)
    : undefined;

  const [secondsLeft, setSecondsLeft] = useState(() =>
    tx ? getRemainingSeconds(tx.expiresAt) : 0
  );
  const [processingPhase, setProcessingPhase] = useState<'idle' | 'verifying' | 'printing'>(
    'idle'
  );
  const [justPaid, setJustPaid] = useState(false);
  const [copiedVa, setCopiedVa] = useState(false);

  // Card 3DS OTP state
  const [otpRequested, setOtpRequested] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [otpError, setOtpError] = useState('');

  const [printSlide] = useState(() => new Animated.Value(-180));
  const [printOpacity] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (!tx || tx.status !== 'pending') return;
    const updateRemaining = () => {
      const rem = getRemainingSeconds(tx.expiresAt);
      setSecondsLeft(rem);
      if (rem <= 0) {
        expireTransaction(tx.id);
      }
    };
    updateRemaining();
    const timer = setInterval(updateRemaining, 1000);
    return () => clearInterval(timer);
  }, [expireTransaction, tx]);

  const handleCopyValue = async (value: string, label: string) => {
    Haptics.selectionAsync().catch(() => {});
    if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.clipboard) {
      try {
        await navigator.clipboard.writeText(value.replace(/\s+/g, ''));
      } catch {
        // Fallback silently
      }
    }
    setCopiedVa(true);
    showToast(`${label} disalin: ${value}`, 'success');
    setTimeout(() => setCopiedVa(false), 2200);
  };

  const handleRequestOtp = () => {
    Haptics.selectionAsync().catch(() => {});
    setOtpRequested(true);
    setOtpCode('123456');
    setOtpError('');
    showToast('Kode OTP 3DS terkirim (simulasi: 123456)', 'success');
  };

  const handleConfirmPayment = async () => {
    if (!tx || tx.status !== 'pending') return;

    if (tx.paymentChannel === 'card') {
      const cleanOtp = otpCode.replace(/\D/g, '');
      if (cleanOtp.length !== 6) {
        setOtpError('Masukkan 6 digit kode OTP 3DS (atau ketuk Kirim OTP).');
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
        return;
      }
      setOtpError('');
    }

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    setProcessingPhase('verifying');

    const result = await completeTransaction(tx.id);
    if (!result) {
      setProcessingPhase('idle');
      showToast('Transaksi tidak dapat diproses atau sudah kedaluwarsa.', 'error');
      return;
    }

    setProcessingPhase('printing');
    printSlide.setValue(-170);
    printOpacity.setValue(1);

    Animated.timing(printSlide, {
      toValue: 0,
      duration: 1150,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start(() => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      setProcessingPhase('idle');
      setJustPaid(true);
    });
  };

  const handleCancelTransaction = () => {
    if (!tx || tx.status !== 'pending') return;
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      const ok = window.confirm('Batalkan transaksi ini? Kuota tiket tidak akan dikunci lagi.');
      if (ok) cancelTransaction(tx.id);
      return;
    }
    Alert.alert(
      'Batalkan Transaksi?',
      'Pesanan ini akan dibatalkan dan kamu perlu mengulang checkout untuk membeli tiket.',
      [
        { text: 'Tetap Bayar', style: 'cancel' },
        {
          text: 'Batalkan',
          style: 'destructive',
          onPress: () => cancelTransaction(tx.id),
        },
      ]
    );
  };

  const handleShareReceipt = async () => {
    if (!tx) return;
    Haptics.selectionAsync().catch(() => {});
    const receiptText = buildReceiptShareText({
      orderCode: tx.orderCode,
      concertTitle: tx.concertTitle,
      concertDate: tx.concertDate,
      concertTime: tx.concertTime,
      concertVenue: tx.concertVenue,
      concertCity: tx.concertCity,
      tierName: tx.tierName,
      quantity: tx.quantity,
      seatNumbers: linkedTicket?.seatNumbers,
      ticketCode: tx.ticketCode,
      buyerName: tx.buyer.name,
      paymentLabel: tx.paymentLabel,
      subtotal: tx.subtotal,
      discountAmount: tx.discountAmount,
      adminFee: tx.adminFee,
      adminFeeWaived: tx.adminFeeWaived,
      total: tx.total,
      paidAt: tx.paidAt,
    });
    try {
      await Share.share({ message: receiptText });
    } catch {
      // ignore cancel
    }
  };

  if (!tx) {
    return (
      <View style={[styles.screen, styles.centered, { paddingTop: insets.top }]}>
        <Ionicons name="receipt-outline" size={44} color={Colors.textSubtle} />
        <Text style={styles.missingTitle}>Transaksi Tidak Ditemukan</Text>
        <Text style={styles.missingSub}>
          Riwayat transaksi ini tidak tersedia atau sudah dihapus.
        </Text>
        <Pressable onPress={() => router.replace('/(tabs)')} style={styles.primaryBtn}>
          <Text style={styles.primaryBtnText}>Kembali ke Jelajah</Text>
        </Pressable>
      </View>
    );
  }

  // Processing / Printing Animation Screen
  if (processingPhase !== 'idle') {
    return (
      <View style={[styles.screen, styles.printingScreen, { paddingTop: insets.top + 20 }]}>
        <Text style={styles.kicker}>
          {processingPhase === 'verifying' ? 'MEMVERIFIKASI PEMBAYARAN' : 'MENCETAK E-TIKET'}
        </Text>
        <Text style={styles.printingTitle}>
          {processingPhase === 'verifying'
            ? 'Mengonfirmasi transaksi...'
            : 'Menyiapkan pas konsermu...'}
        </Text>

        {processingPhase === 'verifying' ? (
          <View style={styles.verifyBox}>
            <ActivityIndicator size="large" color={Colors.gold} />
            <Text style={styles.verifySub}>
              Menghubungkan ke {tx.paymentLabel} • {formatRupiah(tx.total)}
            </Text>
          </View>
        ) : (
          <>
            <View style={styles.printerSlot}>
              <View style={styles.printerMouth} />
            </View>
            <View style={styles.ticketViewport}>
              <Animated.View
                style={[
                  styles.printedCard,
                  {
                    opacity: printOpacity,
                    transform: [{ translateY: printSlide }],
                  },
                ]}>
                <View style={styles.printedTop}>
                  <Text style={styles.printedBrand}>sonata pass</Text>
                  <View style={styles.printedBadge}>
                    <Text style={styles.printedBadgeText}>{tx.tierName.toUpperCase()}</Text>
                  </View>
                </View>
                <Text style={styles.printedEvent} numberOfLines={2}>
                  {tx.concertTitle}
                </Text>
                <Text style={styles.printedMeta}>
                  {formatDateShort(tx.concertDate)} • {tx.concertVenue}
                </Text>
                <View style={styles.printedPerf}>
                  <View style={styles.perfNotchLeft} />
                  <View style={styles.perfLine} />
                  <View style={styles.perfNotchRight} />
                </View>
                <View style={styles.printedBottom}>
                  <View>
                    <Text style={styles.printedCodeLabel}>NO. TRANSAKSI</Text>
                    <Text style={styles.printedCode}>{tx.orderCode}</Text>
                  </View>
                  <Text style={styles.printedQty}>{tx.quantity}x Tiket</Text>
                </View>
              </Animated.View>
            </View>
          </>
        )}
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      {/* Header */}
      <View style={[styles.topBar, { paddingTop: insets.top + 8 }]}>
        <Pressable
          onPress={() => {
            if (tx.status === 'paid' && justPaid) {
              router.replace('/(tabs)/tiket');
            } else if (router.canGoBack()) {
              router.back();
            } else {
              router.replace('/(tabs)');
            }
          }}
          style={styles.backBtn}
          hitSlop={8}>
          <Ionicons name="arrow-back" size={20} color={Colors.navy} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerKicker}>{tx.orderCode}</Text>
          <Text style={styles.headerTitle}>
            {tx.status === 'pending'
              ? 'Selesaikan Pembayaran'
              : tx.status === 'paid'
                ? 'Struk & E-Tiket Resmi'
                : 'Detail Transaksi'}
          </Text>
        </View>
        <View
          style={[
            styles.statusBadge,
            tx.status === 'paid' && styles.statusBadgePaid,
            tx.status === 'pending' && styles.statusBadgePending,
            (tx.status === 'cancelled' || tx.status === 'expired') && styles.statusBadgeFail,
          ]}>
          <Text
            style={[
              styles.statusBadgeText,
              tx.status === 'paid' && { color: Colors.success },
              tx.status === 'pending' && { color: Colors.warning },
              (tx.status === 'cancelled' || tx.status === 'expired') && {
                color: Colors.danger,
              },
            ]}>
            {tx.status === 'paid'
              ? 'LUNAS'
              : tx.status === 'pending'
                ? 'MENUNGGU'
                : tx.status === 'cancelled'
                  ? 'DIBATALKAN'
                  : 'KEDALUWARSA'}
          </Text>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom + 24, 36) },
        ]}>
        {/* PENDING VIEW */}
        {tx.status === 'pending' && (
          <>
            {/* Countdown Banner */}
            <View style={styles.countdownBanner}>
              <View style={{ flex: 1 }}>
                <Text style={styles.countdownKicker}>BATAS WAKTU PEMBAYARAN</Text>
                <Text style={styles.countdownSub}>
                  Selesaikan pembayaran sebelum waktu habis agar kuota tetap aman.
                </Text>
              </View>
              <View style={styles.countdownBox}>
                <Text style={styles.countdownClock}>{formatRemainingTimer(secondsLeft)}</Text>
              </View>
            </View>

            {/* Total Due */}
            <View style={styles.amountCard}>
              <Text style={styles.amountLabel}>Total Yang Harus Dibayar</Text>
              <Text style={styles.amountValue}>{formatRupiah(tx.total)}</Text>
              <Text style={styles.amountMethod}>
                {tx.paymentLabel} • {tx.concertShortTitle} ({tx.quantity}× {tx.tierName})
              </Text>
            </View>

            {/* Channel-Specific Payment Instruction */}
            <View style={styles.card}>
              <Text style={styles.sectionLabel}>INSTRUKSI PEMBAYARAN • {tx.paymentLabel.toUpperCase()}</Text>

              {tx.paymentChannel === 'qris' && (
                <View style={styles.qrisWrap}>
                  <View style={styles.qrFrame}>
                    <QrMatrix
                      value={tx.qrisPayload ?? `${tx.orderCode}-${tx.total}`}
                      size={196}
                    />
                  </View>
                  <Text style={styles.qrisTitle}>Pindai QRIS Sonata Official</Text>
                  <Text style={styles.qrisDesc}>
                    Mendukung GoPay, OVO, DANA, ShopeePay, BCA Mobile, Livin’ by Mandiri, dan
                    seluruh aplikasi berlogo QRIS.
                  </Text>
                  <Pressable
                    onPress={() => handleCopyValue(tx.orderCode, 'Kode Referensi')}
                    style={styles.copyChip}>
                    <Ionicons name="copy-outline" size={14} color={Colors.navy} />
                    <Text style={styles.copyChipText}>Salin Ref: {tx.orderCode}</Text>
                  </Pressable>
                </View>
              )}

              {tx.paymentChannel === 'va' && (
                <View style={{ gap: 12 }}>
                  <View style={styles.vaBox}>
                    <Text style={styles.vaLabel}>NOMOR VIRTUAL ACCOUNT</Text>
                    <Text selectable style={styles.vaNumber}>
                      {tx.vaNumber}
                    </Text>
                    <Pressable
                      onPress={() =>
                        handleCopyValue(tx.vaNumber ?? tx.orderCode, 'Nomor Virtual Account')
                      }
                      style={styles.copyBtn}>
                      <Ionicons
                        name={copiedVa ? 'checkmark' : 'copy-outline'}
                        size={15}
                        color={Colors.gold}
                      />
                      <Text style={styles.copyBtnText}>
                        {copiedVa ? 'Tersalin ✓' : 'Salin Nomor VA'}
                      </Text>
                    </Pressable>
                  </View>
                  <View style={styles.instructionBox}>
                    <Text style={styles.instructionTitle}>Cara Transfer</Text>
                    <Text style={styles.instructionText}>
                      1. Buka aplikasi {tx.paymentSubLabel}.{'\n'}
                      2. Masukkan nomor Virtual Account di atas.{'\n'}
                      3. Pastikan nominal {formatRupiah(tx.total)} sesuai lalu konfirmasi PIN.
                    </Text>
                  </View>
                </View>
              )}

              {tx.paymentChannel === 'ewallet' && (
                <View style={{ gap: 12 }}>
                  <View style={styles.ewalletBox}>
                    <Ionicons name="wallet-outline" size={26} color={Colors.navy} />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.ewalletTitle}>{tx.paymentLabel}</Text>
                      <Text style={styles.ewalletPhone}>Akun: {tx.paymentAccountInfo}</Text>
                    </View>
                  </View>
                  <Text style={styles.instructionText}>
                    Notifikasi tagihan sebesar {formatRupiah(tx.total)} dikirim ke nomor{' '}
                    {tx.paymentAccountInfo}. Ketuk tombol di bawah untuk mengonfirmasi pembayaran.
                  </Text>
                </View>
              )}

              {tx.paymentChannel === 'card' && (
                <View style={{ gap: 12 }}>
                  <View style={styles.cardSummaryBox}>
                    <Ionicons name="card-outline" size={24} color={Colors.gold} />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.cardMask}>{tx.paymentAccountInfo}</Text>
                      <Text style={styles.cardHolder}>{tx.paymentSubLabel}</Text>
                    </View>
                  </View>

                  <Text style={styles.otpLabel}>Verifikasi Keamanan 3D Secure (OTP)</Text>
                  <View style={styles.otpRow}>
                    <TextInput
                      value={otpCode}
                      onChangeText={(v) => {
                        setOtpCode(v.replace(/\D/g, '').slice(0, 6));
                        setOtpError('');
                      }}
                      placeholder="6 digit OTP"
                      placeholderTextColor={Colors.textSubtle}
                      keyboardType="number-pad"
                      maxLength={6}
                      style={[styles.otpInput, { flex: 1 }]}
                    />
                    <Pressable onPress={handleRequestOtp} style={styles.otpBtn}>
                      <Text style={styles.otpBtnText}>
                        {otpRequested ? 'Kirim Ulang' : 'Kirim OTP'}
                      </Text>
                    </Pressable>
                  </View>
                  {otpError ? <Text style={styles.errorText}>{otpError}</Text> : null}
                </View>
              )}
            </View>

            {/* Primary & Secondary Actions */}
            <Pressable
              onPress={handleConfirmPayment}
              style={({ pressed }) => [styles.primaryBtn, pressed && { opacity: 0.9 }]}>
              <Ionicons name="shield-checkmark" size={18} color={Colors.navy} />
              <Text style={styles.primaryBtnText}>
                Konfirmasi & Bayar {formatRupiah(tx.total)}
              </Text>
            </Pressable>

            <Pressable onPress={handleCancelTransaction} style={styles.cancelLinkBtn}>
              <Text style={styles.cancelLinkText}>Batalkan Transaksi</Text>
            </Pressable>
          </>
        )}

        {/* PAID / RECEIPT VIEW */}
        {tx.status === 'paid' && (
          <>
            <View style={styles.successCard}>
              <View style={styles.successIcon}>
                <Ionicons name="checkmark" size={30} color={Colors.success} />
              </View>
              <Text style={styles.successTitle}>Pembayaran Berhasil!</Text>
              <Text style={styles.successSub}>
                E-tiket resmi untuk {tx.concertShortTitle} telah dikirim ke email{' '}
                {tx.emailSentTo || tx.buyer.email} dan tersimpan otomatis di tab Tiket Saya.
              </Text>
              {tx.ticketCode && (
                <View style={styles.ticketCodePill}>
                  <Text style={styles.ticketCodeLabel}>KODE E-TIKET</Text>
                  <Text style={styles.ticketCodeValue}>{tx.ticketCode}</Text>
                </View>
              )}
            </View>

            {/* Digital Receipt Card */}
            <View style={styles.card}>
              <View style={styles.receiptHeadRow}>
                <Text style={styles.sectionLabel}>STRUK PEMBELIAN DIGITAL</Text>
                <Text style={styles.receiptOrder}>{tx.orderCode}</Text>
              </View>

              <View style={styles.receiptRow}>
                <Text style={styles.receiptKey}>Status</Text>
                <Text style={[styles.receiptVal, { color: Colors.success }]}>
                  Lunas • Terverifikasi
                </Text>
              </View>
              {tx.paidAt && (
                <View style={styles.receiptRow}>
                  <Text style={styles.receiptKey}>Waktu Bayar</Text>
                  <Text style={styles.receiptVal}>{formatDateTimeShort(tx.paidAt)}</Text>
                </View>
              )}
              <View style={styles.receiptRow}>
                <Text style={styles.receiptKey}>Konser</Text>
                <Text style={styles.receiptVal} numberOfLines={2}>
                  {tx.concertTitle}
                </Text>
              </View>
              <View style={styles.receiptRow}>
                <Text style={styles.receiptKey}>Jadwal & Venue</Text>
                <Text style={styles.receiptVal}>
                  {formatDateShort(tx.concertDate)} • {tx.concertVenue}
                </Text>
              </View>
              <View style={styles.receiptRow}>
                <Text style={styles.receiptKey}>Kategori</Text>
                <Text style={styles.receiptVal}>
                  {tx.tierName} ({tx.quantity}×)
                </Text>
              </View>
              {linkedTicket?.seatNumbers && (
                <View style={styles.receiptRow}>
                  <Text style={styles.receiptKey}>Kursi / Zona</Text>
                  <Text style={styles.receiptVal}>{linkedTicket.seatNumbers}</Text>
                </View>
              )}
              <View style={styles.receiptRow}>
                <Text style={styles.receiptKey}>Email E-Tiket</Text>
                <Text style={[styles.receiptVal, { color: Colors.success }]}>
                  Terkirim ke {tx.emailSentTo || tx.buyer.email}
                </Text>
              </View>
              <View style={styles.receiptRow}>
                <Text style={styles.receiptKey}>Pemesan</Text>
                <Text style={styles.receiptVal}>
                  {tx.buyer.name} ({tx.buyer.phone})
                </Text>
              </View>
              <View style={styles.receiptRow}>
                <Text style={styles.receiptKey}>Metode Bayar</Text>
                <Text style={styles.receiptVal}>{tx.paymentLabel}</Text>
              </View>
              {tx.serverOrderId && (
                <View style={styles.receiptRow}>
                  <Text style={styles.receiptKey}>Ref. Server</Text>
                  <Text style={styles.receiptVal}>#{tx.serverOrderId}</Text>
                </View>
              )}

              <View style={styles.receiptDivider} />

              <View style={styles.receiptRow}>
                <Text style={styles.receiptKey}>Subtotal ({tx.quantity} tiket)</Text>
                <Text style={styles.receiptVal}>{formatRupiah(tx.subtotal)}</Text>
              </View>
              {tx.discountAmount > 0 && (
                <View style={styles.receiptRow}>
                  <Text style={[styles.receiptKey, { color: Colors.success }]}>
                    Diskon Early Bird
                  </Text>
                  <Text style={[styles.receiptVal, { color: Colors.success }]}>
                    -{formatRupiah(tx.discountAmount)}
                  </Text>
                </View>
              )}
              <View style={styles.receiptRow}>
                <Text style={styles.receiptKey}>Biaya Layanan</Text>
                <Text
                  style={[
                    styles.receiptVal,
                    tx.adminFeeWaived && { color: Colors.success },
                  ]}>
                  {tx.adminFeeWaived ? 'Gratis (Promo)' : formatRupiah(tx.adminFee)}
                </Text>
              </View>

              <View style={styles.receiptTotalBox}>
                <Text style={styles.receiptTotalLabel}>Total Dibayar</Text>
                <Text style={styles.receiptTotalVal}>{formatRupiah(tx.total)}</Text>
              </View>
            </View>

            <View style={styles.paidActions}>
              <Pressable
                onPress={() => {
                  Haptics.selectionAsync().catch(() => {});
                  router.replace('/(tabs)/tiket');
                }}
                style={({ pressed }) => [styles.primaryBtn, pressed && { opacity: 0.9 }]}>
                <Ionicons name="ticket" size={18} color={Colors.navy} />
                <Text style={styles.primaryBtnText}>Buka Dompet Tiket Saya</Text>
              </Pressable>

              <Pressable
                onPress={handleShareReceipt}
                style={({ pressed }) => [styles.secondaryBtn, pressed && { opacity: 0.9 }]}>
                <Ionicons name="share-outline" size={17} color={Colors.navy} />
                <Text style={styles.secondaryBtnText}>Bagikan Struk Pembayaran</Text>
              </Pressable>

              <Pressable
                onPress={() => router.replace('/(tabs)')}
                style={styles.cancelLinkBtn}>
                <Text style={styles.exploreLinkText}>Jelajahi Konser Lainnya</Text>
              </Pressable>
            </View>
          </>
        )}

        {/* CANCELLED / EXPIRED VIEW */}
        {(tx.status === 'cancelled' || tx.status === 'expired') && (
          <View style={styles.failedCard}>
            <View style={styles.failedIcon}>
              <Ionicons
                name={tx.status === 'expired' ? 'time-outline' : 'close-circle-outline'}
                size={32}
                color={Colors.danger}
              />
            </View>
            <Text style={styles.failedTitle}>
              {tx.status === 'expired' ? 'Waktu Pembayaran Habis' : 'Transaksi Dibatalkan'}
            </Text>
            <Text style={styles.failedSub}>
              {tx.status === 'expired'
                ? 'Batas waktu pembayaran untuk transaksi ini telah berakhir dan kuota dilepas kembali.'
                : 'Transaksi ini dibatalkan atas permintaanmu. Tidak ada biaya yang ditagihkan.'}
            </Text>
            <View style={styles.failedSummary}>
              <Text style={styles.failedSummaryText}>
                {tx.concertTitle} • {tx.quantity}× {tx.tierName} • {formatRupiah(tx.total)}
              </Text>
            </View>
            <Pressable
              onPress={() => router.replace(`/concert/${tx.concertId}`)}
              style={styles.primaryBtn}>
              <Text style={styles.primaryBtnText}>Pesan Ulang Konser Ini</Text>
            </Pressable>
          </View>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.cream,
  },
  centered: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 28,
    gap: 10,
  },
  missingTitle: {
    fontFamily: FontFamily.serifBold,
    fontSize: 22,
    color: Colors.navy,
  },
  missingSub: {
    fontFamily: FontFamily.sans,
    fontSize: 13,
    color: Colors.textMuted,
    textAlign: 'center',
    marginBottom: 8,
  },
  topBar: {
    paddingHorizontal: 20,
    paddingBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: Colors.cream,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerKicker: {
    fontFamily: FontFamily.sansBold,
    fontSize: 10,
    letterSpacing: 1,
    color: Colors.gold,
  },
  headerTitle: {
    fontFamily: FontFamily.serifBold,
    fontSize: 18,
    color: Colors.navy,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.pill,
    backgroundColor: Colors.cream,
  },
  statusBadgePaid: {
    backgroundColor: Colors.successBg,
  },
  statusBadgePending: {
    backgroundColor: Colors.warningBg,
  },
  statusBadgeFail: {
    backgroundColor: Colors.dangerBg,
  },
  statusBadgeText: {
    fontFamily: FontFamily.sansBold,
    fontSize: 10,
    letterSpacing: 0.8,
    color: Colors.navy,
  },
  scrollContent: {
    padding: 20,
    gap: 14,
  },
  countdownBanner: {
    backgroundColor: Colors.navy,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.gold,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  countdownKicker: {
    fontFamily: FontFamily.sansBold,
    fontSize: 9.5,
    letterSpacing: 1.1,
    color: Colors.gold,
    marginBottom: 2,
  },
  countdownSub: {
    fontFamily: FontFamily.sans,
    fontSize: 11.5,
    lineHeight: 16,
    color: Colors.cream,
  },
  countdownBox: {
    backgroundColor: Colors.gold,
    borderRadius: Radius.sm,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  countdownClock: {
    fontFamily: FontFamily.sansBold,
    fontSize: 16,
    color: Colors.navy,
    letterSpacing: 0.8,
  },
  amountCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 18,
    alignItems: 'center',
    gap: 4,
  },
  amountLabel: {
    fontFamily: FontFamily.sansMedium,
    fontSize: 12,
    color: Colors.textMuted,
  },
  amountValue: {
    fontFamily: FontFamily.serifBold,
    fontSize: 28,
    color: Colors.navy,
  },
  amountMethod: {
    fontFamily: FontFamily.sansSemiBold,
    fontSize: 12,
    color: Colors.gold,
    textAlign: 'center',
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 16,
    gap: 12,
  },
  sectionLabel: {
    fontFamily: FontFamily.sansBold,
    fontSize: 10,
    letterSpacing: 1.2,
    color: Colors.textSubtle,
  },
  qrisWrap: {
    alignItems: 'center',
    gap: 10,
  },
  qrFrame: {
    padding: 14,
    borderRadius: Radius.md,
    backgroundColor: Colors.white,
    borderWidth: 2,
    borderColor: Colors.navy,
  },
  qrisTitle: {
    fontFamily: FontFamily.sansBold,
    fontSize: 14,
    color: Colors.navy,
  },
  qrisDesc: {
    fontFamily: FontFamily.sans,
    fontSize: 12,
    lineHeight: 17,
    color: Colors.textMuted,
    textAlign: 'center',
  },
  copyChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.cream,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.pill,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  copyChipText: {
    fontFamily: FontFamily.sansSemiBold,
    fontSize: 12,
    color: Colors.navy,
  },
  vaBox: {
    backgroundColor: Colors.navy,
    borderRadius: Radius.md,
    padding: 16,
    alignItems: 'center',
    gap: 8,
  },
  vaLabel: {
    fontFamily: FontFamily.sansBold,
    fontSize: 10,
    letterSpacing: 1.1,
    color: Colors.goldLight,
  },
  vaNumber: {
    fontFamily: FontFamily.sansBold,
    fontSize: 22,
    color: Colors.white,
    letterSpacing: 1.5,
  },
  copyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(200, 169, 126, 0.16)',
    borderWidth: 1,
    borderColor: Colors.gold,
    borderRadius: Radius.pill,
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
  copyBtnText: {
    fontFamily: FontFamily.sansBold,
    fontSize: 12,
    color: Colors.gold,
  },
  instructionBox: {
    backgroundColor: Colors.cream,
    borderRadius: Radius.sm,
    padding: 12,
    gap: 4,
  },
  instructionTitle: {
    fontFamily: FontFamily.sansBold,
    fontSize: 12,
    color: Colors.navy,
  },
  instructionText: {
    fontFamily: FontFamily.sans,
    fontSize: 12,
    lineHeight: 19,
    color: Colors.textMuted,
  },
  ewalletBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: Colors.cream,
    borderRadius: Radius.sm,
    padding: 12,
  },
  ewalletTitle: {
    fontFamily: FontFamily.sansBold,
    fontSize: 14,
    color: Colors.navy,
  },
  ewalletPhone: {
    fontFamily: FontFamily.sansMedium,
    fontSize: 12,
    color: Colors.textMuted,
    marginTop: 1,
  },
  cardSummaryBox: {
    backgroundColor: Colors.navy,
    borderRadius: Radius.sm,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  cardMask: {
    fontFamily: FontFamily.sansBold,
    fontSize: 15,
    color: Colors.white,
    letterSpacing: 1,
  },
  cardHolder: {
    fontFamily: FontFamily.sansMedium,
    fontSize: 11.5,
    color: Colors.goldLight,
    marginTop: 2,
  },
  otpLabel: {
    fontFamily: FontFamily.sansSemiBold,
    fontSize: 12,
    color: Colors.navy,
  },
  otpRow: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
  },
  otpInput: {
    backgroundColor: Colors.cream,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontFamily: FontFamily.sansBold,
    fontSize: 15,
    color: Colors.navy,
    letterSpacing: 2,
  },
  otpBtn: {
    backgroundColor: Colors.navy,
    borderRadius: Radius.sm,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  otpBtnText: {
    fontFamily: FontFamily.sansBold,
    fontSize: 12,
    color: Colors.gold,
  },
  errorText: {
    fontFamily: FontFamily.sansMedium,
    fontSize: 12,
    color: Colors.danger,
  },
  primaryBtn: {
    backgroundColor: Colors.gold,
    borderRadius: Radius.pill,
    paddingVertical: 15,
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
  secondaryBtn: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingVertical: 14,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  secondaryBtnText: {
    fontFamily: FontFamily.sansBold,
    fontSize: 14,
    color: Colors.navy,
  },
  cancelLinkBtn: {
    paddingVertical: 10,
    alignItems: 'center',
  },
  cancelLinkText: {
    fontFamily: FontFamily.sansSemiBold,
    fontSize: 13,
    color: Colors.danger,
  },
  exploreLinkText: {
    fontFamily: FontFamily.sansSemiBold,
    fontSize: 13,
    color: Colors.textMuted,
  },
  successCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 22,
    alignItems: 'center',
    gap: 8,
  },
  successIcon: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: Colors.successBg,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  successTitle: {
    fontFamily: FontFamily.serifBold,
    fontSize: 23,
    color: Colors.navy,
  },
  successSub: {
    fontFamily: FontFamily.sans,
    fontSize: 13,
    lineHeight: 19,
    color: Colors.textMuted,
    textAlign: 'center',
  },
  ticketCodePill: {
    marginTop: 6,
    backgroundColor: Colors.navy,
    borderRadius: Radius.md,
    paddingHorizontal: 18,
    paddingVertical: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.gold,
  },
  ticketCodeLabel: {
    fontFamily: FontFamily.sansBold,
    fontSize: 9,
    letterSpacing: 1.2,
    color: Colors.gold,
  },
  ticketCodeValue: {
    fontFamily: FontFamily.sansBold,
    fontSize: 18,
    color: Colors.white,
    letterSpacing: 1.4,
    marginTop: 2,
  },
  receiptHeadRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  receiptOrder: {
    fontFamily: FontFamily.sansBold,
    fontSize: 11,
    color: Colors.navy,
  },
  receiptRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
  },
  receiptKey: {
    fontFamily: FontFamily.sans,
    fontSize: 12.5,
    color: Colors.textMuted,
  },
  receiptVal: {
    fontFamily: FontFamily.sansSemiBold,
    fontSize: 12.5,
    color: Colors.navy,
    flex: 1,
    textAlign: 'right',
  },
  receiptDivider: {
    height: 1,
    backgroundColor: Colors.border,
    marginVertical: 2,
  },
  receiptTotalBox: {
    backgroundColor: Colors.cream,
    borderRadius: Radius.sm,
    padding: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
  },
  receiptTotalLabel: {
    fontFamily: FontFamily.sansBold,
    fontSize: 13.5,
    color: Colors.navy,
  },
  receiptTotalVal: {
    fontFamily: FontFamily.sansBold,
    fontSize: 17,
    color: Colors.navy,
  },
  paidActions: {
    gap: 10,
    marginTop: 4,
  },
  failedCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 24,
    alignItems: 'center',
    gap: 10,
  },
  failedIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: Colors.dangerBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  failedTitle: {
    fontFamily: FontFamily.serifBold,
    fontSize: 22,
    color: Colors.navy,
    textAlign: 'center',
  },
  failedSub: {
    fontFamily: FontFamily.sans,
    fontSize: 13,
    lineHeight: 19,
    color: Colors.textMuted,
    textAlign: 'center',
  },
  failedSummary: {
    backgroundColor: Colors.cream,
    borderRadius: Radius.sm,
    padding: 12,
    width: '100%',
    alignItems: 'center',
    marginBottom: 6,
  },
  failedSummaryText: {
    fontFamily: FontFamily.sansSemiBold,
    fontSize: 12,
    color: Colors.navy,
    textAlign: 'center',
  },
  printingScreen: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  kicker: {
    fontFamily: FontFamily.sansBold,
    fontSize: 10,
    letterSpacing: 1.4,
    color: Colors.gold,
    marginBottom: 4,
  },
  printingTitle: {
    fontFamily: FontFamily.serifBold,
    fontSize: 22,
    color: Colors.navy,
    marginBottom: 22,
    textAlign: 'center',
  },
  verifyBox: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 28,
    alignItems: 'center',
    gap: 14,
    width: '100%',
    maxWidth: 340,
  },
  verifySub: {
    fontFamily: FontFamily.sansMedium,
    fontSize: 13,
    color: Colors.textMuted,
    textAlign: 'center',
  },
  printerSlot: {
    width: '92%',
    maxWidth: 340,
    height: 16,
    borderRadius: 8,
    backgroundColor: Colors.navy,
    justifyContent: 'center',
    paddingHorizontal: 14,
    zIndex: 2,
  },
  printerMouth: {
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.gold,
    opacity: 0.75,
  },
  ticketViewport: {
    width: '88%',
    maxWidth: 324,
    overflow: 'hidden',
    paddingTop: 4,
    paddingBottom: 12,
  },
  printedCard: {
    backgroundColor: Colors.navy,
    borderRadius: 18,
    padding: 18,
    borderWidth: 1,
    borderColor: Colors.gold,
  },
  printedTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  printedBrand: {
    fontFamily: FontFamily.serifItalic,
    fontSize: 15,
    color: Colors.gold,
  },
  printedBadge: {
    backgroundColor: Colors.gold,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  printedBadgeText: {
    fontFamily: FontFamily.sansBold,
    fontSize: 10,
    color: Colors.navy,
  },
  printedEvent: {
    fontFamily: FontFamily.serifBold,
    fontSize: 18,
    color: Colors.white,
    lineHeight: 24,
  },
  printedMeta: {
    fontFamily: FontFamily.sans,
    fontSize: 12,
    color: Colors.goldLight,
    marginTop: 4,
  },
  printedPerf: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 14,
    marginHorizontal: -18,
  },
  perfNotchLeft: {
    width: 14,
    height: 20,
    borderTopRightRadius: 10,
    borderBottomRightRadius: 10,
    backgroundColor: Colors.cream,
  },
  perfLine: {
    flex: 1,
    borderTopWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: 'rgba(200, 169, 126, 0.45)',
    marginHorizontal: 6,
  },
  perfNotchRight: {
    width: 14,
    height: 20,
    borderTopLeftRadius: 10,
    borderBottomLeftRadius: 10,
    backgroundColor: Colors.cream,
  },
  printedBottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
  },
  printedCodeLabel: {
    fontFamily: FontFamily.sansBold,
    fontSize: 9,
    letterSpacing: 1.2,
    color: Colors.goldLight,
  },
  printedCode: {
    fontFamily: FontFamily.sansBold,
    fontSize: 16,
    color: Colors.white,
    letterSpacing: 1,
    marginTop: 2,
  },
  printedQty: {
    fontFamily: FontFamily.sansSemiBold,
    fontSize: 13,
    color: Colors.gold,
  },
});
