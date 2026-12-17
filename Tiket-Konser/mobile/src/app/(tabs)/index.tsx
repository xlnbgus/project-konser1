import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import React, { useMemo, useRef, useState } from 'react';
import {
  FlatList,
  Modal,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppImage } from '@/components/AppImage';
import { PendingTransactionBanner } from '@/components/PendingTransactionBanner';
import { Colors, FontFamily, Radius } from '@/constants/theme';
import { useSonata } from '@/context/SonataContext';
import {
  ARTISTS,
  CITY_OPTIONS,
  CityType,
  Concert,
  GENRE_OPTIONS,
  GenreType,
  PROMOS,
  SONATA_LOGO_IMAGE,
  SONATA_LOGO_WEB_URI,
} from '@/data/concerts';
import { formatDateShort, formatRupiah } from '@/utils/format';

export default function JelajahScreen() {
  const insets = useSafeAreaInsets();
  const { width: windowWidth } = useWindowDimensions();
  const heroCardWidth = Math.max(260, Math.min((windowWidth || 378) - 48, 330));
  const heroSnapInterval = heroCardWidth + 14;
  const {
    user,
    concerts,
    getRemainingQuota,
    isPromoActive,
    isWishlisted,
    togglePromo,
    toggleWishlist,
  } = useSonata();

  const [selectedGenre, setSelectedGenre] = useState<GenreType>('Semua');
  const [selectedCity, setSelectedCity] = useState<CityType>('Semua Kota');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'date' | 'price_asc' | 'price_desc'>('date');
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);
  const [heroIndex, setHeroIndex] = useState(0);

  const heroListRef = useRef<FlatList<Concert>>(null);

  const isSearchingOrCityFiltered =
    searchQuery.trim().length > 0 || selectedCity !== 'Semua Kota';

  const activeFilterCount =
    (selectedGenre !== 'Semua' ? 1 : 0) +
    (selectedCity !== 'Semua Kota' ? 1 : 0) +
    (sortBy !== 'date' ? 1 : 0);

  const cityFilterOptions = useMemo(() => {
    const extra = concerts
      .map((c) => c.city.trim())
      .filter(
        (city) =>
          city.length > 0 &&
          !CITY_OPTIONS.some((base) => base.toLowerCase() === city.toLowerCase())
      );
    return [...CITY_OPTIONS, ...Array.from(new Set(extra))];
  }, [concerts]);

  const filteredConcerts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = concerts.filter((c) => {
      const matchGenre = selectedGenre === 'Semua' || c.genre === selectedGenre;
      const matchCity =
        selectedCity === 'Semua Kota' ||
        c.city.toLowerCase().includes(selectedCity.toLowerCase());
      const matchQuery =
        !q ||
        c.title.toLowerCase().includes(q) ||
        c.venue.toLowerCase().includes(q) ||
        (c.fullAddress || '').toLowerCase().includes(q) ||
        c.city.toLowerCase().includes(q) ||
        c.genre.toLowerCase().includes(q) ||
        c.artists.some((a) => a.toLowerCase().includes(q));
      return matchGenre && matchCity && matchQuery;
    });
    return [...list].sort((a, b) => {
      if (sortBy === 'price_asc') return a.basePrice - b.basePrice;
      if (sortBy === 'price_desc') return b.basePrice - a.basePrice;
      return a.date.localeCompare(b.date);
    });
  }, [concerts, searchQuery, selectedCity, selectedGenre, sortBy]);

  const openConcert = (id: string) => {
    Haptics.selectionAsync().catch(() => {});
    router.push(`/concert/${id}`);
  };

  const resetAllFilters = () => {
    Haptics.selectionAsync().catch(() => {});
    setSelectedGenre('Semua');
    setSelectedCity('Semua Kota');
    setSearchQuery('');
    setSortBy('date');
  };

  const handleHeroScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const offsetX = e.nativeEvent.contentOffset.x;
    const nextIdx = Math.round(offsetX / heroSnapInterval);
    const clamped = Math.max(0, Math.min(Math.max(0, concerts.length - 1), nextIdx));
    if (clamped !== heroIndex) setHeroIndex(clamped);
  };

  const renderHeroCard = ({ item }: { item: Concert }) => {
    const liked = isWishlisted(item.id);
    const quota = getRemainingQuota(item.id);
    return (
      <Pressable
        onPress={() => openConcert(item.id)}
        style={({ pressed }) => [
          styles.heroCard,
          { width: heroCardWidth },
          pressed && { transform: [{ scale: 0.985 }] },
        ]}>
        <AppImage
          source={item.image}
          webUri={item.webImage}
          fallbackLabel={item.shortTitle}
          style={styles.heroImage}
          resizeMode="cover"
        />
        <LinearGradient
          colors={['rgba(17,25,46,0.12)', 'rgba(17,25,46,0.48)', 'rgba(17,25,46,0.95)']}
          style={styles.heroGradient}
        />

        <View style={styles.heroTopRow}>
          <View style={styles.heroTopLeft}>
            <View style={styles.genrePillDark}>
              <Text style={styles.genrePillDarkText}>{item.genre.toUpperCase()}</Text>
            </View>
            <View style={styles.quotaPillDark}>
              <Text style={styles.quotaPillDarkText}>
                {quota > 0 ? `${quota} Kuota` : 'Habis'}
              </Text>
            </View>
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
            {formatDateShort(item.date)} • {item.venue}, {item.city}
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

  const renderConcertList = () => (
    <View style={styles.listWrap}>
      {filteredConcerts.length === 0 ? (
        <View style={styles.emptySearch}>
          <Ionicons name="musical-notes-outline" size={28} color={Colors.textSubtle} />
          <Text style={styles.emptySearchText}>
            Tidak ada konser yang cocok dengan pencarian atau filtermu.
          </Text>
          <Pressable onPress={resetAllFilters} style={styles.resetFilterChip}>
            <Text style={styles.resetFilterText}>Tampilkan Semua Konser</Text>
          </Pressable>
        </View>
      ) : (
        filteredConcerts.map((concert) => {
          const quota = getRemainingQuota(concert.id);
          const quotaPct = Math.max(
            0,
            Math.min(100, Math.round((quota / concert.initialQuota) * 100))
          );
          const isLowQuota = quota > 0 && quota <= 20;
          const liked = isWishlisted(concert.id);
          return (
            <Pressable
              key={concert.id}
              onPress={() => openConcert(concert.id)}
              style={({ pressed }) => [
                styles.concertRowCard,
                pressed && { opacity: 0.92 },
              ]}>
              <AppImage
                source={concert.image}
                webUri={concert.webImage}
                fallbackLabel={concert.shortTitle}
                style={styles.rowThumb}
                resizeMode="cover"
              />
              <View style={styles.rowBody}>
                <View style={styles.rowTopMeta}>
                  <View style={styles.rowBadgeGroup}>
                    <Text style={styles.rowGenre}>{concert.genre.toUpperCase()}</Text>
                    <Text style={styles.rowDot}>•</Text>
                    <Text style={styles.rowCity}>{concert.city}</Text>
                  </View>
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

                {/* Quota Bar */}
                <View style={styles.quotaTrack}>
                  <View
                    style={[
                      styles.quotaFill,
                      {
                        width: `${quotaPct}%`,
                        backgroundColor:
                          quota <= 0
                            ? Colors.danger
                            : isLowQuota
                              ? Colors.warning
                              : Colors.navy,
                      },
                    ]}
                  />
                </View>

                <View style={styles.rowBottom}>
                  <Text style={styles.rowPrice}>{formatRupiah(concert.basePrice)}</Text>
                  <Text
                    style={[
                      styles.rowQuota,
                      quota <= 0 && { color: Colors.danger },
                      isLowQuota && { color: Colors.warning },
                    ]}>
                    {quota <= 0 ? 'Tiket Habis' : `Sisa ${quota}/${concert.initialQuota}`}
                  </Text>
                </View>
              </View>
            </Pressable>
          );
        })
      )}
    </View>
  );

  return (
    <View style={styles.screen}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          paddingTop: insets.top + 10,
          paddingBottom: 118,
        }}>
        {/* Brand Header */}
        <View style={styles.header}>
          <View style={styles.brandLockup}>
            <View style={styles.logoFrame}>
              <AppImage
                source={SONATA_LOGO_IMAGE}
                webUri={SONATA_LOGO_WEB_URI}
                fallbackLabel="S"
                showPlaceholderOnFallback={false}
                style={styles.logoImg}
                resizeMode="cover"
              />
            </View>
            <View>
              <Text style={styles.brandWordmark}>sonata</Text>
              <Text style={styles.brandTagline}>
                Halo, {user.name.split(' ')[0]} • Kurasi Konser 2026
              </Text>
            </View>
          </View>

          <Pressable
            onPress={() => {
              Haptics.selectionAsync().catch(() => {});
              setFilterSheetOpen(true);
            }}
            style={styles.filterIconBtn}>
            <Ionicons name="options-outline" size={20} color={Colors.navy} />
            {activeFilterCount > 0 && (
              <View style={styles.filterBadgeDot}>
                <Text style={styles.filterBadgeText}>{activeFilterCount}</Text>
              </View>
            )}
          </Pressable>
        </View>

        {/* Pending Payment Shortcut Banner */}
        <PendingTransactionBanner />

        {/* Search Input */}
        <View style={styles.searchWrap}>
          <Ionicons name="search-outline" size={18} color={Colors.textSubtle} />
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Cari konser, artis, genre, atau kota..."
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

        {/* Quick Search / City Filter Results Right at Top */}
        {isSearchingOrCityFiltered ? (
          <>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Hasil Pencarian</Text>
              <Pressable onPress={resetAllFilters}>
                <Text style={styles.clearLink}>Reset ({filteredConcerts.length})</Text>
              </Pressable>
            </View>
            {renderConcertList()}
          </>
        ) : (
          <>
            {/* Hero Carousel */}
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Konser Unggulan</Text>
              <Text style={styles.sectionCaption}>
                {Math.min(heroIndex + 1, Math.max(1, concerts.length))} / {concerts.length} Acara
              </Text>
            </View>

            <FlatList
              ref={heroListRef}
              data={concerts}
              keyExtractor={(item) => item.id}
              renderItem={renderHeroCard}
              horizontal
              showsHorizontalScrollIndicator={false}
              snapToInterval={heroSnapInterval}
              decelerationRate="fast"
              onMomentumScrollEnd={handleHeroScroll}
              onScrollEndDrag={handleHeroScroll}
              contentContainerStyle={styles.heroList}
            />

            {/* Hero Pagination Dots */}
            <View style={styles.dotRow}>
              {concerts.map((c, idx) => (
                <View
                  key={c.id}
                  style={[styles.dot, idx === heroIndex && styles.dotActive]}
                />
              ))}
            </View>

            {/* Vibe & Genre Pills */}
            <View style={[styles.sectionHeader, { marginTop: 20 }]}>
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
                    <Text style={[styles.genreText, active && styles.genreTextActive]}>
                      {genre}
                    </Text>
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
                    <AppImage
                      source={artist.image}
                      webUri={artist.webImage}
                      fallbackLabel={artist.name}
                      style={styles.artistAvatar}
                      resizeMode="cover"
                    />
                  </View>
                  <Text style={styles.artistName} numberOfLines={1}>
                    {artist.name}
                  </Text>
                  <Text style={styles.artistGenre}>{artist.genre}</Text>
                </Pressable>
              ))}
            </ScrollView>

            {/* Promo Spesial */}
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
                      {promo.title} • {promo.code}
                    </Text>
                    <Text
                      style={[
                        styles.promoDesc,
                        active && { color: 'rgba(245,242,235,0.75)' },
                      ]}>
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

            {renderConcertList()}
          </>
        )}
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
            <View style={styles.sheetTitleRow}>
              <Text style={styles.filterSheetTitle}>Filter & Urutkan</Text>
              {activeFilterCount > 0 && (
                <Pressable onPress={resetAllFilters}>
                  <Text style={styles.clearLink}>Reset</Text>
                </Pressable>
              )}
            </View>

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

            <Text style={[styles.filterLabel, { marginTop: 18 }]}>KOTA PENYELENGGARAAN</Text>
            <View style={styles.filterChipWrap}>
              {cityFilterOptions.map((city) => {
                const active = selectedCity === city;
                return (
                  <Pressable
                    key={city}
                    onPress={() => {
                      Haptics.selectionAsync().catch(() => {});
                      setSelectedCity(city);
                    }}
                    style={[styles.genrePill, active && styles.genrePillActive]}>
                    <Text style={[styles.genreText, active && styles.genreTextActive]}>
                      {city}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={[styles.filterLabel, { marginTop: 18 }]}>URUTKAN BERDASARKAN</Text>
            <View style={styles.sortRow}>
              {[
                { key: 'date' as const, label: 'Terdekat' },
                { key: 'price_asc' as const, label: 'Termurah' },
                { key: 'price_desc' as const, label: 'Termahal' },
              ].map((opt) => (
                <Pressable
                  key={opt.key}
                  onPress={() => setSortBy(opt.key)}
                  style={[styles.sortOption, sortBy === opt.key && styles.sortOptionActive]}>
                  <Text style={[styles.sortText, sortBy === opt.key && styles.sortTextActive]}>
                    {opt.label}
                  </Text>
                </Pressable>
              ))}
            </View>

            <Pressable onPress={() => setFilterSheetOpen(false)} style={styles.applyBtn}>
              <Text style={styles.applyBtnText}>
                Terapkan ({filteredConcerts.length} Konser)
              </Text>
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
    position: 'relative',
  },
  filterBadgeDot: {
    position: 'absolute',
    top: -3,
    right: -3,
    width: 17,
    height: 17,
    borderRadius: 9,
    backgroundColor: Colors.gold,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: Colors.cream,
  },
  filterBadgeText: {
    fontFamily: FontFamily.sansBold,
    fontSize: 9,
    color: Colors.navy,
  },
  searchWrap: {
    marginHorizontal: 20,
    marginBottom: 18,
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
  clearLink: {
    fontFamily: FontFamily.sansBold,
    fontSize: 12,
    color: Colors.gold,
  },
  heroList: {
    paddingHorizontal: 20,
    gap: 14,
  },
  heroCard: {
    width: 330,
    height: 230,
    borderRadius: Radius.lg,
    overflow: 'hidden',
    backgroundColor: Colors.navy,
    justifyContent: 'space-between',
    padding: 16,
  },
  heroImage: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    width: '100%',
    height: '100%',
  },
  heroGradient: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    width: '100%',
    height: '100%',
  },
  heroTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  heroTopLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  genrePillDark: {
    backgroundColor: 'rgba(26, 37, 66, 0.82)',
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
  quotaPillDark: {
    backgroundColor: 'rgba(17, 25, 46, 0.65)',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: Radius.pill,
  },
  quotaPillDarkText: {
    fontFamily: FontFamily.sansSemiBold,
    fontSize: 10,
    color: Colors.cream,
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
  dotRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
    marginTop: 12,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.border,
  },
  dotActive: {
    width: 18,
    backgroundColor: Colors.navy,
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
    alignItems: 'center',
    justifyContent: 'center',
  },
  artistAvatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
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
    width: 94,
    height: 112,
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
  rowBadgeGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  rowGenre: {
    fontFamily: FontFamily.sansBold,
    fontSize: 10,
    letterSpacing: 1,
    color: Colors.gold,
  },
  rowDot: {
    fontSize: 10,
    color: Colors.textSubtle,
  },
  rowCity: {
    fontFamily: FontFamily.sansMedium,
    fontSize: 11,
    color: Colors.textMuted,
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
  quotaTrack: {
    height: 5,
    borderRadius: 3,
    backgroundColor: Colors.creamDark,
    overflow: 'hidden',
    marginTop: 4,
  },
  quotaFill: {
    height: '100%',
    borderRadius: 3,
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
    fontFamily: FontFamily.sansSemiBold,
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
    gap: 10,
  },
  emptySearchText: {
    fontFamily: FontFamily.sansMedium,
    fontSize: 13,
    color: Colors.textMuted,
    textAlign: 'center',
  },
  resetFilterChip: {
    backgroundColor: Colors.navy,
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: Radius.pill,
  },
  resetFilterText: {
    fontFamily: FontFamily.sansBold,
    fontSize: 12,
    color: Colors.gold,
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
  sheetTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  filterSheetTitle: {
    fontFamily: FontFamily.serifBold,
    fontSize: 22,
    color: Colors.navy,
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
    gap: 8,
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
    fontSize: 12,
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
