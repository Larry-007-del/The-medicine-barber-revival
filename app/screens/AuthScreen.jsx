import { AntDesign } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useRef, useState } from 'react';
import { ActivityIndicator, Alert, ImageBackground, Pressable, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';
import Animated, { runOnJS, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import * as WebBrowser from 'expo-web-browser';
import supabase, { signInWithGoogle } from '@/lib/supabaseClient';

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function AuthScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [countryCode, setCountryCode] = useState('+233');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const emailRef = useRef(null);
  const passwordRef = useRef(null);
  const firstNameRef = useRef(null);
  const lastNameRef = useRef(null);
  const phoneRef = useRef(null);

  const formTranslateX = useSharedValue(0);
  const toggleTranslateX = useSharedValue(0);

  const formAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: formTranslateX.value }],
  }));

  const toggleAnimatedStyle = useAnimatedStyle(() => {
    const toggleWidth = (width - 48 - 8) / 2;
    return { transform: [{ translateX: withTiming(mode === 'login' ? 0 : toggleWidth) }] };
  });

  const changeMode = (newMode) => {
    if (mode === newMode) return;
    const slideOutTo = mode === 'login' ? -width : width;
    const slideInFrom = mode === 'login' ? width : -width;
    
    formTranslateX.value = withTiming(slideOutTo, { duration: 250 }, () => {
      runOnJS(setMode)(newMode);
      formTranslateX.value = slideInFrom;
      formTranslateX.value = withTiming(0, { duration: 250 });
    });
  };

    function validate() {
        if (!email || !password) return 'Email and password are required';
        if (!emailRegex.test(email)) return 'Please enter a valid email address';
        if (password.length < 6) return 'Password should be at least 6 characters';
        if (mode === 'signup') {
            if (!firstName || !lastName) return 'First and last name are required';
            if (!phone) return 'Phone number is required';
        }
        return '';
	}

	async function handleLogin() {
        const msg = validate();
        if (msg) return setError(msg);
        setError('');
        setLoading(true);
        try {
            const { data, error } = await supabase.auth.signInWithPassword({ email, password });
            if (error) throw error;
            if (data.session) router.replace('/');
        } catch (e) {
            setError(e.message || 'Login failed');
        } finally {
            setLoading(false);
        }
	}

	async function handleSignup() {
        const msg = validate();
        if (msg) return setError(msg);
        setError('');
        setLoading(true);
        try {
            const { data, error } = await supabase.auth.signUp({
                email,
                password,
                options: { data: { first_name: firstName, last_name: lastName, phone: `${countryCode}${phone}` } },
            });
            if (error) throw error;
            if (data.session) {
                router.replace('/');
            } else {
                Alert.alert('Sign-up successful!', 'Please check your email to confirm your account.');
            }
        } catch (e) {
            setError(e.message || 'Signup failed');
        } finally {
            setLoading(false);
        }
	}

    async function handleGoogle() {
        setLoading(true);
        setError('');
        try {
            const { data, error } = await signInWithGoogle();
            if (error) throw error;
            if (!data.url) throw new Error('No URL returned from Google Sign-In');
            const result = await WebBrowser.openAuthSessionAsync(data.url, 'exp://');
            if (result.type !== 'success') {
                setError('Google Sign-In was cancelled.');
            }
        } catch(e) {
            setError(e.message || 'Google Sign-In failed.');
        } finally {
            setLoading(false);
        }
    }

    async function handleGuest() {
        setLoading(true);
        setError('');
        try {
            const AsyncStorage = require('@react-native-async-storage/async-storage').default;
            await AsyncStorage.setItem('guest_id', 'true');
            router.replace('/');
        } catch (err) {
            setError('Could not continue as guest.');
        } finally {
            setLoading(false);
        }
    }

  const onSubmit = mode === 'login' ? handleLogin : handleSignup;

  return (
    <ImageBackground source={require('@/assets/images/partial-react-logo.png')} imageStyle={styles.bgImage} style={styles.bg}>
      <View style={styles.overlay} />
      <View style={styles.container}>
        <Text style={styles.title}>The Medicine Barber</Text>
        <Text style={styles.subtitle}>Look Sharp. Feel Sharp.</Text>

        <View style={styles.toggleRow}>
          <Animated.View style={[styles.toggleBtnActive, toggleAnimatedStyle]} />
          <Pressable onPress={() => changeMode('login')} style={styles.toggleBtn}><Text style={[styles.toggleText, mode === 'login' && styles.toggleTextActive]}>Login</Text></Pressable>
          <Pressable onPress={() => changeMode('signup')} style={styles.toggleBtn}><Text style={[styles.toggleText, mode === 'signup' && styles.toggleTextActive]}>Sign Up</Text></Pressable>
        </View>

        <Animated.View style={formAnimatedStyle}>
          {mode === 'login' ? (
            <>
              <TextInput placeholder="Email" placeholderTextColor="#888" style={styles.input} value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" returnKeyType="next" onSubmitEditing={() => passwordRef.current?.focus()} blurOnSubmit={false} />
              <TextInput placeholder="Password" placeholderTextColor="#888" style={styles.input} value={password} onChangeText={setPassword} secureTextEntry ref={passwordRef} returnKeyType="go" onSubmitEditing={handleLogin} />
            </>
          ) : (
            <>
              <View style={styles.nameRow}>
                <TextInput placeholder="First Name" placeholderTextColor="#888" style={[styles.input, styles.nameInput]} value={firstName} onChangeText={setFirstName} returnKeyType="next" onSubmitEditing={() => lastNameRef.current?.focus()} blurOnSubmit={false} ref={firstNameRef} />
                <TextInput placeholder="Last Name" placeholderTextColor="#888" style={[styles.input, styles.nameInput]} value={lastName} onChangeText={setLastName} returnKeyType="next" onSubmitEditing={() => phoneRef.current?.focus()} blurOnSubmit={false} ref={lastNameRef} />
              </View>
              <View style={styles.phoneRow}>
                <TextInput style={[styles.input, styles.countryCode]} value={countryCode} editable={false} />
                <TextInput placeholder="Phone Number" placeholderTextColor="#888" style={[styles.input, styles.phoneInput]} value={phone} onChangeText={setPhone} keyboardType="phone-pad" ref={phoneRef} returnKeyType="next" onSubmitEditing={() => emailRef.current?.focus()} />
              </View>
              <TextInput placeholder="Email" placeholderTextColor="#888" style={styles.input} value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" returnKeyType="next" onSubmitEditing={() => passwordRef.current?.focus()} blurOnSubmit={false} ref={emailRef} />
              <TextInput placeholder="Password" placeholderTextColor="#888" style={styles.input} value={password} onChangeText={setPassword} secureTextEntry ref={passwordRef} returnKeyType="go" onSubmitEditing={handleSignup} />
            </>
          )}
        </Animated.View>

        {!!error && <Text style={styles.error}>{error}</Text>}
        <Pressable style={styles.primaryBtn} onPress={onSubmit} disabled={loading}>
          {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.primaryBtnText}>{mode === 'login' ? 'Sign In' : 'Create Account'}</Text>}
        </Pressable>
        <Pressable style={styles.googleBtn} onPress={handleGoogle} disabled={loading}>
          <AntDesign name="google" size={18} color="#000" style={{ marginRight: 8 }} />
          <Text style={styles.googleBtnText}>Sign in with Google</Text>
        </Pressable>
        <Pressable style={styles.guestBtn} onPress={handleGuest} disabled={loading}>
          <Text style={styles.guestBtnText}>Continue as Guest</Text>
        </Pressable>
      </View>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  bg: { flex: 1, backgroundColor: '#000' },
  bgImage: { opacity: 0.06 },
  overlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.85)' },
  container: { flex: 1, padding: 24, justifyContent: 'center', overflow: 'hidden' },
  title: { color: '#FFD700', fontSize: 28, fontWeight: '800', textAlign: 'center' },
  subtitle: { color: '#fff', textAlign: 'center', marginBottom: 24, marginTop: 6 },
  toggleRow: { flexDirection: 'row', backgroundColor: '#111', borderRadius: 10, borderWidth: 1, borderColor: '#222', position: 'relative', padding: 4, marginBottom: 16 },
  toggleBtn: { flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: 8, zIndex: 2 },
  toggleBtnActive: { position: 'absolute', top: 4, left: 4, height: '90%', width: '50%', backgroundColor: '#B22222', borderRadius: 8, zIndex: 1 },
  toggleText: { color: '#bbb', fontWeight: '600' },
  toggleTextActive: { color: '#fff' },
  input: { backgroundColor: '#111', borderWidth: 1, borderColor: '#333', borderRadius: 10, padding: 12, color: '#fff', marginBottom: 12 },
  nameRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  nameInput: { flex: 1 },
  phoneRow: { flexDirection: 'row', gap: 12 },
  countryCode: { width: 80, textAlign: 'center' },
  phoneInput: { flex: 1 },
  primaryBtn: { backgroundColor: '#B22222', padding: 14, borderRadius: 10, alignItems: 'center', marginTop: 6 },
  primaryBtnText: { color: '#fff', fontWeight: '700' },
  googleBtn: { backgroundColor: '#fff', padding: 12, borderRadius: 10, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', marginTop: 12 },
  googleBtnText: { color: '#000', fontWeight: '700' },
  guestBtn: { padding: 12, borderRadius: 10, alignItems: 'center', marginTop: 16 },
  guestBtnText: { color: '#FFD700', fontWeight: '600' },
  error: { color: '#ff6b6b', marginTop: 6, marginBottom: 6 },
});
