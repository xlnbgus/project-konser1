import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import React, { useState } from 'react';
import { Animated, Modal, Pressable, Share, StyleSheet, Text, View } from 'react-native';

import { QrMatrix } from '@/components/QrMatrix';
import { Colors, FontFamily, Radius } from '@/constants/theme';
import { OwnedTicket } from '@/context/SonataContext';
import {
  formatDateFull,
  formatDateShort,
  formatRupiah,
  getCountdownLabel,
} from '@/utils/format';

interface CollectibleTicketCardProps {
  ticket: OwnedTicket;
}

export function CollectibleTicketCard({ ticket }: CollectibleTicketCardProps) {
  const [isFlipped, setIsFlipped] = useState(false);
  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [flipAnim] = useState(() => new Animated.Value(0));

  const isVip = ticket.tierKey === 'vip';
  const countdown = getCountdownLabel(ticket.date);

  const handleFlip = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    const toValue = isFlipped ? 0 : 1;
    setIsFlipped(!isFlipped);
    Animated.spring(flipAnim, {
      toValue,
      friction: 8,
      tension: 45,
      useNativeDriver: true,
    }).start();
  };

  const frontRotate = flipAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '180deg'],
  });

  const backRotate = flipAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['180deg', '360deg'],
  });

  const frontOpacity = flipAnim.interpolate({
    inputRange: [0, 0.5, 0.5, 1],
    outputRange: [1, 1, 0, 0],
  });

  const backOpacity = flipAnim.interpolate({
    inputRange: [0, 0.5, 0.5, 1],
    outputRange: [0, 0, 1, 1],
  });

  const handleShareTicket = async () => {
    Haptics.selectionAsync().catch(() => {});
    try {
      await Share.share({
        message: `E-Tiket sonata\nKonser: ${ticket.concertTitle}\nKode: ${ticket.ticketCode}\nKategori: ${ticket.tierName} (${ticket.quantity}x)\nKursi/Zona: ${ticket.seatNumbers}\nJadwal: ${formatDateFull(ticket.date)} • ${ticket.time}\nLokasi: ${ticket.venue}, ${ticket.city}`,
      });
    } catch {
      // ignore cancel
    }
  };

  return (
    <>
      <View style={styles.wrapper}>
        <Pressable onPress={handleFlip} style={styles.flipContainer}>
          {/* FRONT SIDE */}
          <Animated.View
            pointerEvents={isFlipped ? 'none' : 'auto'}
            style={[
              styles.card,
              isVip ? styles.cardVip : styles.cardStandard,
              {
                opacity: frontOpacity,
                transform: [{ perspective: 1000 }, { rotateY: frontRotate }],
              },
            ]}>
            <View style={styles.topMeta}>
              <View style={styles.brandRow}>
                <Text style={[styles.brandText, isVip ? styles.textGold : styles.textNavy]}>
                  sonata
                </Text>
                <View style={[styles.tierPill, isVip ? styles.tierPillVip : styles.tierPillStd]}>
                  <Text
                    style={[
                      styles.tierPillText,
                      isVip ? { color: Colors.navy } : { color: Colors.white },
                    ]}>
                    {ticket.tierName.toUpperCase()}
                  </Text>
                </View>
              </View>

              <View style={[styles.countdownBadge, isVip && styles.countdownBadgeVip]}>
                <Ionicons
                  name="time-outline"
                  size={12}
                  color={isVip ? Colors.goldLight : Colors.navy}
                />
                <Text style={[styles.countdownText, isVip && { color: Colors.goldLight }]}>
                  {countdown.label}
                </Text>
              </View>
            </View>

            <Text style={[styles.concertTitle, isVip && { color: Colors.white }]} numberOfLines={2}>
              {ticket.concertTitle}
            </Text>

            <View style={styles.infoGrid}>
              <View style={styles.infoCol}>
                <Text style={[styles.infoLabel, isVip && styles.infoLabelVip]}>TANGGAL & WAKTU</Text>
                <Text style={[styles.infoVal, isVip && { color: Colors.cream }]}>
                  {formatDateShort(ticket.date)} • {ticket.time}
                </Text>
              </View>
              <View style={styles.infoCol}>
                <Text style={[styles.infoLabel, isVip && styles.infoLabelVip]}>LOKASI</Text>
                <Text style={[styles.infoVal, isVip && { color: Colors.cream }]} numberOfLines={1}>
                  {ticket.venue}
                </Text>
              </View>
            </View>

            {/* Perforation with left/right notches */}
            <View style={styles.perfRow}>
              <View style={styles.notchLeft} />
              <View style={[styles.perfLine, isVip && styles.perfLineVip]} />
              <View style={styles.notchRight} />
            </View>

            <View style={styles.bottomRow}>
              <View style={styles.codeBlock}>
                <Text style={[styles.infoLabel, isVip && styles.infoLabelVip]}>
                  {ticket.seatNumbers} ({ticket.quantity} Tiket)
                </Text>
                <Text style={[styles.ticketCode, isVip && { color: Colors.gold }]}>
                  {ticket.ticketCode}
                </Text>
                <Text style={[styles.tapHint, isVip && { color: 'rgba(245,242,235,0.65)' }]}>
                  Ketuk kartu untuk balik • Detail & Struk
                </Text>
              </View>

              <Pressable
                onPress={(e) => {
                  e.stopPropagation();
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
                  setQrModalOpen(true);
                }}
                style={[styles.gateBtn, isVip && styles.gateBtnVip]}>
                <Ionicons name="qr-code" size={16} color={isVip ? Colors.navy : Colors.white} />
                <Text style={[styles.gateBtnText, isVip && { color: Colors.navy }]}>
                  Kode QR
                </Text>
              </Pressable>
            </View>
          </Animated.View>

          {/* BACK SIDE */}
          <Animated.View
            pointerEvents={isFlipped ? 'auto' : 'none'}
            style={[
              styles.card,
              styles.cardBack,
              isVip ? styles.cardVip : styles.cardStandard,
              {
                opacity: backOpacity,
                transform: [{ perspective: 1000 }, { rotateY: backRotate }],
              },
            ]}>
            <View style={styles.backHeader}>
              <Text style={[styles.backTitle, isVip && { color: Colors.gold }]}>
                INFORMASI PINTU MASUK
              </Text>
              <Text style={[styles.tapHint, isVip && { color: Colors.goldLight }]}>
                Ketuk untuk kembali
              </Text>
            </View>

            <View style={styles.backGrid}>
              <View style={styles.backRow}>
                <Text style={[styles.infoLabel, isVip && styles.infoLabelVip]}>PINTU & ZONA</Text>
                <Text style={[styles.infoVal, isVip && { color: Colors.white }]}>
                  {ticket.gate} — {ticket.zone}
                </Text>
              </View>
              <View style={styles.backRow}>
                <Text style={[styles.infoLabel, isVip && styles.infoLabelVip]}>OPEN GATE</Text>
                <Text style={[styles.infoVal, isVip && { color: Colors.white }]}>
                  {formatDateFull(ticket.date)} • Pukul {ticket.openGate}
                </Text>
              </View>
              <View style={styles.backRow}>
                <Text style={[styles.infoLabel, isVip && styles.infoLabelVip]}>
                  PEMBAYARAN {ticket.orderCode ? `• ${ticket.orderCode}` : ''}
                </Text>
                <Text style={[styles.infoVal, isVip && { color: Colors.white }]}>
                  {formatRupiah(ticket.totalPaid)} ({ticket.paymentLabel ?? ticket.paymentMethod})
                </Text>
              </View>
            </View>

            <View style={styles.backFooter}>
              {ticket.transactionId ? (
                <Pressable
                  onPress={(e) => {
                    e.stopPropagation();
                    Haptics.selectionAsync().catch(() => {});
                    router.push(`/transaction/${ticket.transactionId}`);
                  }}
                  style={[styles.backActionBtn, isVip && styles.backActionBtnVip]}>
                  <Ionicons
                    name="receipt-outline"
                    size={14}
                    color={isVip ? Colors.navy : Colors.white}
                  />
                  <Text
                    style={[
                      styles.backActionText,
                      isVip && { color: Colors.navy },
                    ]}>
                    Lihat Struk
                  </Text>
                </Pressable>
              ) : (
                <View />
              )}
              <Pressable
                onPress={(e) => {
                  e.stopPropagation();
                  handleShareTicket();
                }}
                style={[styles.backShareBtn, isVip && styles.backShareBtnVip]}>
                <Ionicons
                  name="share-outline"
                  size={14}
                  color={isVip ? Colors.goldLight : Colors.navy}
                />
                <Text style={[styles.backShareText, isVip && { color: Colors.goldLight }]}>
                  Bagikan
                </Text>
              </Pressable>
            </View>
          </Animated.View>
        </Pressable>
      </View>

      {/* E-TICKET BOOKING QR MODAL */}
      <Modal
        visible={qrModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setQrModalOpen(false)}>
        <View style={styles.gateBackdrop}>
          <View style={styles.gateSheet}>
            <View style={styles.gateHeader}>
              <View>
                <Text style={styles.gateKicker}>E-TIKET RESMI SONATA</Text>
                <Text style={styles.gateEvent} numberOfLines={1}>
                  {ticket.concertTitle}
                </Text>
              </View>
              <Pressable onPress={() => setQrModalOpen(false)} style={styles.gateClose}>
                <Ionicons name="close" size={20} color={Colors.navy} />
              </Pressable>
            </View>

            <View style={styles.qrFrame}>
              <QrMatrix value={`${ticket.ticketCode}-${ticket.concertId}`} size={206} />
            </View>

            <Text style={styles.gateCode}>{ticket.ticketCode}</Text>
            <Text style={styles.gateInfo}>
              {ticket.tierName} • {ticket.gate}
            </Text>
            <Text style={styles.gateSeat}>
              {ticket.seatNumbers} • {ticket.quantity} Tiket
            </Text>
            {ticket.buyerName ? (
              <Text style={styles.gateBuyer}>Pemegang: {ticket.buyerName}</Text>
            ) : null}
            {ticket.fullAddress ? (
              <Text style={[styles.gateBuyer, { textAlign: 'center', marginTop: 4 }]}>
                📍 {ticket.fullAddress}
              </Text>
            ) : null}

            <View style={styles.gateBrightnessNote}>
              <Ionicons name="mail-outline" size={16} color={Colors.navy} />
              <Text style={styles.gateNoteText}>
                Salinan E-Tiket juga dikirim otomatis ke email terdaftar
              </Text>
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    marginBottom: 16,
  },
  flipContainer: {
    minHeight: 256,
  },
  card: {
    borderRadius: Radius.lg,
    padding: 18,
    backfaceVisibility: 'hidden',
    borderWidth: 1,
  },
  cardBack: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'space-between',
  },
  cardVip: {
    backgroundColor: Colors.navy,
    borderColor: Colors.gold,
  },
  cardStandard: {
    backgroundColor: Colors.surface,
    borderColor: Colors.border,
  },
  topMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  brandText: {
    fontFamily: FontFamily.serifItalic,
    fontSize: 17,
  },
  textGold: {
    color: Colors.gold,
  },
  textNavy: {
    color: Colors.navy,
  },
  tierPill: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
  },
  tierPillVip: {
    backgroundColor: Colors.gold,
  },
  tierPillStd: {
    backgroundColor: Colors.navy,
  },
  tierPillText: {
    fontFamily: FontFamily.sansBold,
    fontSize: 10,
    letterSpacing: 0.8,
  },
  countdownBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.cream,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  countdownBadgeVip: {
    backgroundColor: 'rgba(200, 169, 126, 0.16)',
  },
  countdownText: {
    fontFamily: FontFamily.sansSemiBold,
    fontSize: 11,
    color: Colors.navy,
  },
  concertTitle: {
    fontFamily: FontFamily.serifBold,
    fontSize: 20,
    color: Colors.navy,
    lineHeight: 26,
    marginBottom: 12,
  },
  infoGrid: {
    flexDirection: 'row',
    gap: 14,
  },
  infoCol: {
    flex: 1,
  },
  infoLabel: {
    fontFamily: FontFamily.sansBold,
    fontSize: 9,
    letterSpacing: 1.1,
    color: Colors.textSubtle,
    marginBottom: 2,
  },
  infoLabelVip: {
    color: Colors.goldLight,
  },
  infoVal: {
    fontFamily: FontFamily.sansSemiBold,
    fontSize: 12,
    color: Colors.navy,
  },
  perfRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 14,
    marginHorizontal: -18,
  },
  notchLeft: {
    width: 14,
    height: 22,
    borderTopRightRadius: 11,
    borderBottomRightRadius: 11,
    backgroundColor: Colors.cream,
  },
  notchRight: {
    width: 14,
    height: 22,
    borderTopLeftRadius: 11,
    borderBottomLeftRadius: 11,
    backgroundColor: Colors.cream,
  },
  perfLine: {
    flex: 1,
    borderTopWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: Colors.border,
    marginHorizontal: 6,
  },
  perfLineVip: {
    borderColor: 'rgba(200, 169, 126, 0.45)',
  },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 10,
  },
  codeBlock: {
    flex: 1,
  },
  ticketCode: {
    fontFamily: FontFamily.sansBold,
    fontSize: 16,
    color: Colors.navy,
    letterSpacing: 0.8,
    marginTop: 2,
  },
  tapHint: {
    fontFamily: FontFamily.sans,
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 3,
  },
  gateBtn: {
    backgroundColor: Colors.navy,
    borderRadius: Radius.pill,
    paddingHorizontal: 14,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  gateBtnVip: {
    backgroundColor: Colors.gold,
  },
  gateBtnText: {
    fontFamily: FontFamily.sansBold,
    fontSize: 12,
    color: Colors.white,
  },
  backHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  backTitle: {
    fontFamily: FontFamily.sansBold,
    fontSize: 11,
    letterSpacing: 1.2,
    color: Colors.navy,
  },
  backGrid: {
    gap: 8,
    marginTop: 6,
  },
  backRow: {
    gap: 1,
  },
  backFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
  },
  backActionBtn: {
    backgroundColor: Colors.navy,
    borderRadius: Radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 7,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  backActionBtnVip: {
    backgroundColor: Colors.gold,
  },
  backActionText: {
    fontFamily: FontFamily.sansBold,
    fontSize: 11.5,
    color: Colors.white,
  },
  backShareBtn: {
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 12,
    paddingVertical: 7,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  backShareBtnVip: {
    borderColor: 'rgba(200, 169, 126, 0.45)',
  },
  backShareText: {
    fontFamily: FontFamily.sansSemiBold,
    fontSize: 11.5,
    color: Colors.navy,
  },
  gateBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(17, 25, 46, 0.82)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  gateSheet: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: '#FFFFFF',
    borderRadius: 28,
    padding: 22,
    alignItems: 'center',
  },
  gateHeader: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 18,
  },
  gateKicker: {
    fontFamily: FontFamily.sansBold,
    fontSize: 10,
    letterSpacing: 1.2,
    color: Colors.gold,
  },
  gateEvent: {
    fontFamily: FontFamily.serifBold,
    fontSize: 18,
    color: Colors.navy,
    marginTop: 2,
    maxWidth: 250,
  },
  gateClose: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: Colors.cream,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qrFrame: {
    padding: 16,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: Colors.navy,
    marginBottom: 14,
  },
  gateCode: {
    fontFamily: FontFamily.sansBold,
    fontSize: 20,
    letterSpacing: 1.5,
    color: Colors.navy,
  },
  gateInfo: {
    fontFamily: FontFamily.sansSemiBold,
    fontSize: 13,
    color: Colors.textMuted,
    marginTop: 4,
  },
  gateSeat: {
    fontFamily: FontFamily.sansMedium,
    fontSize: 12,
    color: Colors.gold,
    marginTop: 2,
  },
  gateBuyer: {
    fontFamily: FontFamily.sans,
    fontSize: 11.5,
    color: Colors.textSubtle,
    marginTop: 2,
  },
  gateBrightnessNote: {
    marginTop: 12,
    backgroundColor: Colors.cream,
    borderRadius: Radius.pill,
    paddingHorizontal: 14,
    paddingVertical: 9,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  gateNoteText: {
    fontFamily: FontFamily.sansMedium,
    fontSize: 11.5,
    color: Colors.navy,
  },
});
