import { useEffect, useState } from 'react';
import { Slot, useRouter, useSegments } from 'expo-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import * as LocalAuthentication from 'expo-local-authentication';
import * as Notifications from 'expo-notifications';
import * as SecureStore from 'expo-secure-store';
import { View, Platform } from 'react-native';
import { SyncStatusBanner } from '../components/SyncStatusBanner';
import { useAuthStore } from '../stores/authStore';

// Assuming global CSS is handled by NativeWind without needing explicit import,
// or you add `import '../global.css';` if you're using NativeWind v4 with app/global.css

const queryClient = new QueryClient();

export default function RootLayout() {
  const { isAuthenticated, restoreSession, token } = useAuthStore();
  const segments = useSegments();
  const router = useRouter();
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    async function init() {
      await restoreSession();
      setIsReady(true);
    }
    init();
  }, [restoreSession]);

  useEffect(() => {
    if (!isReady) return;

    const inAuthGroup = segments[0] === '(auth)';
    const inAppGroup = segments[0] === '(app)';

    const handleAuthRouting = async () => {
      // 1. User is completely new/logged out
      if (!token) {
        if (inAppGroup) {
          router.replace('/(auth)/login');
        }
        return;
      }

      // 2. User has a token, but session isn't active in state yet (just opened app)
      if (token && !isAuthenticated) {
        if (Platform.OS !== 'web') {
          if (segments[1] !== 'biometric-prompt' && segments[1] !== 'setup-biometrics') {
            const hasHardware = await LocalAuthentication.hasHardwareAsync();

            if (hasHardware) {
              // Check if the user opted in to biometrics
              const bioPref = await SecureStore.getItemAsync('bio_pref');
              if (bioPref === 'true') {
                router.replace('/(auth)/biometric-prompt');
                return;
              }
            }
            // Fallback: Auto-login if no biometrics are enabled/opted-in but token exists
            useAuthStore.setState({ isAuthenticated: true });
            router.replace('/(app)');
          }
        }
        return; // Wait for biometric logic to set isAuthenticated
      }
    };

    handleAuthRouting();
  }, [isReady, isAuthenticated, segments, token]);

  if (!isReady) return null;

  return (
    <QueryClientProvider client={queryClient}>
      <View style={{ flex: 1, backgroundColor: '#F8FAFC' }}>
        <Slot />
        {isAuthenticated && <SyncStatusBanner />}
      </View>
    </QueryClientProvider>
  );
}
