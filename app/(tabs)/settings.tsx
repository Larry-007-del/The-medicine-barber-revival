import { signOut } from '@/lib/supabaseClient';
import supabase from '@/lib/supabaseClient';
import { useRouter, useFocusEffect } from 'expo-router';
import React, { useState, useCallback } from 'react';
import { Pressable, StyleSheet, Text, View, Image, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function SettingsScreen() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);

  useFocusEffect(
    useCallback(() => {
      const fetchUserData = async () => {
        const { data: { user } } = await supabase.auth.getUser();
        setUser(user);

        if (user) {
          const { data: profileData } = await supabase.from('profiles').select('*').eq('id', user.id).single();
          setProfile(profileData);
        }
      };
      fetchUserData();
    }, [])
  );

  const handleDeleteAccount = async () => {
    Alert.alert(
      'Delete Account',
      'Are you sure you want to delete your account? This action is irreversible.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              const { error } = await supabase.functions.invoke('delete-account');
              if (error) throw error;
              Alert.alert('Account Deleted', 'Your account has been successfully deleted.');
              await signOut();
            } catch (e) {
              Alert.alert('Error', 'Failed to delete account. Please try again.');
            }
          },
        },
      ]
    );
  };

  const displayName = profile?.first_name ? `${profile.first_name} ${profile.last_name || ''}`.trim() : user?.email;

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        <Text style={styles.title}>Settings</Text>
        <View style={styles.profileHeader}>
          <Image 
            source={{ uri: profile?.avatar_url || user?.user_metadata?.avatar_url || 'https://www.gravatar.com/avatar?d=mp' }}
            style={styles.avatar}
          />
          <View>
            <Text style={styles.profileName}>{displayName}</Text>
            <Text style={styles.profileEmail}>{user?.email}</Text>
          </View>
        </View>

        <Pressable style={styles.menuItem} onPress={() => router.push('/profile')}>
          <Text style={styles.menuItemText}>Edit Profile</Text>
        </Pressable>

        {profile?.is_admin && (
          <Pressable style={styles.menuItem} onPress={() => router.push('/admin')}>
            <Text style={styles.menuItemText}>Admin Panel</Text>
          </Pressable>
        )}

        <View style={{ flex: 1 }} />

        <Pressable style={styles.deleteBtn} onPress={handleDeleteAccount}>
          <Text style={styles.deleteBtnText}>Delete Account</Text>
        </Pressable>

        <Pressable style={styles.signOutBtn} onPress={signOut}>
          <Text style={styles.signOutText}>Sign Out</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#000' },
  container: { flex: 1, padding: 20 },
  title: { fontSize: 24, fontWeight: '800', marginBottom: 24, color: '#FFD700' },
  profileHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 32 },
  avatar: { width: 64, height: 64, borderRadius: 32, marginRight: 16, backgroundColor: '#222' },
  profileName: { fontSize: 20, fontWeight: 'bold', color: '#fff' },
  profileEmail: { fontSize: 14, color: '#888' },
  menuItem: { backgroundColor: '#111', padding: 16, borderRadius: 12, borderWidth: 1, borderColor: '#222', marginBottom: 12 },
  menuItemText: { fontSize: 16, color: '#fff', fontWeight: '600' },
  deleteBtn: { backgroundColor: '#B22222', padding: 16, borderRadius: 12, alignItems: 'center', marginBottom: 12 },
  deleteBtnText: { color: '#fff', fontWeight: '800' },
  signOutBtn: { backgroundColor: '#222', padding: 16, borderRadius: 12, alignItems: 'center' },
  signOutText: { color: '#ff6b6b', fontWeight: '800' },
});
