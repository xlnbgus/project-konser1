import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import React, { useState } from 'react';
import {
  Animated,
  Easing,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { Colors, FontFamily, Radius } from '@/constants/theme';
import { OwnedTicket, useSonata } from '@/context/SonataContext';
import { Concert, PAYMENT_METHODS, PaymentMethod, TicketTier } from '@/data/concerts';
import { formatDateShort, formatRupiah } from '@/utils/format';

interface CheckoutSheetProps {
  visible: boolean;
  concert: Concert;
  tier: TicketTier;
  onClose: () => void;
}

export function CheckoutSheet({ visible, concert, tier, onClose }: CheckoutSheetProps) {
  const { calculatePricing, getRemainingQuota, isPromoActive, purchaseTicket } = useSonata();
  const [quantity, setQuantity] = useState(1);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod['id']>('QRIS');
  const [phase, setPhase] = useState<'form' | 'printing' | 'done'>('form');
  const [mintedTicket, setMintedTicket] = useState<OwnedTicket | null>(null);

  const [printSlide] = useState(() => new Animated.Value(-180));
  const [printOpacity] = useState(() => new Animated.Value(0));

  const remainingQuota = getRemainingQuota(concert.id);
  const maxSelectable = Math.max(1, Math.min(6, remainingQuota));
  const pricing = calculatePricing(tier.price, quantity);

  const handleClose = () => {
    setQuantity(1);
    setPaymentMethod('QRIS');
    setPhase('form');
    setMintedTicket(null);
    printSlide.setValue(-180);
    printOpacity.setValue(0);
    onClose();
  };

  const handlePay = async () => {
    if (remainingQuota <= 0) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    setPhase('printing');

    const ticket = await purchaseTicket({
      concert,
      tier,
      quantity,
      paymentMethod,
    });
    setMintedTicket(ticket);

    printSlide.setValue(-170);
    printOpacity.setValue(1);
    Animated.timing(printSlide, {
      toValue: 0,
      duration: 1350,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start(() => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      setPhase('done');
    });
  };

  const handleGoToWallet = () => {
    handleClose();
    router.replace('/(tabs)/tiket');
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={handleClose}>
      <View style={styles.backdrop}>
        <Pressable
          style={styles.backdropTouch}
          onPress={phase === 'printing' ? undefined : handleClose}
        />

        <View style={styles.sheet}>
          <View style={styles.handle} />

          {phase === 'form' ? (
            <>
              <View style={styles.sheetHeader}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.kicker}>CHECKOUT KILAT</Text>
                  <Text style={styles.sheetTitle} numberOfLines={1}>
                    {concert.shortTitle}
                  </Text>
                  <Text style={styles.sheetSub}>
                    {tier.name} • {formatDateShort(concert.date)}
                  </Text>
                </View>
                <Pressable onPress={handleClose} style={styles.closeBtn} hitSlop={10}>
                  <Ionicons name="close" size={20} color={Colors.navy} />
                </Pressable>
              </View>

              <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.scrollContent}>
                {/* Quantity */}
                <View style={styles.cardRow}>
                  <View>
                    <Text style={styles.label}>Jumlah Tiket</Text>
                    <Text style={styles.subLabel}>Tersisa {remainingQuota} kuota tersedia</Text>
                  </View>
                  <View style={styles.stepper}>
                    <Pressable
                      onPress={() => {
                        Haptics.selectionAsync().catch(() => {});
                        setQuantity((q) => Math.max(1, q - 1));
                      }}
                      style={[styles.stepBtn, quantity <= 1 && styles.stepBtnDisabled]}>
                      <Ionicons name="remove" size={18} color={Colors.navy} />
                    </Pressable>
                    <Text style={styles.qtyValue}>{quantity}</Text>
                    <Pressable
                      onPress={() => {
                        Haptics.selectionAsync().catch(() => {});
                        setQuantity((q) => Math.min(maxSelectable, q + 1));
                      }}
                      style={[styles.stepBtn, quantity >= maxSelectable && styles.stepBtnDisabled]}>
                      <Ionicons name="add" size={18} color={Colors.navy} />
                    </Pressable>
                  </View>
                </View>

                {/* Active Promos Banner */}
                {(isPromoActive('early-bird') || isPromoActive('new-user')) && (
                  <View style={styles.promoBox}>
                    <Ionicons name="sparkles" size={16} color={Colors.gold} />
                    <Text style={styles.promoBoxText}>
                      Promo aktif otomatis diterapkan:{' '}
                      {[
                        isPromoActive('early-bird') ? 'Early Bird (-30%)' : null,
                        isPromoActive('new-user') ? 'Bebas Biaya Admin' : null,
                      ]
                        .filter(Boolean)
                        .join(' & ')}
                    </Text>
                  </View>
                )}

                {/* Payment Method */}
                <Text style={[styles.label, { marginTop: 6, marginBottom: 8 }]}>
                  Metode Pembayaran
                </Text>
                <View style={styles.paymentList}>
                  {PAYMENT_METHODS.map((pm) => {
                    const active = paymentMethod === pm.id;
                    return (
                      <Pressable
                        key={pm.id}
                        onPress={() => {
                          Haptics.selectionAsync().catch(() => {});
                          setPaymentMethod(pm.id);
                        }}
                        style={[styles.paymentItem, active && styles.paymentItemActive]}>
                        <View style={{ flex: 1 }}>
                          <View style={styles.pmTitleRow}>
                            <Text style={[styles.pmLabel, active && styles.pmLabelActive]}>
                              {pm.label}
                            </Text>
                            {pm.tag && (
                              <View style={styles.pmTag}>
                                <Text style={styles.pmTagText}>{pm.tag}</Text>
                              </View>
                            )}
                          </View>
                          <Text style={styles.pmSub}>{pm.subtitle}</Text>
                        </View>
                        <View style={[styles.radio, active && styles.radioActive]}>
                          {active && <View style={styles.radioDot} />}
                        </View>
                      </Pressable>
                    );
                  })}
                </View>

                {/* Summary */}
                <View style={styles.summaryCard}>
                  <View style={styles.summaryRow}>
                    <Text style={styles.summaryLabel}>
                      {tier.name} × {quantity}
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

              <Pressable
                onPress={handlePay}
                disabled={remainingQuota <= 0}
                style={({ pressed }) => [
                  styles.payBtn,
                  pressed && { opacity: 0.9 },
                  remainingQuota <= 0 && { opacity: 0.5 },
                ]}>
                <Text style={styles.payBtnText}>
                  {remainingQuota <= 0
                    ? 'Kuota Habis'
                    : `Bayar ${formatRupiah(pricing.total)} via ${paymentMethod}`}
                </Text>
                <Ionicons name="arrow-forward" size={18} color={Colors.navy} />
              </Pressable>
            </>
          ) : (
            <View style={styles.printingContainer}>
              <Text style={styles.kicker}>
                {phase === 'printing' ? 'MENCETAK E-TIKET' : 'E-TIKET SIAP'}
              </Text>
              <Text style={styles.printingTitle}>
                {phase === 'printing'
                  ? 'Menyiapkan pas masukmu...'
                  : 'Tiket Resmi Tersimpan!'}
              </Text>

              {/* Printer Slot */}
              <View style={styles.printerSlot}>
                <View style={styles.printerMouth} />
              </View>

              {/* Sliding Ticket Preview */}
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
                      <Text style={styles.printedBadgeText}>{tier.name.toUpperCase()}</Text>
                    </View>
                  </View>
                  <Text style={styles.printedEvent} numberOfLines={2}>
                    {concert.title}
                  </Text>
                  <Text style={styles.printedMeta}>
                    {formatDateShort(concert.date)} • {concert.venue}
                  </Text>
                  <View style={styles.printedPerf}>
                    <View style={styles.perfNotchLeft} />
                    <View style={styles.perfLine} />
                    <View style={styles.perfNotchRight} />
                  </View>
                  <View style={styles.printedBottom}>
                    <View>
                      <Text style={styles.printedCodeLabel}>KODE TIKET</Text>
                      <Text style={styles.printedCode}>{mintedTicket?.ticketCode ?? 'SNT-...'}</Text>
                    </View>
                    <Text style={styles.printedQty}>{quantity}x Tiket</Text>
                  </View>
                </Animated.View>
              </View>

              {phase === 'done' && (
                <View style={styles.doneActions}>
                  <Pressable onPress={handleGoToWallet} style={styles.walletBtn}>
                    <Ionicons name="ticket" size={18} color={Colors.navy} />
                    <Text style={styles.walletBtnText}>Lihat di Tiket Saya</Text>
                  </Pressable>
                  <Pressable onPress={handleClose} style={styles.stayBtn}>
                    <Text style={styles.stayBtnText}>Kembali ke Konser</Text>
                  </Pressable>
                </View>
              )}
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(17, 25, 46, 0.56)',
    justifyContent: 'flex-end',
  },
  backdropTouch: {
    flex: 1,
  },
  sheet: {
    backgroundColor: Colors.cream,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 28,
    maxHeight: '88%',
  },
  handle: {
    width: 42,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.border,
    alignSelf: 'center',
    marginBottom: 14,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  kicker: {
    fontFamily: FontFamily.sansBold,
    fontSize: 10,
    letterSpacing: 1.4,
    color: Colors.gold,
    marginBottom: 2,
  },
  sheetTitle: {
    fontFamily: FontFamily.serifBold,
    fontSize: 22,
    color: Colors.navy,
  },
  sheetSub: {
    fontFamily: FontFamily.sansMedium,
    fontSize: 13,
    color: Colors.textMuted,
    marginTop: 2,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    paddingBottom: 18,
    gap: 12,
  },
  cardRow: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  label: {
    fontFamily: FontFamily.sansSemiBold,
    fontSize: 14,
    color: Colors.navy,
  },
  subLabel: {
    fontFamily: FontFamily.sans,
    fontSize: 12,
    color: Colors.textMuted,
    marginTop: 2,
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  stepBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: Colors.cream,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepBtnDisabled: {
    opacity: 0.4,
  },
  qtyValue: {
    fontFamily: FontFamily.sansBold,
    fontSize: 16,
    color: Colors.navy,
    minWidth: 20,
    textAlign: 'center',
  },
  promoBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.navy,
    borderRadius: Radius.md,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  promoBoxText: {
    flex: 1,
    fontFamily: FontFamily.sansMedium,
    fontSize: 12,
    color: Colors.cream,
  },
  paymentList: {
    gap: 8,
  },
  paymentItem: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 14,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  paymentItemActive: {
    borderColor: Colors.navy,
    backgroundColor: '#FAF8F3',
  },
  pmTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  pmLabel: {
    fontFamily: FontFamily.sansSemiBold,
    fontSize: 14,
    color: Colors.navy,
  },
  pmLabelActive: {
    fontFamily: FontFamily.sansBold,
  },
  pmTag: {
    backgroundColor: Colors.goldMuted,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  pmTagText: {
    fontFamily: FontFamily.sansBold,
    fontSize: 10,
    color: Colors.navy,
  },
  pmSub: {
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
  summaryCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 14,
    gap: 8,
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
    marginVertical: 2,
  },
  totalLabel: {
    fontFamily: FontFamily.sansBold,
    fontSize: 14,
    color: Colors.navy,
  },
  totalVal: {
    fontFamily: FontFamily.sansBold,
    fontSize: 17,
    color: Colors.navy,
  },
  payBtn: {
    marginTop: 8,
    backgroundColor: Colors.gold,
    borderRadius: Radius.pill,
    paddingVertical: 15,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  payBtnText: {
    fontFamily: FontFamily.sansBold,
    fontSize: 15,
    color: Colors.navy,
  },
  printingContainer: {
    alignItems: 'center',
    paddingVertical: 16,
  },
  printingTitle: {
    fontFamily: FontFamily.serifBold,
    fontSize: 22,
    color: Colors.navy,
    marginBottom: 18,
  },
  printerSlot: {
    width: '88%',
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
    opacity: 0.7,
  },
  ticketViewport: {
    width: '84%',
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
  doneActions: {
    width: '100%',
    gap: 10,
    marginTop: 10,
  },
  walletBtn: {
    backgroundColor: Colors.gold,
    borderRadius: Radius.pill,
    paddingVertical: 15,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  walletBtnText: {
    fontFamily: FontFamily.sansBold,
    fontSize: 15,
    color: Colors.navy,
  },
  stayBtn: {
    paddingVertical: 10,
    alignItems: 'center',
  },
  stayBtnText: {
    fontFamily: FontFamily.sansSemiBold,
    fontSize: 13,
    color: Colors.textMuted,
  },
});
