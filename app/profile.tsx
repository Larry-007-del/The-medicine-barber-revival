import { signOut } from '@/lib/supabaseClient';
import supabase from '@/lib/supabaseClient';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, TextInput, View, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

export default function ProfileScreen() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [username, setUsername] = useState('');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) throw new Error('User not found');
        setUser(user);

        const { data: profile, error } = await supabase.from('profiles').select('*').eq('id', user.id).single();
        if (error) throw error;

        if (profile) {
          setFirstName(profile.first_name || '');
          setLastName(profile.last_name || '');
          setUsername(profile.username || '');
          setPhone(profile.phone || '');
        }
      } catch (e) {
        console.warn('Failed to fetch profile:', e.message);
      } finally {
        setLoading(false);
      }
    };
    fetchProfile();
  }, []);

  async function saveProfile() {
    if (!user) return;
    setLoading(true);
    try {
      const updates = {
        id: user.id,
        first_name: firstName,
        last_name: lastName,
        username,
        phone,
        updated_at: new Date(),
      };
      const { error } = await supabase.from('profiles').upsert(updates);
      if (error) throw error;
      Alert.alert('Success', 'Profile saved successfully!');
    } catch (e) {
      Alert.alert('Error', 'Failed to save profile. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        <Pressable style={styles.backButton} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color="#FFD700" />
        </Pressable>
        <View style={styles.header}>
          <Image 
            source={{ uri: user?.user_metadata?.avatar_url || 'https://www.gravatar.com/avatar?d=mp' }}
            style={styles.avatar}
          />
          <Text style={styles.headerText}>Edit Profile</Text>
        </View>

        <Text style={styles.label}>First Name</Text>
        <TextInput value={firstName} onChangeText={setFirstName} style={styles.input} placeholder="Your first name" placeholderTextColor="#888" />

        <Text style={styles.label}>Last Name</Text>
        <TextInput value={lastName} onChangeText={setLastName} style={styles.input} placeholder="Your last name" placeholderTextColor="#888" />

        <Text style={styles.label}>Username</Text>
        <TextInput value={username} onChangeText={setUsername} style={styles.input} placeholder="A unique username" placeholderTextColor="#888" autoCapitalize="none" />

        <Text style={styles.label}>Phone</Text>
        <TextInput value={phone} onChangeText={setPhone} style={styles.input} placeholder="+1234567890" placeholderTextColor="#888" keyboardType="phone-pad" />

        <Pressable style={styles.saveBtn} onPress={saveProfile} disabled={loading}>
          <Text style={styles.saveBtnText}>{loading ? 'Saving...' : 'Save Changes'}</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#000' },
  container: { flex: 1, padding: 20 },
  backButton: { position: 'absolute', top: 50, left: 20, zIndex: 1, backgroundColor: '#111', borderRadius: 20, width: 40, height: 40, justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: '#222' },
  header: { alignItems: 'center', marginBottom: 24, marginTop: 40 },
  avatar: { width: 100, height: 100, borderRadius: 50, backgroundColor: '#222', marginBottom: 12 },
  headerText: { fontSize: 22, fontWeight: 'bold', color: '#fff' },
  label: { fontSize: 14, fontWeight: '600', color: '#bbb', marginBottom: 8, marginTop: 16 },
  input: { backgroundColor: '#111', borderWidth: 1, borderColor: '#333', borderRadius: 10, padding: 14, color: '#fff', fontSize: 16 },
  saveBtn: { backgroundColor: '#B22222', padding: 16, borderRadius: 12, alignItems: 'center', marginTop: 32 },
  saveBtnText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
});
