import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import {
  Dimensions,
  FlatList,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Colors, FontFamily, Radius } from '@/constants/theme';
import { useSonata } from '@/context/SonataContext';
import {
  ARTISTS,
  CONCERTS,
  Concert,
  GENRE_OPTIONS,
  GenreType,
  PROMOS,
} from '@/data/concerts';
import { formatDateShort, formatRupiah } from '@/utils/format';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const HERO_CARD_WIDTH = Math.min(SCREEN_WIDTH - 48, 330);
const HERO_SNAP_INTERVAL = HERO_CARD_WIDTH + 14;

export default function JelajahScreen() {
  const insets = useSafeAreaInsets();
  const { getRemainingQuota, isPromoActive, isWishlisted, togglePromo, toggleWishlist } =
    useSonata();

  const [selectedGenre, setSelectedGenre] = useState<GenreType>('Semua');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'date' | 'price_asc'>('date');
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);

  const filteredConcerts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = CONCERTS.filter((c) => {
      const matchGenre = selectedGenre === 'Semua' || c.genre === selectedGenre;
      const matchQuery =
        !q ||
        c.title.toLowerCase().includes(q) ||
        c.venue.toLowerCase().includes(q) ||
        c.city.toLowerCase().includes(q) ||
        c.artists.some((a) => a.toLowerCase().includes(q));
      return matchGenre && matchQuery;
    });
    return [...list].sort((a, b) =>
      sortBy === 'date' ? a.date.localeCompare(b.date) : a.basePrice - b.basePrice
    );
  }, [searchQuery, selectedGenre, sortBy]);

  const openConcert = (id: string) => {
    Haptics.selectionAsync().catch(() => {});
    router.push(`/concert/${id}`);
  };

  const renderHeroCard = ({ item }: { item: Concert }) => {
    const liked = isWishlisted(item.id);
    return (
      <Pressable
        onPress={() => openConcert(item.id)}
        style={({ pressed }) => [styles.heroCard, pressed && { transform: [{ scale: 0.985 }] }]}>
        <Image source={item.image} style={styles.heroImage} resizeMode="cover" />
        <LinearGradient
          colors={['rgba(17,25,46,0.08)', 'rgba(17,25,46,0.45)', 'rgba(17,25,46,0.94)']}
          style={styles.heroGradient}
        />

        <View style={styles.heroTopRow}>
          <View style={styles.genrePillDark}>
            <Text style={styles.genrePillDarkText}>{item.genre.toUpperCase()}</Text>
          </View>
          <Pressable
            onPress={(e) => {
              e.stopPropagation();
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
              toggleWishlist(item.id);
            }}
            style={styles.heartBtn}>
            <Ionicons
              name={liked ? 'heart' : 'heart-outline'}
              size={18}
              color={liked ? Colors.gold : Colors.white}
            />
          </Pressable>
        </View>

        <View style={styles.heroBottom}>
          <Text style={styles.heroMeta}>
            {formatDateShort(item.date)} • {item.city}
          </Text>
          <Text style={styles.heroTitle} numberOfLines={2}>
            {item.title}
          </Text>
          <View style={styles.heroFooter}>
            <Text style={styles.heroPrice}>Mulai {formatRupiah(item.basePrice)}</Text>
            <View style={styles.heroCta}>
              <Text style={styles.heroCtaText}>Pilih Tiket</Text>
              <Ionicons name="arrow-forward" size={13} color={Colors.navy} />
            </View>
          </View>
        </View>
      </Pressable>
    );
  };

  return (
    <View style={styles.screen}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingTop: insets.top + 10,
          paddingBottom: 118,
        }}>
        {/* Brand Header */}
        <View style={styles.header}>
          <View style={styles.brandLockup}>
            <View style={styles.logoFrame}>
              <Image
                source={require('../../../assets/images/sonata-logo.png')}
                style={styles.logoImg}
                resizeMode="cover"
              />
            </View>
            <View>
              <Text style={styles.brandWordmark}>sonata</Text>
              <Text style={styles.brandTagline}>Kurasi Konser Musik Pilihan</Text>
            </View>
          </View>

          <Pressable
            onPress={() => {
              Haptics.selectionAsync().catch(() => {});
              setFilterSheetOpen(true);
            }}
            style={styles.filterIconBtn}>
            <Ionicons name="options-outline" size={20} color={Colors.navy} />
          </Pressable>
        </View>

        {/* Search Input */}
        <View style={styles.searchWrap}>
          <Ionicons name="search-outline" size={18} color={Colors.textSubtle} />
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Cari konser, artis, atau kota..."
            placeholderTextColor={Colors.textSubtle}
            style={styles.searchInput}
            returnKeyType="search"
          />
          {searchQuery.length > 0 && (
            <Pressable onPress={() => setSearchQuery('')} hitSlop={8}>
              <Ionicons name="close-circle" size={18} color={Colors.textSubtle} />
            </Pressable>
          )}
        </View>

        {/* Hero Carousel */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Konser Unggulan</Text>
          <Text style={styles.sectionCaption}>2026 Season</Text>
        </View>

        <FlatList
          data={CONCERTS}
          keyExtractor={(item) => item.id}
          renderItem={renderHeroCard}
          horizontal
          showsHorizontalScrollIndicator={false}
          snapToInterval={HERO_SNAP_INTERVAL}
          decelerationRate="fast"
          contentContainerStyle={styles.heroList}
        />

        {/* Vibe & Genre Pills */}
        <View style={[styles.sectionHeader, { marginTop: 22 }]}>
          <Text style={styles.sectionTitle}>Vibe & Genre</Text>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.genreRow}>
          {GENRE_OPTIONS.map((genre) => {
            const active = selectedGenre === genre;
            return (
              <Pressable
                key={genre}
                onPress={() => {
                  Haptics.selectionAsync().catch(() => {});
                  setSelectedGenre(genre);
                }}
                style={[styles.genrePill, active && styles.genrePillActive]}>
                <Text style={[styles.genreText, active && styles.genreTextActive]}>{genre}</Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Artis Favorit */}
        <View style={[styles.sectionHeader, { marginTop: 24 }]}>
          <Text style={styles.sectionTitle}>Artis Favorit</Text>
          <Text style={styles.sectionCaption}>Ketuk untuk lihat konser</Text>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.artistRow}>
          {ARTISTS.map((artist) => (
            <Pressable
              key={artist.id}
              onPress={() => openConcert(artist.concertId)}
              style={styles.artistItem}>
              <View style={styles.artistAvatarRing}>
                <Image source={artist.image} style={styles.artistAvatar} resizeMode="cover" />
              </View>
              <Text style={styles.artistName} numberOfLines={1}>
                {artist.name}
              </Text>
              <Text style={styles.artistGenre}>{artist.genre}</Text>
            </Pressable>
          ))}
        </ScrollView>

        {/* Promo Spesial (NO voucher codes!) */}
        <View style={[styles.sectionHeader, { marginTop: 24 }]}>
          <Text style={styles.sectionTitle}>Promo Spesial</Text>
          <Text style={styles.sectionCaption}>Otomatis di checkout</Text>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.promoRow}>
          {PROMOS.map((promo) => {
            const active = isPromoActive(promo.id);
            return (
              <View key={promo.id} style={[styles.promoCard, active && styles.promoCardActive]}>
                <View style={styles.promoTop}>
                  <View style={[styles.promoBadge, active && styles.promoBadgeActive]}>
                    <Text
                      style={[
                        styles.promoBadgeText,
                        active && { color: Colors.navy },
                      ]}>
                      {promo.badge}
                    </Text>
                  </View>
                  <Ionicons
                    name={active ? 'checkmark-circle' : 'sparkles-outline'}
                    size={18}
                    color={active ? Colors.gold : Colors.navy}
                  />
                </View>

                <Text style={[styles.promoBenefit, active && { color: Colors.white }]}>
                  {promo.benefit}
                </Text>
                <Text style={[styles.promoTitle, active && { color: Colors.goldLight }]}>
                  {promo.title}
                </Text>
                <Text style={[styles.promoDesc, active && { color: 'rgba(245,242,235,0.75)' }]}>
                  {promo.description}
                </Text>

                <Pressable
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
                    togglePromo(promo.id);
                  }}
                  style={[styles.promoBtn, active && styles.promoBtnActive]}>
                  <Text style={[styles.promoBtnText, active && { color: Colors.navy }]}>
                    {active ? 'Promo Aktif ✓' : 'Aktifkan Promo'}
                  </Text>
                </Pressable>
              </View>
            );
          })}
        </ScrollView>

        {/* Filtered Concert List */}
        <View style={[styles.sectionHeader, { marginTop: 26 }]}>
          <Text style={styles.sectionTitle}>
            {selectedGenre === 'Semua' ? 'Semua Konser' : `Konser ${selectedGenre}`}
          </Text>
          <Text style={styles.sectionCaption}>{filteredConcerts.length} acara</Text>
        </View>

        <View style={styles.listWrap}>
          {filteredConcerts.length === 0 ? (
            <View style={styles.emptySearch}>
              <Ionicons name="musical-notes-outline" size={28} color={Colors.textSubtle} />
              <Text style={styles.emptySearchText}>
                Tidak ada konser yang cocok dengan pencarianmu.
              </Text>
            </View>
          ) : (
            filteredConcerts.map((concert) => {
              const quota = getRemainingQuota(concert.id);
              const liked = isWishlisted(concert.id);
              return (
                <Pressable
                  key={concert.id}
                  onPress={() => openConcert(concert.id)}
                  style={({ pressed }) => [
                    styles.concertRowCard,
                    pressed && { opacity: 0.92 },
                  ]}>
                  <Image source={concert.image} style={styles.rowThumb} resizeMode="cover" />
                  <View style={styles.rowBody}>
                    <View style={styles.rowTopMeta}>
                      <Text style={styles.rowGenre}>{concert.genre.toUpperCase()}</Text>
                      <Pressable
                        onPress={(e) => {
                          e.stopPropagation();
                          Haptics.selectionAsync().catch(() => {});
                          toggleWishlist(concert.id);
                        }}
                        hitSlop={8}>
                        <Ionicons
                          name={liked ? 'heart' : 'heart-outline'}
                          size={17}
                          color={liked ? Colors.danger : Colors.textSubtle}
                        />
                      </Pressable>
                    </View>
                    <Text style={styles.rowTitle} numberOfLines={2}>
                      {concert.title}
                    </Text>
                    <Text style={styles.rowMeta} numberOfLines={1}>
                      {formatDateShort(concert.date)} • {concert.venue}
                    </Text>
                    <View style={styles.rowBottom}>
                      <Text style={styles.rowPrice}>{formatRupiah(concert.basePrice)}</Text>
                      <Text style={styles.rowQuota}>
                        Kuota {quota}/{concert.initialQuota}
                      </Text>
                    </View>
                  </View>
                </Pressable>
              );
            })
          )}
        </View>
      </ScrollView>

      {/* Bottom Sheet Filter */}
      <Modal
        visible={filterSheetOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setFilterSheetOpen(false)}>
        <View style={styles.sheetBackdrop}>
          <Pressable style={{ flex: 1 }} onPress={() => setFilterSheetOpen(false)} />
          <View style={styles.filterSheet}>
            <View style={styles.sheetHandle} />
            <Text style={styles.filterSheetTitle}>Filter & Urutkan</Text>

            <Text style={styles.filterLabel}>GENRE MUSIK</Text>
            <View style={styles.filterChipWrap}>
              {GENRE_OPTIONS.map((g) => {
                const active = selectedGenre === g;
                return (
                  <Pressable
                    key={g}
                    onPress={() => {
                      Haptics.selectionAsync().catch(() => {});
                      setSelectedGenre(g);
                    }}
                    style={[styles.genrePill, active && styles.genrePillActive]}>
                    <Text style={[styles.genreText, active && styles.genreTextActive]}>{g}</Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={[styles.filterLabel, { marginTop: 18 }]}>URUTKAN BERDASARKAN</Text>
            <View style={styles.sortRow}>
              <Pressable
                onPress={() => setSortBy('date')}
                style={[styles.sortOption, sortBy === 'date' && styles.sortOptionActive]}>
                <Text style={[styles.sortText, sortBy === 'date' && styles.sortTextActive]}>
                  Tanggal Terdekat
                </Text>
              </Pressable>
              <Pressable
                onPress={() => setSortBy('price_asc')}
                style={[styles.sortOption, sortBy === 'price_asc' && styles.sortOptionActive]}>
                <Text style={[styles.sortText, sortBy === 'price_asc' && styles.sortTextActive]}>
                  Harga Terendah
                </Text>
              </Pressable>
            </View>

            <Pressable onPress={() => setFilterSheetOpen(false)} style={styles.applyBtn}>
              <Text style={styles.applyBtnText}>Terapkan</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.cream,
  },
  header: {
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  brandLockup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },
  logoFrame: {
    width: 42,
    height: 42,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: Colors.navy,
    borderWidth: 1,
    borderColor: Colors.gold,
  },
  logoImg: {
    width: 42,
    height: 42,
    transform: [{ scale: 1.85 }, { translateY: 2 }],
  },
  brandWordmark: {
    fontFamily: FontFamily.serifBold,
    fontSize: 24,
    color: Colors.navy,
    lineHeight: 26,
    letterSpacing: 1.2,
  },
  brandTagline: {
    fontFamily: FontFamily.sans,
    fontSize: 11,
    color: Colors.textMuted,
  },
  filterIconBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchWrap: {
    marginHorizontal: 20,
    marginBottom: 20,
    backgroundColor: Colors.surface,
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 16,
    height: 46,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  searchInput: {
    flex: 1,
    fontFamily: FontFamily.sans,
    fontSize: 14,
    color: Colors.navy,
  },
  sectionHeader: {
    paddingHorizontal: 20,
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
  heroList: {
    paddingHorizontal: 20,
    gap: 14,
  },
  heroCard: {
    width: HERO_CARD_WIDTH,
    height: 230,
    borderRadius: Radius.lg,
    overflow: 'hidden',
    backgroundColor: Colors.navy,
    justifyContent: 'space-between',
    padding: 16,
  },
  heroImage: {
    ...StyleSheet.absoluteFill,
  },
  heroGradient: {
    ...StyleSheet.absoluteFill,
  },
  heroTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  genrePillDark: {
    backgroundColor: 'rgba(26, 37, 66, 0.78)',
    borderWidth: 1,
    borderColor: 'rgba(200, 169, 126, 0.5)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radius.pill,
  },
  genrePillDarkText: {
    fontFamily: FontFamily.sansBold,
    fontSize: 10,
    letterSpacing: 1,
    color: Colors.goldLight,
  },
  heartBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(17, 25, 46, 0.55)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroBottom: {
    gap: 4,
  },
  heroMeta: {
    fontFamily: FontFamily.sansMedium,
    fontSize: 12,
    color: Colors.goldLight,
  },
  heroTitle: {
    fontFamily: FontFamily.serifBold,
    fontSize: 21,
    color: Colors.white,
    lineHeight: 26,
  },
  heroFooter: {
    marginTop: 6,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  heroPrice: {
    fontFamily: FontFamily.sansSemiBold,
    fontSize: 13,
    color: Colors.cream,
  },
  heroCta: {
    backgroundColor: Colors.gold,
    borderRadius: Radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  heroCtaText: {
    fontFamily: FontFamily.sansBold,
    fontSize: 11,
    color: Colors.navy,
  },
  genreRow: {
    paddingHorizontal: 20,
    gap: 8,
  },
  genrePill: {
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: Radius.pill,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  genrePillActive: {
    backgroundColor: Colors.navy,
    borderColor: Colors.navy,
  },
  genreText: {
    fontFamily: FontFamily.sansSemiBold,
    fontSize: 13,
    color: Colors.navy,
  },
  genreTextActive: {
    color: Colors.gold,
  },
  artistRow: {
    paddingHorizontal: 20,
    gap: 16,
  },
  artistItem: {
    width: 76,
    alignItems: 'center',
  },
  artistAvatarRing: {
    width: 68,
    height: 68,
    borderRadius: 34,
    padding: 2.5,
    borderWidth: 1.5,
    borderColor: Colors.gold,
    marginBottom: 6,
  },
  artistAvatar: {
    width: '100%',
    height: '100%',
    borderRadius: 32,
  },
  artistName: {
    fontFamily: FontFamily.sansSemiBold,
    fontSize: 12,
    color: Colors.navy,
  },
  artistGenre: {
    fontFamily: FontFamily.sans,
    fontSize: 10,
    color: Colors.textSubtle,
  },
  promoRow: {
    paddingHorizontal: 20,
    gap: 12,
  },
  promoCard: {
    width: 248,
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 16,
    justifyContent: 'space-between',
    gap: 6,
  },
  promoCardActive: {
    backgroundColor: Colors.navy,
    borderColor: Colors.gold,
  },
  promoTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 2,
  },
  promoBadge: {
    backgroundColor: Colors.cream,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  promoBadgeActive: {
    backgroundColor: Colors.gold,
  },
  promoBadgeText: {
    fontFamily: FontFamily.sansBold,
    fontSize: 9,
    letterSpacing: 1,
    color: Colors.navy,
  },
  promoBenefit: {
    fontFamily: FontFamily.serifBold,
    fontSize: 20,
    color: Colors.navy,
  },
  promoTitle: {
    fontFamily: FontFamily.sansSemiBold,
    fontSize: 13,
    color: Colors.gold,
  },
  promoDesc: {
    fontFamily: FontFamily.sans,
    fontSize: 12,
    lineHeight: 17,
    color: Colors.textMuted,
    marginBottom: 6,
  },
  promoBtn: {
    backgroundColor: Colors.navy,
    borderRadius: Radius.pill,
    paddingVertical: 10,
    alignItems: 'center',
  },
  promoBtnActive: {
    backgroundColor: Colors.gold,
  },
  promoBtnText: {
    fontFamily: FontFamily.sansBold,
    fontSize: 12,
    color: Colors.white,
  },
  listWrap: {
    paddingHorizontal: 20,
    gap: 12,
  },
  concertRowCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 10,
    flexDirection: 'row',
    gap: 12,
  },
  rowThumb: {
    width: 92,
    height: 104,
    borderRadius: Radius.sm,
  },
  rowBody: {
    flex: 1,
    justifyContent: 'space-between',
    paddingVertical: 2,
  },
  rowTopMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  rowGenre: {
    fontFamily: FontFamily.sansBold,
    fontSize: 10,
    letterSpacing: 1,
    color: Colors.gold,
  },
  rowTitle: {
    fontFamily: FontFamily.serifBold,
    fontSize: 16,
    color: Colors.navy,
    lineHeight: 21,
  },
  rowMeta: {
    fontFamily: FontFamily.sans,
    fontSize: 12,
    color: Colors.textMuted,
  },
  rowBottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
  },
  rowPrice: {
    fontFamily: FontFamily.sansBold,
    fontSize: 14,
    color: Colors.navy,
  },
  rowQuota: {
    fontFamily: FontFamily.sansMedium,
    fontSize: 11,
    color: Colors.success,
  },
  emptySearch: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 28,
    alignItems: 'center',
    gap: 8,
  },
  emptySearchText: {
    fontFamily: FontFamily.sansMedium,
    fontSize: 13,
    color: Colors.textMuted,
    textAlign: 'center',
  },
  sheetBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(17,25,46,0.52)',
    justifyContent: 'flex-end',
  },
  filterSheet: {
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
  filterSheetTitle: {
    fontFamily: FontFamily.serifBold,
    fontSize: 22,
    color: Colors.navy,
    marginBottom: 16,
  },
  filterLabel: {
    fontFamily: FontFamily.sansBold,
    fontSize: 10,
    letterSpacing: 1.2,
    color: Colors.textSubtle,
    marginBottom: 10,
  },
  filterChipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  sortRow: {
    flexDirection: 'row',
    gap: 10,
  },
  sortOption: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingVertical: 12,
    alignItems: 'center',
  },
  sortOptionActive: {
    backgroundColor: Colors.navy,
    borderColor: Colors.navy,
  },
  sortText: {
    fontFamily: FontFamily.sansSemiBold,
    fontSize: 13,
    color: Colors.navy,
  },
  sortTextActive: {
    color: Colors.gold,
  },
  applyBtn: {
    marginTop: 22,
    backgroundColor: Colors.gold,
    borderRadius: Radius.pill,
    paddingVertical: 14,
    alignItems: 'center',
  },
  applyBtnText: {
    fontFamily: FontFamily.sansBold,
    fontSize: 15,
    color: Colors.navy,
  },
});
