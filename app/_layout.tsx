import { ThemeProvider as NavigationThemeProvider, DarkTheme } from '@react-navigation/native';
import { Stack, useRouter, usePathname } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import 'react-native-reanimated';

import supabase from '@/lib/supabaseClient';
import React, { useEffect, useCallback } from 'react';
import { Alert, Linking } from 'react-native';

function AuthController() {
  const router = useRouter();
  const pathname = usePathname();

  const handleRedirect = useCallback(async () => {
    const { data: { session } } = await supabase.auth.getSession();
    const inAuthGroup = pathname.startsWith('/auth');
    const AsyncStorage = require('@react-native-async-storage/async-storage').default;
    const isGuest = await AsyncStorage.getItem('guest_id');

    if (!session && !isGuest && !inAuthGroup) {
      router.replace('/auth');
    } else if ((session || isGuest) && inAuthGroup) {
      router.replace('/');
    }
  }, [pathname, router]);

  useEffect(() => {
    handleRedirect();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT') {
        const AsyncStorage = require('@react-native-async-storage/async-storage').default;
        AsyncStorage.removeItem('guest_id');
        router.replace('/auth');
      } else if (event === 'SIGNED_IN') {
        router.replace('/');
      }
    });
    
    const handleDeepLink = async (url: string) => {
      try {
        const code = url.match(/code=([^&]+)/)?.[1];
        if (code) {
          await supabase.auth.exchangeCodeForSession(code);
        }
      } catch (e: any) {
        console.error('[AuthController] Deep link error:', e.message);
        Alert.alert('Authentication Error', 'Failed to sign in with provider.');
      }
    };

    const linkSubscription = Linking.addEventListener('url', ({ url }) => url && handleDeepLink(url));
    Linking.getInitialURL().then(url => url && handleDeepLink(url));

    return () => {
      subscription.unsubscribe();
      linkSubscription.remove();
    };
  }, [handleRedirect]);

  return null;
}

export default function RootLayout() {
  return (
    <NavigationThemeProvider value={DarkTheme}>
      <AuthController />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="auth" />
      </Stack>
      <StatusBar style="light" />
    </NavigationThemeProvider>
  );
}
