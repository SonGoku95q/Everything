import { Suspense, useEffect, useState, type ReactNode } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import * as SystemUI from 'expo-system-ui';
import { SQLiteProvider, useSQLiteContext } from 'expo-sqlite';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useFonts } from 'expo-font';
import { Fraunces_500Medium_Italic, Fraunces_600SemiBold, Fraunces_700Bold } from '@expo-google-fonts/fraunces';
import { Nunito_400Regular, Nunito_600SemiBold, Nunito_700Bold, Nunito_800ExtraBold } from '@expo-google-fonts/nunito';
import { migrate } from '@/db/schema';
import { loadSettings } from '@/db/settings';
import { useApp } from '@/lib/store';
import { configureNotifications } from '@/lib/notifications';
import { ThemeProvider, useTheme } from '@/theme/ThemeProvider';
import { LockGate } from '@/components/LockGate';

SplashScreen.preventAutoHideAsync().catch(() => {});
configureNotifications();

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Fraunces_500Medium_Italic,
    Fraunces_600SemiBold,
    Fraunces_700Bold,
    Nunito_400Regular,
    Nunito_600SemiBold,
    Nunito_700Bold,
    Nunito_800ExtraBold,
  });

  if (!fontsLoaded && !fontError) return null;

  return (
    <SafeAreaProvider>
      <Suspense fallback={<Loading />}>
        <SQLiteProvider databaseName="everything.db" onInit={migrate} useSuspense>
          <Bootstrap>
            <ThemeProvider>
              <ThemedApp />
            </ThemeProvider>
          </Bootstrap>
        </SQLiteProvider>
      </Suspense>
    </SafeAreaProvider>
  );
}

function Loading() {
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FBF5EC' }}>
      <ActivityIndicator color="#C8775A" />
    </View>
  );
}

/** Loads saved settings before anything renders so the theme doesn't flash. */
function Bootstrap({ children }: { children: ReactNode }) {
  const db = useSQLiteContext();
  const setSettings = useApp((s) => s.setSettings);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    loadSettings(db)
      .then(setSettings)
      .finally(() => {
        setReady(true);
        SplashScreen.hideAsync().catch(() => {});
      });
  }, [db, setSettings]);

  return ready ? <>{children}</> : <Loading />;
}

function ThemedApp() {
  const { c, isDark } = useTheme();

  useEffect(() => {
    SystemUI.setBackgroundColorAsync(c.bg).catch(() => {});
  }, [c.bg]);

  return (
    <LockGate>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: c.bg },
          animation: 'slide_from_right',
        }}
      >
        <Stack.Screen name="(tabs)" />
      </Stack>
    </LockGate>
  );
}
