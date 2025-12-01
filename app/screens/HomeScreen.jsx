import supabase from '@/lib/supabaseClient';
import { useRouter, useFocusEffect } from 'expo-router';
import React, { useState, useCallback } from 'react';
import { ActivityIndicator, Image, Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Animated, { useSharedValue, useAnimatedStyle, withTiming } from 'react-native-reanimated';

export default function HomeScreen() {
  const router = useRouter();
  const [displayName, setDisplayName] = useState('User');
  const [loading, setLoading] = useState(true);
  const [servicesCount, setServicesCount] = useState(null);
  const [nextAppt, setNextAppt] = useState(null);
  const [error, setError] = useState('');

  const opacity = useSharedValue(0);
  const animatedStyles = useAnimatedStyle(() => ({ opacity: opacity.value }));

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const user = session?.user;

      if (user) {
        const { data: profileData } = await supabase.from('profiles').select('first_name').eq('id', user.id).single();

        let finalProfile = profileData;
        if (!profileData) {
          const { data: newProfile } = await supabase.from('profiles').upsert({ id: user.id, first_name: user.user_metadata?.full_name?.split(' ')?.[0] || 'User', email: user.email }, { onConflict: 'id' }).select().single();
          finalProfile = newProfile;
        }

        const name = finalProfile?.first_name || 'User';
        setDisplayName(name);

        const { count } = await supabase.from('services').select('id', { count: 'exact', head: true });
        setServicesCount(count || 0);

        const { data: apptData } = await supabase.from('appointments').select('*, service:services(name)').eq('user_id', user.id).eq('status', 'confirmed').order('date', { ascending: true }).order('time_slot', { ascending: true }).limit(1);
        setNextAppt(apptData?.[0] || null);
      }
    } catch (e) {
      setError(e.message || 'Failed to load');
    } finally {
      setLoading(false);
      opacity.value = withTiming(1, { duration: 500 });
    }
  }, []);

  useFocusEffect(loadData);

  const shopHours = 'Mon - Sat: 9:00 AM - 6:00 PM';
  const shopAddress = '123 Barber Lane, Accra, Ghana';
  const phoneNumber = '+233550325368';

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <Animated.View style={animatedStyles}>
          <View style={styles.heroCard}>
            <Image source={require('@/assets/images/partial-react-logo.png')} style={styles.heroBg} />
            <View style={styles.heroOverlay} />
            <Text style={styles.greeting}>Hey {displayName}</Text>
            <Text style={styles.tagline}>Ready for a fresh cut?</Text>
            <Pressable style={styles.cta} onPress={() => router.push('/(tabs)/services')}>
              <Text style={styles.ctaText}>Book Appointment</Text>
            </Pressable>
          </View>

          <View style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>Next Appointment</Text>
            {nextAppt ? (
              <View>
                <Text style={styles.apptText}>{`${new Date(nextAppt.date).toDateString()} at ${nextAppt.time_slot}`}</Text>
                <Text style={styles.apptService}>{nextAppt.service?.name}</Text>
              </View>
            ) : (
              <Text style={styles.emptyText}>No upcoming appointments.</Text>
            )}
          </View>

          <View style={styles.infoGrid}>
            <View style={styles.infoItem}>
              <Text style={styles.infoLabel}>Hours</Text>
              <Text style={styles.infoValue}>{shopHours}</Text>
            </View>
            <View style={styles.infoItem}>
              <Text style={styles.infoLabel}>Address</Text>
              <Text style={styles.infoValue}>{shopAddress}</Text>
            </View>
            <View style={styles.infoItem}>
              <Text style={styles.infoLabel}>Services</Text>
              <Text style={styles.infoValue}>{servicesCount ?? '—'}</Text>
            </View>
          </View>

          <View style={styles.actionsRow}>
            <Pressable style={styles.actionCard} onPress={() => router.push('/my-appointments')}>
              <Text style={styles.actionTitle}>My Appointments</Text>
              <Text style={styles.actionSub}>View & manage</Text>
            </Pressable>
            <Pressable style={styles.actionCard} onPress={() => Linking.openURL(`tel:${phoneNumber}`)}>
              <Text style={styles.actionTitle}>Call Shop</Text>
              <Text style={styles.actionSub}>Tap to dial</Text>
            </Pressable>
            <Pressable style={styles.actionCard} onPress={() => Linking.openURL('https://maps.google.com/?q=' + encodeURIComponent(shopAddress))}>
              <Text style={styles.actionTitle}>Location</Text>
              <Text style={styles.actionSub}>Open Maps</Text>
            </Pressable>
          </View>
          {!!error && <Text style={styles.error}>{error}</Text>}
        </Animated.View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#000' },
  scrollContent: { padding: 20, paddingBottom: 40 },
  heroCard: { borderRadius: 20, overflow: 'hidden', marginBottom: 24, backgroundColor: '#111', padding: 24, borderWidth: 1, borderColor: '#222' },
  heroBg: { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', opacity: 0.08, resizeMode: 'cover' },
  heroOverlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.4)' },
  greeting: { color: '#FFD700', fontSize: 26, fontWeight: '800' },
  tagline: { color: '#fff', marginTop: 4, marginBottom: 18, fontSize: 15 },
  cta: { backgroundColor: '#B22222', paddingVertical: 14, borderRadius: 14, alignItems: 'center' },
  ctaText: { color: '#fff', fontWeight: '700', fontSize: 16, letterSpacing: 0.5 },
  sectionCard: { backgroundColor: '#111', padding: 18, borderRadius: 16, marginBottom: 24, borderWidth: 1, borderColor: '#222' },
  sectionTitle: { color: '#FFD700', fontWeight: '700', marginBottom: 10, fontSize: 16 },
  apptText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  apptService: { color: '#bbb', fontSize: 14, marginTop: 4 },
  emptyText: { color: '#888', fontStyle: 'italic' },
  infoGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginBottom: 24 },
  infoItem: { flexBasis: '30%', flexGrow: 1, backgroundColor: '#111', padding: 14, borderRadius: 12, borderWidth: 1, borderColor: '#222', minWidth: 110 },
  infoLabel: { color: '#888', fontSize: 11, marginBottom: 4, letterSpacing: 0.5 },
  infoValue: { color: '#fff', fontSize: 13, fontWeight: '600' },
  actionsRow: { flexDirection: 'row', gap: 12, marginBottom: 8 },
  actionCard: { flex: 1, backgroundColor: '#111', padding: 16, borderRadius: 14, borderWidth: 1, borderColor: '#222', justifyContent: 'center', alignItems: 'center' },
  actionTitle: { color: '#FFD700', fontSize: 13, fontWeight: '700', marginBottom: 4, textAlign: 'center' },
  actionSub: { color: '#bbb', fontSize: 11, textAlign: 'center' },
  error: { color: '#ff6b6b', marginTop: 12, textAlign: 'center' },
});
