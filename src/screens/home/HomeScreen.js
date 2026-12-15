// src/screens/home/HomeScreen.js
// Author: Kiran Khadka, Contact: +977-9869756622, Mail: therealkiranda@gmail.com
// © 2026 Kiran Khadka. All rights reserved.
import AppStatusBar from '../../components/ui/AppStatusBar';
import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Dimensions, Image,
} from 'react-native';
import { useVideoPlayer, VideoView } from 'expo-video';
import Animated, {
  useSharedValue, useAnimatedStyle, withTiming, withDelay,
} from 'react-native-reanimated';
import { useTheme } from '../../context/ThemeContext';
import { getHomeSections, isFeatureEnabled } from '../../services/appConfig';
import { useAuth } from '../../context/AuthContext';
import { useBooking, formatPrice } from '../../context/BookingContext';
import HomeSearch from '../../components/booking/HomeSearch';
import { LinearGradient } from 'expo-linear-gradient';
import AmenityCard from '../../components/ui/AmenityCard';
import AnimatedCard from '../../components/ui/AnimatedCard';
import { RoomCardSkeleton } from '../../components/ui/SkeletonLoader';
import api from '../../services/api';
import { fillMissingImages } from '../../utils/roomMedia';
import { imgUrl } from '../../services/config';
import { roomName, roomPrice, roomImages, roomAvailable, roomSoldOut, todayStr } from '../../utils/rooms';

const { width } = Dimensions.get('window');
const HERO_HEIGHT = 520;

// Amenity icons mapping by name keywords
function getAmenityIcon(name = '') {
  const n = name.toLowerCase();
  if (n.includes('wifi') || n.includes('internet')) return '📶';
  if (n.includes('pool') || n.includes('swim'))     return '🏊';
  if (n.includes('gym') || n.includes('fitness'))   return '🏋️';
  if (n.includes('spa') || n.includes('massage'))   return '💆';
  if (n.includes('restaurant') || n.includes('dining') || n.includes('food')) return '🍽️';
  if (n.includes('bar') || n.includes('lounge'))    return '🍸';
  if (n.includes('park') || n.includes('garden'))   return '🌿';
  if (n.includes('room service'))                   return '🛎️';
  if (n.includes('laundry') || n.includes('wash'))  return '👕';
  if (n.includes('airport') || n.includes('transfer')) return '✈️';
  if (n.includes('conference') || n.includes('meeting')) return '💼';
  if (n.includes('tv') || n.includes('cable'))      return '📺';
  if (n.includes('air') || n.includes('ac') || n.includes('cool')) return '❄️';
  if (n.includes('heater') || n.includes('heat'))   return '🔥';
  if (n.includes('safe') || n.includes('locker'))   return '🔐';
  if (n.includes('terrace') || n.includes('roof'))  return '🏙️';
  if (n.includes('view') || n.includes('mountain')) return '🏔️';
  if (n.includes('breakfast') || n.includes('brunch')) return '🥐';
  if (n.includes('24') || n.includes('reception'))  return '🔔';
  return '✨';
}

function StarRating({ rating }) {
  return (
    <View style={{ flexDirection: 'row', gap: 2 }}>
      {[1,2,3,4,5].map(i => (
        <Text key={i} style={{ fontSize: 12, color: i <= Math.round(rating) ? '#f59e0b' : '#d1d5db' }}>★</Text>
      ))}
    </View>
  );
}

// expo-av was removed in SDK 55; expo-video replaces it.
function HeroVideo({ uri }) {
  const player = useVideoPlayer(uri, p => { p.loop = true; p.muted = true; p.play(); });
  return (
    <VideoView
      player={player}
      style={StyleSheet.absoluteFill}
      contentFit="cover"
      nativeControls={false}
      allowsFullscreen={false}
      allowsPictureInPicture={false}
    />
  );
}

function SectionTitle({ title, sub, theme }) {
  return (
    <View style={styles.sectionHeader}>
      <Text style={[styles.sectionTitle, { color: theme.primary, fontFamily: theme.fontHeading }]}>{title}</Text>
      {sub && <Text style={[styles.sectionSub, { color: theme.textLight }]}>{sub}</Text>}
      <View style={[styles.sectionLine, { backgroundColor: theme.secondary }]} />
    </View>
  );
}

function RoomCard({ room, onPress, theme, currency, labels = {} }) {
  const price = roomPrice(room);
  const url   = imgUrl(roomImages(room)[0]);
  return (
    <AnimatedCard onPress={onPress} style={styles.roomCard}>
      <View style={styles.roomImageBox}>
        {url
          ? <Image source={{ uri: url }} style={styles.roomImage} />
          : <View style={[styles.roomImagePlaceholder, { backgroundColor: theme.primary + '22' }]}>
              <Text style={{ fontSize: 40 }}>🛏</Text>
            </View>
        }
        <View style={[styles.roomPriceBadge, { backgroundColor: 'rgba(255,255,255,0.96)' }]}>
          <Text style={[styles.roomPrice, { color: theme.primary }]}>{formatPrice(price, currency)}</Text>
          <Text style={[styles.roomPriceNight, { color: theme.textLight }]}>/night</Text>
        </View>
        {room.availability && roomAvailable(room) && (
          <View style={[styles.availBadge, { backgroundColor: '#065f46' }]}>
            <Text style={styles.availText}>AVAILABLE</Text>
          </View>
        )}
      </View>
      <View style={styles.roomInfo}>
        <Text style={[styles.roomName, { color: theme.primary }]} numberOfLines={1}>{roomName(room)}</Text>
        <View style={styles.roomMeta}>
          {(room.max_occupancy || room.max_adults) ? <Text style={[styles.roomMetaText, { color: theme.textLight }]}>👥 Sleeps {room.max_occupancy || room.max_adults}</Text> : null}
          {room.bed_type ? <Text style={[styles.roomMetaText, { color: theme.textLight }]}>🛏 {room.bed_type}</Text> : null}
        </View>
        <TouchableOpacity style={[styles.bookBtn, { backgroundColor: theme.primary }]} onPress={onPress}>
          <Text style={[styles.bookBtnText, { color: theme.secondary }]}>{labels.book_now || 'Book Now'}</Text>
        </TouchableOpacity>
      </View>
    </AnimatedCard>
  );
}

function ReviewCard({ review, theme }) {
  const name = review.guest_name || review.reviewer_name || 'Guest';
  return (
    <View style={[styles.reviewCard, { backgroundColor: theme.white, borderColor: theme.border }]}>
      <View style={styles.reviewHeader}>
        <View style={[styles.reviewAvatar, { backgroundColor: theme.primary }]}>
          <Text style={[styles.reviewInitial, { color: theme.secondary }]}>{name[0].toUpperCase()}</Text>
        </View>
        <View style={styles.reviewMeta}>
          <Text style={[styles.reviewName, { color: theme.primary }]}>{name}</Text>
          <StarRating rating={review.rating_overall ?? review.rating} />
        </View>
      </View>
      <Text style={[styles.reviewText, { color: theme.text }]} numberOfLines={3}>
        {review.review || review.comment}
      </Text>
    </View>
  );
}

// FIX: Redesigned amenity — horizontal pill style, icon from name keyword
// Website "hero_slides" carousel: simple auto-advancing background slides (images)
function HeroSlides({ slides }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (!slides || slides.length < 2) return undefined;
    const t = setInterval(() => setI(n => (n + 1) % slides.length), 5000);
    return () => clearInterval(t);
  }, [slides]);
  const cur = slides?.[i];
  if (!cur) return null;
  return <Image source={{ uri: imgUrl(cur.url) }} style={StyleSheet.absoluteFill} resizeMode="cover" />;
}

function AmenityItem({ amenity, theme }) {
  // The website stores a icon *name* (e.g. "UtensilsCrossed"), not an emoji — only use it when it really is an emoji.
  const icon = (amenity.icon && !/^[A-Za-z0-9_-]+$/.test(amenity.icon)) ? amenity.icon : getAmenityIcon(`${amenity.name} ${amenity.category || ''}`);
  return (
    <View style={[styles.amenityPill, { backgroundColor: theme.white, borderColor: theme.border }]}>
      <Text style={styles.amenityPillIcon}>{icon}</Text>
      <Text style={[styles.amenityPillName, { color: theme.text }]} numberOfLines={1}>{amenity.name}</Text>
    </View>
  );
}

export default function HomeScreen({ navigation }) {
  const { theme, hotel, appConfig } = useTheme();
  const homeSections = getHomeSections(appConfig);
  const labels = appConfig?.labels || {};
  const canBook = isFeatureEnabled(appConfig, 'guest_booking', true) && !appConfig?.maintenance?.enabled;
  const { user }         = useAuth();
  const { currency }     = useBooking();

  const [rooms, setRooms]         = useState([]);
  const [reviews, setReviews]     = useState([]);
  const [amenities, setAmenities] = useState([]);
  const [blog, setBlog]           = useState([]);
  const [loadingRooms, setLoadingRooms] = useState(true);

  const heroOpacity    = useSharedValue(0);
  const heroScale      = useSharedValue(1.05);
  const contentOpacity = useSharedValue(0);
  const contentY       = useSharedValue(40);

  const heroStyle    = useAnimatedStyle(() => ({ opacity: heroOpacity.value, transform: [{ scale: heroScale.value }] }));
  const contentStyle = useAnimatedStyle(() => ({ opacity: contentOpacity.value, transform: [{ translateY: contentY.value }] }));

  useEffect(() => {
    heroOpacity.value    = withTiming(1,  { duration: 800 });
    heroScale.value      = withTiming(1,  { duration: 1200 });
    contentOpacity.value = withDelay(400, withTiming(1, { duration: 600 }));
    contentY.value       = withDelay(400, withTiming(0, { duration: 600 }));

    Promise.all([
      api.get('/rooms').catch(() => ({ data: [] })),
      api.get('/public/reviews').catch(() => ({ data: [] })),
      api.get('/public/amenities').catch(() => ({ data: [] })),
      api.get('/public/blog').catch(() => ({ data: [] })),
    ]).then(([r, rv, am, bl]) => {
      const roomData = Array.isArray(r.data) ? r.data : (r.data?.data || r.data?.rooms || []);
      { const first = roomData.slice(0, 6); setRooms(first); fillMissingImages(first).then(full => { if (full !== first) setRooms(full); }); }

      const revData = Array.isArray(rv.data) ? rv.data : (rv.data?.data || []);
      setReviews(revData.filter(x => x.is_approved !== false).slice(0, 5));

      const amData = Array.isArray(am.data) ? am.data : (am.data?.data || []);
      setAmenities(amData);

      const blData = Array.isArray(bl.data) ? bl.data : (bl.data?.data || bl.data?.posts || []);
      setBlog(blData.slice(0, 3));

    }).finally(() => setLoadingRooms(false));
  }, []);

  // Stats come from the website's Admin → Hotel settings (stat1..stat4 value/label),
  // so the app always matches the website. (There is no /public/stats endpoint.)
  const buildStats = () => [1, 2, 3, 4]
    .map(n => ({ value: hotel[`stat${n}_value`], label: hotel[`stat${n}_label`] }))
    .filter(s => s.value && s.label);

  const displayStats = buildStats();

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <AppStatusBar barStyle="light-content" translucent backgroundColor="transparent" />

      <ScrollView showsVerticalScrollIndicator={false} scrollEventThrottle={16}>
        {/* HERO */}
        <View style={[styles.hero, { backgroundColor: theme.primary }]}>
          <Animated.View style={[StyleSheet.absoluteFill, heroStyle]}>
            {hotel.hero_type === 'slides'
              ? <HeroSlides slides={hotel.hero_slides} />
              : hotel.hero_video_path
                ? <HeroVideo uri={imgUrl(hotel.hero_video_path)} />
                : hotel.hero_image_path
                  ? <Image source={{ uri: imgUrl(hotel.hero_image_path) }} style={StyleSheet.absoluteFill} resizeMode="cover" />
                  : null}
            {/* Dark overlay (website's hero_overlay_opacity) + a bottom gradient so the text is always readable.
                They live inside the same layer as the photo so they always paint above it. */}
            {!!hotel.hero_type && (
              <>
                <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: `rgba(6,15,10,${Math.min(Math.max(hotel.hero_overlay ?? 0.5, 0), 0.95)})` }]} />
                <LinearGradient pointerEvents="none" colors={['rgba(0,0,0,0)', 'rgba(0,0,0,0.55)']} style={[StyleSheet.absoluteFill, { top: '35%' }]} />
              </>
            )}
          </Animated.View>

          <Animated.View style={[styles.heroContent, contentStyle]}>
            {user && <Text style={styles.heroGreeting}>Welcome back, {user.first_name} 👋</Text>}
            {!!hotel.logo_path && <Image source={{ uri: imgUrl(hotel.logo_path) }} style={styles.heroLogo} resizeMode="contain" />}
            {!!hotel.est_badge && <Text style={styles.heroEyebrow}>{hotel.est_badge}</Text>}
            {!hotel.est_badge && !!hotel.name && <Text style={styles.heroEyebrow}>Welcome to</Text>}
            <Text style={styles.heroHotelName}>{hotel.name || ''}</Text>
            <View style={[styles.heroLine, { backgroundColor: theme.secondary }]} />
            {!!hotel.tagline && <Text style={styles.heroTagline}>{hotel.tagline}</Text>}
            {canBook && <TouchableOpacity
              style={[styles.heroBtn, { backgroundColor: theme.secondary }]}
              onPress={() => navigation.navigate('Rooms')}
              activeOpacity={0.85}
            >
              <Text style={[styles.heroBtnText, { color: theme.primary }]}>{labels.explore_rooms || 'Explore Rooms'} →</Text>
            </TouchableOpacity>}
          </Animated.View>
        </View>

        {/* STATS — real data from the PMS */}
        {displayStats.length > 0 && (
          <View style={[styles.statsBar, { backgroundColor: theme.white }]}>
            {displayStats.map(s => (
              <View key={s.label} style={styles.statItem}>
                <Text style={[styles.statValue, { color: theme.primary }]}>{s.value}</Text>
                <Text style={[styles.statLabel, { color: theme.textLight }]}>{s.label}</Text>
              </View>
            ))}
          </View>
        )}

        <View style={styles.body}>
          {appConfig?.maintenance?.enabled && <View style={[styles.maintenanceBanner, { backgroundColor: '#fff4dc', borderColor: theme.secondary }]}><Text style={{ color: theme.primary, fontWeight: '800', marginBottom: 3 }}>Temporary maintenance</Text><Text style={{ color: '#65583f', fontSize: 12, lineHeight: 18 }}>{appConfig.maintenance.message || 'Some services may be temporarily unavailable.'}</Text></View>}
          {homeSections.map(section => {
            const title = section.title || '';
            if (section.id === 'search') return canBook ? <View key={section.id}><SectionTitle title={title || 'Find your stay'} theme={theme} /><HomeSearch /></View> : null;
            if (section.id === 'featured_rooms') return <View key={section.id}>
              <SectionTitle title={title || 'Featured Rooms'} sub="Handcrafted for your comfort" theme={theme} />
              {loadingRooms ? [1,2,3].map(i => <RoomCardSkeleton key={i} />) : rooms.length > 0 ? rooms.map(r => (
                <RoomCard key={r.id} room={r} theme={theme} currency={currency} labels={labels} onPress={() => navigation.navigate('RoomDetail', { room: r })} />
              )) : <Text style={[styles.empty, { color: theme.textLight }]}>No rooms available</Text>}
              <TouchableOpacity style={[styles.viewAllBtn, { borderColor: theme.primary }]} onPress={() => navigation.navigate('Rooms')}>
                <Text style={[styles.viewAllText, { color: theme.primary }]}>{labels.explore_rooms || 'View All Rooms'} →</Text>
              </TouchableOpacity>
            </View>;
            if (section.id === 'amenities') return amenities.length > 0 ? <View key={section.id}>
              <SectionTitle title={title || 'Amenities'} sub="Everything you need" theme={theme} />
              {amenities.slice(0, 3).map((a, i) => <AmenityCard key={a.id ?? i} amenity={a} onPress={() => navigation.navigate('AmenityDetail', { amenity: a })} />)}
              <TouchableOpacity style={[styles.moreBtn, { borderColor: theme.primary }]} onPress={() => navigation.navigate('Amenities')} activeOpacity={0.85}>
                <Text style={[styles.moreBtnText, { color: theme.primary }]}>Explore more amenities →</Text>
              </TouchableOpacity>
            </View> : null;
            if (section.id === 'reviews') return reviews.length > 0 ? <View key={section.id}>
              <SectionTitle title={title || 'Guest Reviews'} sub="What our guests say" theme={theme} />
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.reviewsRow}>
                {reviews.map((r, i) => <ReviewCard key={i} review={r} theme={theme} />)}
              </ScrollView>
            </View> : null;
            if (section.id === 'blog') return blog.length > 0 ? <View key={section.id}>
              <SectionTitle title={title || 'From Our Blog'} theme={theme} />
              {blog.slice(0, 1).map((post, i) => <AnimatedCard key={i} onPress={() => navigation.navigate('BlogPost', { post })} style={styles.blogCard}>
                {!!post.featured_image && <Image source={{ uri: imgUrl(post.featured_image) }} style={{ width: '100%', height: 150 }} />}
                <View style={styles.blogContent}>
                  <Text style={[styles.blogTitle, { color: theme.primary, fontFamily: theme.fontHeading }]} numberOfLines={2}>{post.title}</Text>
                  <Text style={[styles.blogExcerpt, { color: theme.textLight }]} numberOfLines={2}>{post.excerpt || post.summary}</Text>
                  <Text style={[styles.blogDate, { color: theme.secondary }]}>{post.published_at ? new Date(post.published_at).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }) : ''}</Text>
                </View>
              </AnimatedCard>)}
              <TouchableOpacity style={[styles.moreBtn, { borderColor: theme.primary }]} onPress={() => navigation.navigate('Blog')} activeOpacity={0.85}>
                <Text style={[styles.moreBtnText, { color: theme.primary }]}>View all posts →</Text>
              </TouchableOpacity>
            </View> : null;
            // Offers are reserved for a future dedicated PMS offers endpoint; don't fabricate content.
            return null;
          })}

          {/* CONTACT */}
          <View style={[styles.contactCard, { backgroundColor: theme.primary }]}>
            <Text style={[styles.contactTitle, { color: theme.secondary }]}>Get In Touch</Text>
            {hotel.address && <Text style={styles.contactText}>📍 {hotel.address}</Text>}
            {hotel.phone   && <Text style={styles.contactText}>📞 {hotel.phone}</Text>}
            {hotel.email   && <Text style={styles.contactText}>✉️ {hotel.email}</Text>}
            {hotel.check_in_time && (
              <Text style={styles.contactText}>
                🕐 Check-in: {hotel.check_in_time?.slice(0,5)} · Check-out: {hotel.check_out_time?.slice(0,5)}
              </Text>
            )}
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  hero: { height: HERO_HEIGHT, justifyContent: 'flex-end' },
  heroBg: { ...StyleSheet.absoluteFillObject },
  heroOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.28)' },
  heroLogo: { width: 84, height: 84, marginBottom: 14, alignSelf: 'flex-start' },
  heroContent: { padding: 28, paddingBottom: 48 },
  heroGreeting: { fontSize: 13, color: 'rgba(255,255,255,0.65)', marginBottom: 4 },
  heroEyebrow: { fontSize: 12, color: '#fff', textShadowColor: 'rgba(0,0,0,0.6)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 6, letterSpacing: 3, textTransform: 'uppercase', marginBottom: 8 },
  heroHotelName: { fontSize: 40, fontWeight: '800', color: '#fff', textShadowColor: 'rgba(0,0,0,0.6)', textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 8, letterSpacing: -1, marginBottom: 12, lineHeight: 48 },
  heroLine: { width: 50, height: 2, marginBottom: 12 },
  heroTagline: { fontSize: 15, color: '#fff', textShadowColor: 'rgba(0,0,0,0.6)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 6, lineHeight: 24, marginBottom: 24 },
  heroBtn: { alignSelf: 'flex-start', paddingHorizontal: 28, paddingVertical: 14, borderRadius: 999, shadowColor: '#c9a96e', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.5, shadowRadius: 12, elevation: 8 },
  heroBtnText: { fontSize: 14, fontWeight: '800', letterSpacing: 1 },
  statsBar: { flexDirection: 'row', paddingVertical: 20, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 4 },
  statItem: { flex: 1, alignItems: 'center' },
  statValue: { fontSize: 22, fontWeight: '800' },
  statLabel: { fontSize: 11, marginTop: 2, textTransform: 'uppercase', letterSpacing: 0.5 },
  body: { padding: 20 },
  maintenanceBanner: { borderWidth: 1, borderRadius: 14, padding: 14, marginBottom: 14 },
  sectionHeader: { marginBottom: 16, marginTop: 28 },
  sectionTitle: { fontSize: 24, fontWeight: '800', letterSpacing: -0.5 },
  sectionSub: { fontSize: 14, marginTop: 4, marginBottom: 10 },
  sectionLine: { width: 36, height: 2, marginTop: 6 },
  roomCard: { marginBottom: 16, overflow: 'hidden' },
  roomImageBox: { position: 'relative' },
  roomImage: { width: '100%', height: 200, resizeMode: 'cover' },
  roomImagePlaceholder: { width: '100%', height: 200, alignItems: 'center', justifyContent: 'center' },
  roomPriceBadge: { position: 'absolute', bottom: 12, right: 12, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 6, flexDirection: 'row', alignItems: 'baseline' },
  roomPrice: { fontSize: 18, fontWeight: '800' },
  roomPriceNight: { fontSize: 11, marginLeft: 2 },
  availBadge: { position: 'absolute', top: 12, left: 12, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  availText: { color: '#fff', fontSize: 9, fontWeight: '800', letterSpacing: 1 },
  roomInfo: { padding: 16 },
  roomName: { fontSize: 18, fontWeight: '700', marginBottom: 6 },
  roomMeta: { flexDirection: 'row', gap: 12, marginBottom: 12, flexWrap: 'wrap' },
  roomMetaText: { fontSize: 12 },
  bookBtn: { borderRadius: 10, paddingVertical: 12, alignItems: 'center' },
  bookBtnText: { fontSize: 13, fontWeight: '700', letterSpacing: 1 },
  viewAllBtn: { borderRadius: 12, paddingVertical: 14, alignItems: 'center', borderWidth: 1.5, marginBottom: 8 },
  viewAllText: { fontSize: 14, fontWeight: '700' },
  // FIX: wrap grid instead of tiny vertical squares
  amenitiesGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 8 },
  moreBtn: { borderWidth: 1.5, borderRadius: 14, paddingVertical: 14, alignItems: 'center', marginBottom: 24 },
  moreBtnText: { fontSize: 14, fontWeight: '800' },
  amenityPill: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 999, borderWidth: 1 },
  amenityPillIcon: { fontSize: 16 },
  amenityPillName: { fontSize: 13, fontWeight: '600' },
  reviewsRow: { gap: 12, paddingBottom: 8 },
  reviewCard: { width: 260, padding: 16, borderRadius: 16, borderWidth: 1 },
  reviewHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 10 },
  reviewAvatar: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  reviewInitial: { fontSize: 16, fontWeight: '700' },
  reviewMeta: { flex: 1 },
  reviewName: { fontSize: 14, fontWeight: '700', marginBottom: 4 },
  reviewText: { fontSize: 13, lineHeight: 20 },
  blogCard: { marginBottom: 12 },
  blogContent: { padding: 16 },
  blogTitle: { fontSize: 16, fontWeight: '700', marginBottom: 6 },
  blogExcerpt: { fontSize: 13, lineHeight: 20, marginBottom: 8 },
  blogDate: { fontSize: 11, fontWeight: '600' },
  contactCard: { borderRadius: 20, padding: 24, marginTop: 12, marginBottom: 32 },
  contactTitle: { fontSize: 22, fontWeight: '800', marginBottom: 16 },
  contactText: { color: 'rgba(255,255,255,0.8)', fontSize: 14, marginBottom: 8, lineHeight: 22 },
  empty: { textAlign: 'center', padding: 20 },
});
