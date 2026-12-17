import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import React, { ComponentRef, useEffect, useMemo, useRef, useState } from 'react';
import {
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
import { PromoId, useSonata } from '@/context/SonataContext';
import {
  EWALLET_OPTIONS,
  PAYMENT_CHANNELS,
  PROMOS,
  PaymentChannelId,
  TicketTierKey,
  VA_BANKS,
} from '@/data/concerts';
import { formatDateShort, formatRupiah } from '@/utils/format';
import {
  formatCardExpiry,
  formatCardNumber,
  formatRemainingTimer,
  validateBuyerInput,
  validatePaymentInput,
} from '@/utils/transaction';

const HOLD_DURATION_SECONDS = 15 * 60;

export default function CheckoutScreen() {
  const { concertId, tier: tierParam } = useLocalSearchParams<{
    concertId?: string;
    tier?: string;
  }>();
  const insets = useSafeAreaInsets();
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);

  const {
    user,
    concerts,
    activePromos,
    getRemainingQuota,
    calculatePricing,
    applyPromoCode,
    createTransaction,
    showToast,
  } = useSonata();

  const concert = useMemo(
    () => concerts.find((c) => c.id === concertId) ?? concerts[0],
    [concertId, concerts]
  );

  const initialTier: TicketTierKey =
    tierParam === 'vip' || tierParam === 'festival' || tierParam === 'regular'
      ? tierParam
      : 'festival';

  const [step, setStep] = useState<1 | 2>(1);
  const [tierKey, setTierKey] = useState<TicketTierKey>(initialTier);
  const [quantity, setQuantity] = useState(1);
  const [holdSeconds, setHoldSeconds] = useState(HOLD_DURATION_SECONDS);

  // Buyer form
  const [buyerName, setBuyerName] = useState(user.name);
  const [buyerEmail, setBuyerEmail] = useState(user.email);
  const [buyerPhone, setBuyerPhone] = useState(user.phone);
  const [buyerNik, setBuyerNik] = useState(user.nik);
  const [buyerErrors, setBuyerErrors] = useState<
    Partial<Record<'name' | 'email' | 'phone' | 'nik', string>>
  >({});

  // Promo state
  const [selectedPromos, setSelectedPromos] = useState<PromoId[]>(activePromos);
  const [promoCodeInput, setPromoCodeInput] = useState('');
  const [promoFeedback, setPromoFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  // Payment details
  const [channel, setChannel] = useState<PaymentChannelId>('qris');
  const [bankId, setBankId] = useState<'BCA' | 'Mandiri' | 'BNI' | 'BRI'>('BCA');
  const [ewalletId, setEwalletId] = useState<'GoPay' | 'OVO' | 'DANA' | 'ShopeePay'>('GoPay');
  const [ewalletPhone, setEwalletPhone] = useState(user.phone);
  const [cardNumber, setCardNumber] = useState('');
  const [cardName, setCardName] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [paymentError, setPaymentError] = useState('');

  useEffect(() => {
    const timer = setInterval(() => {
      setHoldSeconds((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const selectedTier = useMemo(
    () => concert.tiers.find((t) => t.key === tierKey) ?? concert.tiers[0],
    [concert.tiers, tierKey]
  );

  const remainingQuota = getRemainingQuota(concert.id);
  const maxSelectable = Math.max(1, Math.min(6, remainingQuota));
  const pricing = calculatePricing(selectedTier.price, quantity, selectedPromos);

  const toggleCheckoutPromo = (promoId: PromoId) => {
    Haptics.selectionAsync().catch(() => {});
    setSelectedPromos((prev) =>
      prev.includes(promoId) ? prev.filter((id) => id !== promoId) : [...prev, promoId]
    );
  };

  const handleApplyPromoCode = () => {
    if (!promoCodeInput.trim()) return;
    Haptics.selectionAsync().catch(() => {});
    const result = applyPromoCode(promoCodeInput);
    setPromoFeedback({ ok: result.ok, message: result.message });
    if (result.ok && result.promoId) {
      setSelectedPromos((prev) =>
        prev.includes(result.promoId!) ? prev : [...prev, result.promoId!]
      );
      setPromoCodeInput('');
    }
  };

  const handleResetSession = () => {
    setHoldSeconds(HOLD_DURATION_SECONDS);
    setStep(1);
    showToast('Sesi reservasi diperbarui (15 menit)', 'success');
  };

  const handleContinueToStep2 = () => {
    if (holdSeconds <= 0) {
      showToast('Sesi reservasi habis. Perbarui sesi terlebih dahulu.', 'error');
      return;
    }
    if (remainingQuota <= 0 || quantity > remainingQuota) {
      showToast('Kuota tiket tidak mencukupi.', 'error');
      return;
    }

    const validation = validateBuyerInput({
      name: buyerName,
      email: buyerEmail,
      phone: buyerPhone,
      nik: buyerNik,
    });

    if (!validation.valid) {
      setBuyerErrors(validation.errors);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
      showToast('Periksa kembali data pemesan yang belum lengkap.', 'error');
      return;
    }

    setBuyerErrors({});
    if (!ewalletPhone.trim()) {
      setEwalletPhone(buyerPhone.trim());
    }
    if (!cardName.trim()) {
      setCardName(buyerName.trim().toUpperCase());
    }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    setStep(2);
    scrollRef.current?.scrollTo({ y: 0, animated: true });
  };

  const handleCreateTransaction = () => {
    if (holdSeconds <= 0) {
      showToast('Sesi reservasi habis. Silakan perbarui sesi.', 'error');
      return;
    }
    if (remainingQuota < quantity) {
      showToast('Kuota tiket tidak lagi mencukupi.', 'error');
      return;
    }

    const paymentValidation = validatePaymentInput({
      channel,
      bankId,
      ewalletId,
      ewalletPhone,
      cardNumber,
      cardName,
      cardExpiry,
      cardCvv,
    });

    if (!paymentValidation.valid) {
      setPaymentError(paymentValidation.error ?? 'Lengkapi detail pembayaran.');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
      return;
    }

    setPaymentError('');
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});

    const tx = createTransaction({
      concert,
      tier: selectedTier,
      quantity,
      buyer: {
        name: buyerName,
        email: buyerEmail,
        phone: buyerPhone,
        nik: buyerNik,
      },
      payment: {
        channel,
        bankId,
        ewalletId,
        ewalletPhone,
        cardNumber,
        cardName,
        cardExpiry,
        cardCvv,
      },
      promos: selectedPromos,
    });

    router.replace(`/transaction/${tx.id}`);
  };

  const timerUrgent = holdSeconds > 0 && holdSeconds <= 120;

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      {/* Header */}
      <View style={[styles.topBar, { paddingTop: insets.top + 8 }]}>
        <Pressable
          onPress={() => {
            if (step === 2) {
              setStep(1);
              scrollRef.current?.scrollTo({ y: 0, animated: true });
            } else {
              router.back();
            }
          }}
          style={styles.backBtn}
          hitSlop={8}>
          <Ionicons name="arrow-back" size={20} color={Colors.navy} />
        </Pressable>

        <View style={{ flex: 1 }}>
          <Text style={styles.headerKicker}>
            LANGKAH {step} DARI 2
          </Text>
          <Text style={styles.headerTitle}>
            {step === 1 ? 'Data Pemesan & Tiket' : 'Metode Pembayaran'}
          </Text>
        </View>

        <View
          style={[
            styles.timerPill,
            timerUrgent && styles.timerPillUrgent,
            holdSeconds === 0 && styles.timerPillExpired,
          ]}>
          <Ionicons
            name="time-outline"
            size={13}
            color={
              holdSeconds === 0
                ? Colors.danger
                : timerUrgent
                  ? Colors.warning
                  : Colors.navy
            }
          />
          <Text
            style={[
              styles.timerText,
              timerUrgent && { color: Colors.warning },
              holdSeconds === 0 && { color: Colors.danger },
            ]}>
            {formatRemainingTimer(holdSeconds)}
          </Text>
        </View>
      </View>

      {/* Stepper Bar */}
      <View style={styles.stepperWrap}>
        <View style={styles.stepItem}>
          <View style={[styles.stepDot, step >= 1 && styles.stepDotActive]}>
            <Text style={[styles.stepNum, step >= 1 && styles.stepNumActive]}>
              {step > 1 ? '✓' : '1'}
            </Text>
          </View>
          <Text style={[styles.stepLabel, step === 1 && styles.stepLabelActive]}>
            Data & Promo
          </Text>
        </View>
        <View style={[styles.stepLine, step > 1 && styles.stepLineActive]} />
        <View style={styles.stepItem}>
          <View style={[styles.stepDot, step >= 2 && styles.stepDotActive]}>
            <Text style={[styles.stepNum, step >= 2 && styles.stepNumActive]}>2</Text>
          </View>
          <Text style={[styles.stepLabel, step === 2 && styles.stepLabelActive]}>
            Pembayaran
          </Text>
        </View>
        <View style={styles.stepLine} />
        <View style={styles.stepItem}>
          <View style={styles.stepDot}>
            <Text style={styles.stepNum}>3</Text>
          </View>
          <Text style={styles.stepLabel}>E-Tiket</Text>
        </View>
      </View>

      {holdSeconds === 0 && (
        <View style={styles.expiredBanner}>
          <Ionicons name="alert-circle-outline" size={18} color={Colors.danger} />
          <Text style={styles.expiredText}>Waktu reservasi 15 menit habis.</Text>
          <Pressable onPress={handleResetSession} style={styles.renewBtn}>
            <Text style={styles.renewBtnText}>Perbarui</Text>
          </Pressable>
        </View>
      )}

      <ScrollView
        ref={scrollRef}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.scrollContent}>
        {/* Order Summary Mini Card */}
        <View style={styles.concertCard}>
          <AppImage
            source={concert.image}
            webUri={concert.webImage}
            fallbackLabel={concert.shortTitle}
            style={styles.concertThumb}
            resizeMode="cover"
          />
          <View style={{ flex: 1 }}>
            <Text style={styles.concertKicker}>{concert.genre.toUpperCase()}</Text>
            <Text style={styles.concertTitle} numberOfLines={2}>
              {concert.title}
            </Text>
            <Text style={styles.concertMeta}>
              {formatDateShort(concert.date)} • {concert.venue}
            </Text>
          </View>
        </View>

        {step === 1 ? (
          <>
            {/* Tier Quick Switch & Quantity */}
            <View style={styles.card}>
              <Text style={styles.sectionLabel}>1. KATEGORI & JUMLAH TIKET</Text>

              <View style={styles.tierPillRow}>
                {concert.tiers.map((t) => {
                  const active = t.key === tierKey;
                  return (
                    <Pressable
                      key={t.key}
                      onPress={() => {
                        Haptics.selectionAsync().catch(() => {});
                        setTierKey(t.key);
                      }}
                      style={[styles.tierChip, active && styles.tierChipActive]}>
                      <Text style={[styles.tierChipTitle, active && { color: Colors.gold }]}>
                        {t.name}
                      </Text>
                      <Text style={[styles.tierChipPrice, active && { color: Colors.white }]}>
                        {formatRupiah(t.price)}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <View style={styles.qtyRow}>
                <View>
                  <Text style={styles.fieldTitle}>Jumlah Tiket</Text>
                  <Text style={styles.fieldHint}>
                    Maks. 6 tiket • Tersisa {remainingQuota} kuota
                  </Text>
                </View>
                <View style={styles.stepper}>
                  <Pressable
                    onPress={() => {
                      Haptics.selectionAsync().catch(() => {});
                      setQuantity((q) => Math.max(1, q - 1));
                    }}
                    style={[styles.qtyBtn, quantity <= 1 && styles.qtyBtnDisabled]}>
                    <Ionicons name="remove" size={18} color={Colors.navy} />
                  </Pressable>
                  <Text style={styles.qtyValue}>{quantity}</Text>
                  <Pressable
                    onPress={() => {
                      Haptics.selectionAsync().catch(() => {});
                      setQuantity((q) => Math.min(maxSelectable, q + 1));
                    }}
                    style={[styles.qtyBtn, quantity >= maxSelectable && styles.qtyBtnDisabled]}>
                    <Ionicons name="add" size={18} color={Colors.navy} />
                  </Pressable>
                </View>
              </View>
            </View>

            {/* Buyer Information Form */}
            <View style={styles.card}>
              <Text style={styles.sectionLabel}>2. DATA PEMESAN (PENERIMA E-TIKET)</Text>

              <View style={styles.fieldGroup}>
                <Text style={styles.inputLabel}>Nama Lengkap (Sesuai KTP/SIM) *</Text>
                <TextInput
                  value={buyerName}
                  onChangeText={(val) => {
                    setBuyerName(val);
                    if (buyerErrors.name) setBuyerErrors((e) => ({ ...e, name: undefined }));
                  }}
                  placeholder="Contoh: Alya Nadhira"
                  placeholderTextColor={Colors.textSubtle}
                  style={[styles.input, buyerErrors.name && styles.inputError]}
                />
                {buyerErrors.name && <Text style={styles.errorText}>{buyerErrors.name}</Text>}
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.inputLabel}>Alamat Email *</Text>
                <TextInput
                  value={buyerEmail}
                  onChangeText={(val) => {
                    setBuyerEmail(val);
                    if (buyerErrors.email) setBuyerErrors((e) => ({ ...e, email: undefined }));
                  }}
                  placeholder="nama@email.com"
                  placeholderTextColor={Colors.textSubtle}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  style={[styles.input, buyerErrors.email && styles.inputError]}
                />
                {buyerErrors.email && <Text style={styles.errorText}>{buyerErrors.email}</Text>}
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.inputLabel}>Nomor WhatsApp / HP *</Text>
                <TextInput
                  value={buyerPhone}
                  onChangeText={(val) => {
                    setBuyerPhone(val.replace(/\D/g, '').slice(0, 15));
                    if (buyerErrors.phone) setBuyerErrors((e) => ({ ...e, phone: undefined }));
                  }}
                  placeholder="08xxxxxxxxxx"
                  placeholderTextColor={Colors.textSubtle}
                  keyboardType="phone-pad"
                  style={[styles.input, buyerErrors.phone && styles.inputError]}
                />
                {buyerErrors.phone && <Text style={styles.errorText}>{buyerErrors.phone}</Text>}
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.inputLabel}>NIK KTP (Opsional untuk validasi gate)</Text>
                <TextInput
                  value={buyerNik}
                  onChangeText={(val) => {
                    setBuyerNik(val.replace(/\D/g, '').slice(0, 16));
                    if (buyerErrors.nik) setBuyerErrors((e) => ({ ...e, nik: undefined }));
                  }}
                  placeholder="16 digit NIK"
                  placeholderTextColor={Colors.textSubtle}
                  keyboardType="number-pad"
                  maxLength={16}
                  style={[styles.input, buyerErrors.nik && styles.inputError]}
                />
                {buyerErrors.nik && <Text style={styles.errorText}>{buyerErrors.nik}</Text>}
              </View>
            </View>

            {/* Promo & Voucher */}
            <View style={styles.card}>
              <Text style={styles.sectionLabel}>3. PROMO & VOUCHER DISKON</Text>

              <View style={styles.promoToggleList}>
                {PROMOS.map((promo) => {
                  const active = selectedPromos.includes(promo.id);
                  return (
                    <Pressable
                      key={promo.id}
                      onPress={() => toggleCheckoutPromo(promo.id)}
                      style={[styles.promoChoice, active && styles.promoChoiceActive]}>
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.promoChoiceTitle, active && { color: Colors.white }]}>
                          {promo.title} ({promo.benefit})
                        </Text>
                        <Text
                          style={[
                            styles.promoChoiceSub,
                            active && { color: Colors.goldLight },
                          ]}>
                          Kode: {promo.code}
                        </Text>
                      </View>
                      <Ionicons
                        name={active ? 'checkmark-circle' : 'add-circle-outline'}
                        size={20}
                        color={active ? Colors.gold : Colors.navy}
                      />
                    </Pressable>
                  );
                })}
              </View>

              <View style={styles.voucherRow}>
                <TextInput
                  value={promoCodeInput}
                  onChangeText={(txt) => {
                    setPromoCodeInput(txt.toUpperCase());
                    setPromoFeedback(null);
                  }}
                  placeholder="Punya kode? Contoh: EARLYBIRD30"
                  placeholderTextColor={Colors.textSubtle}
                  autoCapitalize="characters"
                  style={[styles.input, { flex: 1 }]}
                />
                <Pressable
                  onPress={handleApplyPromoCode}
                  style={[
                    styles.voucherBtn,
                    !promoCodeInput.trim() && { opacity: 0.45 },
                  ]}
                  disabled={!promoCodeInput.trim()}>
                  <Text style={styles.voucherBtnText}>Pakai</Text>
                </Pressable>
              </View>

              {promoFeedback && (
                <Text
                  style={[
                    styles.promoMsg,
                    { color: promoFeedback.ok ? Colors.success : Colors.danger },
                  ]}>
                  {promoFeedback.message}
                </Text>
              )}
            </View>
          </>
        ) : (
          <>
            {/* Step 2: Payment Channels */}
            <View style={styles.card}>
              <Text style={styles.sectionLabel}>PILIH METODE PEMBAYARAN</Text>

              <View style={styles.channelList}>
                {PAYMENT_CHANNELS.map((pm) => {
                  const active = channel === pm.id;
                  return (
                    <Pressable
                      key={pm.id}
                      onPress={() => {
                        Haptics.selectionAsync().catch(() => {});
                        setChannel(pm.id);
                        setPaymentError('');
                      }}
                      style={[styles.channelItem, active && styles.channelItemActive]}>
                      <View style={{ flex: 1 }}>
                        <View style={styles.channelTitleRow}>
                          <Text style={[styles.channelLabel, active && { fontFamily: FontFamily.sansBold }]}>
                            {pm.label}
                          </Text>
                          {pm.tag && (
                            <View style={styles.channelTag}>
                              <Text style={styles.channelTagText}>{pm.tag}</Text>
                            </View>
                          )}
                        </View>
                        <Text style={styles.channelSub}>{pm.subtitle}</Text>
                      </View>
                      <View style={[styles.radio, active && styles.radioActive]}>
                        {active && <View style={styles.radioDot} />}
                      </View>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {/* Channel Verification Details */}
            <View style={styles.card}>
              <Text style={styles.sectionLabel}>DETAIL VERIFIKASI PEMBAYARAN</Text>

              {channel === 'qris' && (
                <View style={styles.infoBox}>
                  <Ionicons name="qr-code-outline" size={24} color={Colors.navy} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.infoBoxTitle}>QRIS Instan Otomatis</Text>
                    <Text style={styles.infoBoxDesc}>
                      Kode QRIS unik dibuat di layar transaksi berikutnya. Mendukung GoPay, OVO,
                      DANA, ShopeePay, BCA, Mandiri, dan seluruh mobile banking. Berlaku 10 menit.
                    </Text>
                  </View>
                </View>
              )}

              {channel === 'va' && (
                <View style={{ gap: 12 }}>
                  <Text style={styles.inputLabel}>Pilih Bank Virtual Account</Text>
                  <View style={styles.subGrid}>
                    {VA_BANKS.map((bank) => {
                      const active = bankId === bank.id;
                      return (
                        <Pressable
                          key={bank.id}
                          onPress={() => {
                            Haptics.selectionAsync().catch(() => {});
                            setBankId(bank.id);
                          }}
                          style={[styles.subOption, active && styles.subOptionActive]}>
                          <Text
                            style={[
                              styles.subOptionText,
                              active && styles.subOptionTextActive,
                            ]}>
                            {bank.label}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                  <View style={styles.infoBox}>
                    <Ionicons name="business-outline" size={20} color={Colors.navy} />
                    <Text style={[styles.infoBoxDesc, { flex: 1 }]}>
                      Nomor Virtual Account {bankId} akan langsung diterbitkan setelah kamu menekan
                      Lanjutkan Pembayaran.
                    </Text>
                  </View>
                </View>
              )}

              {channel === 'ewallet' && (
                <View style={{ gap: 12 }}>
                  <Text style={styles.inputLabel}>Pilih Aplikasi E-Wallet</Text>
                  <View style={styles.subGrid}>
                    {EWALLET_OPTIONS.map((w) => {
                      const active = ewalletId === w.id;
                      return (
                        <Pressable
                          key={w.id}
                          onPress={() => {
                            Haptics.selectionAsync().catch(() => {});
                            setEwalletId(w.id);
                          }}
                          style={[styles.subOption, active && styles.subOptionActive]}>
                          <Text
                            style={[
                              styles.subOptionText,
                              active && styles.subOptionTextActive,
                            ]}>
                            {w.label}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                  <View style={styles.fieldGroup}>
                    <Text style={styles.inputLabel}>Nomor HP Akun {ewalletId} *</Text>
                    <TextInput
                      value={ewalletPhone}
                      onChangeText={(v) => {
                        setEwalletPhone(v.replace(/\D/g, '').slice(0, 15));
                        setPaymentError('');
                      }}
                      placeholder="08xxxxxxxxxx"
                      placeholderTextColor={Colors.textSubtle}
                      keyboardType="phone-pad"
                      style={styles.input}
                    />
                  </View>
                </View>
              )}

              {channel === 'card' && (
                <View style={{ gap: 12 }}>
                  <View style={styles.fieldGroup}>
                    <Text style={styles.inputLabel}>Nomor Kartu (16 Digit) *</Text>
                    <TextInput
                      value={cardNumber}
                      onChangeText={(v) => {
                        setCardNumber(formatCardNumber(v));
                        setPaymentError('');
                      }}
                      placeholder="1234 5678 9012 3456"
                      placeholderTextColor={Colors.textSubtle}
                      keyboardType="number-pad"
                      maxLength={19}
                      style={styles.input}
                    />
                  </View>
                  <View style={styles.fieldGroup}>
                    <Text style={styles.inputLabel}>Nama Pemegang Kartu *</Text>
                    <TextInput
                      value={cardName}
                      onChangeText={(v) => {
                        setCardName(v.toUpperCase());
                        setPaymentError('');
                      }}
                      placeholder="NAMA SESUAI KARTU"
                      placeholderTextColor={Colors.textSubtle}
                      autoCapitalize="characters"
                      style={styles.input}
                    />
                  </View>
                  <View style={styles.cardSplitRow}>
                    <View style={[styles.fieldGroup, { flex: 1 }]}>
                      <Text style={styles.inputLabel}>Masa Berlaku *</Text>
                      <TextInput
                        value={cardExpiry}
                        onChangeText={(v) => {
                          setCardExpiry(formatCardExpiry(v));
                          setPaymentError('');
                        }}
                        placeholder="MM/YY"
                        placeholderTextColor={Colors.textSubtle}
                        keyboardType="number-pad"
                        maxLength={5}
                        style={styles.input}
                      />
                    </View>
                    <View style={[styles.fieldGroup, { flex: 1 }]}>
                      <Text style={styles.inputLabel}>CVV *</Text>
                      <TextInput
                        value={cardCvv}
                        onChangeText={(v) => {
                          setCardCvv(v.replace(/\D/g, '').slice(0, 4));
                          setPaymentError('');
                        }}
                        placeholder="•••"
                        placeholderTextColor={Colors.textSubtle}
                        keyboardType="number-pad"
                        secureTextEntry
                        maxLength={4}
                        style={styles.input}
                      />
                    </View>
                  </View>
                </View>
              )}

              {paymentError ? <Text style={styles.errorBanner}>{paymentError}</Text> : null}
            </View>
          </>
        )}

        {/* Summary Card */}
        <View style={styles.card}>
          <Text style={styles.sectionLabel}>RINCIAN PEMBAYARAN</Text>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>
              {selectedTier.name} × {quantity} tiket
            </Text>
            <Text style={styles.summaryVal}>{formatRupiah(pricing.subtotal)}</Text>
          </View>
          {pricing.earlyBirdDiscount > 0 && (
            <View style={styles.summaryRow}>
              <Text style={[styles.summaryLabel, { color: Colors.success }]}>
                Promo Early Bird (30%)
              </Text>
              <Text style={[styles.summaryVal, { color: Colors.success }]}>
                -{formatRupiah(pricing.earlyBirdDiscount)}
              </Text>
            </View>
          )}
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Biaya Layanan (5%)</Text>
            <Text
              style={[
                styles.summaryVal,
                pricing.adminFeeWaived && { color: Colors.success },
              ]}>
              {pricing.adminFeeWaived ? 'Gratis (Promo)' : formatRupiah(pricing.adminFee)}
            </Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.summaryRow}>
            <Text style={styles.totalLabel}>Total Pembayaran</Text>
            <Text style={styles.totalVal}>{formatRupiah(pricing.total)}</Text>
          </View>
        </View>
      </ScrollView>

      {/* Sticky Bottom CTA */}
      <View
        style={[
          styles.stickyFooter,
          { paddingBottom: Math.max(insets.bottom, 14) },
        ]}>
        <View style={{ flex: 1 }}>
          <Text style={styles.footerLabel}>Total Tagihan</Text>
          <Text style={styles.footerTotal}>{formatRupiah(pricing.total)}</Text>
        </View>

        <Pressable
          onPress={step === 1 ? handleContinueToStep2 : handleCreateTransaction}
          disabled={remainingQuota <= 0 || holdSeconds === 0}
          style={({ pressed }) => [
            styles.ctaBtn,
            pressed && { opacity: 0.9 },
            (remainingQuota <= 0 || holdSeconds === 0) && { opacity: 0.5 },
          ]}>
          <Text style={styles.ctaBtnText}>
            {step === 1 ? 'Pilih Pembayaran' : 'Buat Transaksi'}
          </Text>
          <Ionicons name="arrow-forward" size={17} color={Colors.navy} />
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.cream,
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
    fontSize: 9.5,
    letterSpacing: 1.2,
    color: Colors.gold,
  },
  headerTitle: {
    fontFamily: FontFamily.serifBold,
    fontSize: 18,
    color: Colors.navy,
  },
  timerPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.cream,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radius.pill,
  },
  timerPillUrgent: {
    backgroundColor: Colors.warningBg,
    borderColor: Colors.warning,
  },
  timerPillExpired: {
    backgroundColor: Colors.dangerBg,
    borderColor: Colors.danger,
  },
  timerText: {
    fontFamily: FontFamily.sansBold,
    fontSize: 12,
    color: Colors.navy,
  },
  stepperWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 12,
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  stepItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  stepDot: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: Colors.cream,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepDotActive: {
    backgroundColor: Colors.navy,
    borderColor: Colors.navy,
  },
  stepNum: {
    fontFamily: FontFamily.sansBold,
    fontSize: 11,
    color: Colors.textSubtle,
  },
  stepNumActive: {
    color: Colors.gold,
  },
  stepLabel: {
    fontFamily: FontFamily.sansSemiBold,
    fontSize: 11,
    color: Colors.textSubtle,
  },
  stepLabelActive: {
    color: Colors.navy,
  },
  stepLine: {
    flex: 1,
    height: 1.5,
    backgroundColor: Colors.border,
    marginHorizontal: 8,
  },
  stepLineActive: {
    backgroundColor: Colors.navy,
  },
  expiredBanner: {
    marginHorizontal: 20,
    marginTop: 14,
    backgroundColor: Colors.dangerBg,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.danger,
    paddingHorizontal: 14,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  expiredText: {
    flex: 1,
    fontFamily: FontFamily.sansSemiBold,
    fontSize: 12,
    color: Colors.danger,
  },
  renewBtn: {
    backgroundColor: Colors.navy,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radius.pill,
  },
  renewBtnText: {
    fontFamily: FontFamily.sansBold,
    fontSize: 11,
    color: Colors.gold,
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 120,
    gap: 14,
  },
  concertCard: {
    backgroundColor: Colors.navy,
    borderRadius: Radius.md,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderColor: Colors.gold,
  },
  concertThumb: {
    width: 58,
    height: 58,
    borderRadius: 10,
  },
  concertKicker: {
    fontFamily: FontFamily.sansBold,
    fontSize: 9,
    letterSpacing: 1.2,
    color: Colors.gold,
  },
  concertTitle: {
    fontFamily: FontFamily.serifBold,
    fontSize: 16,
    color: Colors.white,
    lineHeight: 20,
  },
  concertMeta: {
    fontFamily: FontFamily.sans,
    fontSize: 11.5,
    color: Colors.goldLight,
    marginTop: 2,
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
  tierPillRow: {
    flexDirection: 'row',
    gap: 8,
  },
  tierChip: {
    flex: 1,
    backgroundColor: Colors.cream,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 9,
  },
  tierChipActive: {
    backgroundColor: Colors.navy,
    borderColor: Colors.navy,
  },
  tierChipTitle: {
    fontFamily: FontFamily.sansBold,
    fontSize: 11,
    color: Colors.navy,
  },
  tierChipPrice: {
    fontFamily: FontFamily.sansSemiBold,
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 2,
  },
  qtyRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 4,
  },
  fieldTitle: {
    fontFamily: FontFamily.sansSemiBold,
    fontSize: 14,
    color: Colors.navy,
  },
  fieldHint: {
    fontFamily: FontFamily.sans,
    fontSize: 11.5,
    color: Colors.textMuted,
    marginTop: 2,
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  qtyBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: Colors.cream,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyBtnDisabled: {
    opacity: 0.4,
  },
  qtyValue: {
    fontFamily: FontFamily.sansBold,
    fontSize: 16,
    color: Colors.navy,
    minWidth: 20,
    textAlign: 'center',
  },
  fieldGroup: {
    gap: 5,
  },
  inputLabel: {
    fontFamily: FontFamily.sansSemiBold,
    fontSize: 12,
    color: Colors.navy,
  },
  input: {
    backgroundColor: Colors.cream,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 13,
    paddingVertical: 11,
    fontFamily: FontFamily.sans,
    fontSize: 14,
    color: Colors.navy,
  },
  inputError: {
    borderColor: Colors.danger,
  },
  errorText: {
    fontFamily: FontFamily.sansMedium,
    fontSize: 11.5,
    color: Colors.danger,
  },
  promoToggleList: {
    gap: 8,
  },
  promoChoice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Colors.cream,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  promoChoiceActive: {
    backgroundColor: Colors.navy,
    borderColor: Colors.gold,
  },
  promoChoiceTitle: {
    fontFamily: FontFamily.sansSemiBold,
    fontSize: 12.5,
    color: Colors.navy,
  },
  promoChoiceSub: {
    fontFamily: FontFamily.sans,
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 1,
  },
  voucherRow: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
  },
  voucherBtn: {
    backgroundColor: Colors.navy,
    borderRadius: Radius.sm,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  voucherBtnText: {
    fontFamily: FontFamily.sansBold,
    fontSize: 13,
    color: Colors.gold,
  },
  promoMsg: {
    fontFamily: FontFamily.sansMedium,
    fontSize: 12,
  },
  channelList: {
    gap: 8,
  },
  channelItem: {
    backgroundColor: Colors.cream,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 14,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  channelItemActive: {
    backgroundColor: '#FAF8F3',
    borderColor: Colors.navy,
    borderWidth: 1.5,
  },
  channelTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  channelLabel: {
    fontFamily: FontFamily.sansSemiBold,
    fontSize: 14,
    color: Colors.navy,
  },
  channelTag: {
    backgroundColor: Colors.goldMuted,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  channelTagText: {
    fontFamily: FontFamily.sansBold,
    fontSize: 10,
    color: Colors.navy,
  },
  channelSub: {
    fontFamily: FontFamily.sans,
    fontSize: 12,
    color: Colors.textMuted,
    marginTop: 2,
  },
  radio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioActive: {
    borderColor: Colors.navy,
  },
  radioDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: Colors.navy,
  },
  infoBox: {
    backgroundColor: Colors.cream,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  infoBoxTitle: {
    fontFamily: FontFamily.sansBold,
    fontSize: 13,
    color: Colors.navy,
    marginBottom: 2,
  },
  infoBoxDesc: {
    fontFamily: FontFamily.sans,
    fontSize: 12,
    lineHeight: 17,
    color: Colors.textMuted,
  },
  subGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  subOption: {
    flexGrow: 1,
    minWidth: '45%',
    backgroundColor: Colors.cream,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingVertical: 10,
    alignItems: 'center',
  },
  subOptionActive: {
    backgroundColor: Colors.navy,
    borderColor: Colors.navy,
  },
  subOptionText: {
    fontFamily: FontFamily.sansBold,
    fontSize: 12.5,
    color: Colors.navy,
  },
  subOptionTextActive: {
    color: Colors.gold,
  },
  cardSplitRow: {
    flexDirection: 'row',
    gap: 10,
  },
  errorBanner: {
    backgroundColor: Colors.dangerBg,
    borderRadius: Radius.sm,
    padding: 10,
    fontFamily: FontFamily.sansMedium,
    fontSize: 12,
    color: Colors.danger,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  summaryLabel: {
    fontFamily: FontFamily.sans,
    fontSize: 13,
    color: Colors.textMuted,
  },
  summaryVal: {
    fontFamily: FontFamily.sansSemiBold,
    fontSize: 13,
    color: Colors.navy,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.border,
  },
  totalLabel: {
    fontFamily: FontFamily.sansBold,
    fontSize: 14,
    color: Colors.navy,
  },
  totalVal: {
    fontFamily: FontFamily.sansBold,
    fontSize: 18,
    color: Colors.navy,
  },
  stickyFooter: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: Colors.surface,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingHorizontal: 20,
    paddingTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    shadowColor: '#0D1326',
    shadowOffset: { width: 0, height: -6 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 10,
  },
  footerLabel: {
    fontFamily: FontFamily.sansSemiBold,
    fontSize: 11,
    color: Colors.textMuted,
  },
  footerTotal: {
    fontFamily: FontFamily.sansBold,
    fontSize: 18,
    color: Colors.navy,
  },
  ctaBtn: {
    backgroundColor: Colors.gold,
    borderRadius: Radius.pill,
    paddingHorizontal: 20,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  ctaBtnText: {
    fontFamily: FontFamily.sansBold,
    fontSize: 14,
    color: Colors.navy,
  },
});
