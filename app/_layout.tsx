import FontAwesome from '@expo/vector-icons/FontAwesome';
import { DarkTheme, ThemeProvider } from '@react-navigation/native';
import { useFonts } from 'expo-font';
import { Stack, useRouter } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useState } from 'react';
import { useColorScheme } from 'react-native'; // Importação padrão do sistema
import 'react-native-reanimated';

// Importações do Supabase e Segurança
import { supabase } from '../src/lib/supabase';
import { Session } from '@supabase/supabase-js';

export {
  ErrorBoundary,
} from 'expo-router';

export const unstable_settings = {
  initialRouteName: '(tabs)',
};

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [loaded, error] = useFonts({
    SpaceMono: require('../assets/fonts/SpaceMono-Regular.ttf'),
    ...FontAwesome.font,
  });

  useEffect(() => {
    if (error) throw error;
  }, [error]);

  useEffect(() => {
    if (loaded) {
      SplashScreen.hideAsync();
    }
  }, [loaded]);

  if (!loaded) {
    return null;
  }

  return <RootLayoutNav />;
}

function RootLayoutNav() {
  const router = useRouter();
  const [session, setSession] = useState<Session | null>(null);
  const [initialized, setInitialized] = useState(false);

  useEffect(() => {
    // Checa sessão inicial
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setInitialized(true);
    });

    // Escuta mudanças (Login/Logout)
    const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });

    return () => {
      authListener.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!initialized) return;

    // Se não tiver sessão, manda para o login (que deve estar em app/login.tsx)
    if (!session) {
      router.replace('/login');
    } else {
      router.replace('/(tabs)');
    }
  }, [session, initialized]);

  useEffect(() => {
  const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
    console.log("Evento Supabase:", event);

    if (event === 'PASSWORD_RECOVERY') {
      // Prioridade máxima: se for recuperação, vai para a tela de update
      // O replace dentro de um timeout garante que o router já carregou
      setTimeout(() => {
        router.replace('/update-password');
      }, 100);
      return; // Para a execução aqui para não cair no 'session' abaixo
    }

    if (session) {
      router.replace('/(tabs)');
    } else {
      router.replace('/login');
    }
  });

  return () => subscription.unsubscribe();
}, []);

  return (
    // Forçamos o DarkTheme para o estilo Netflix
    <ThemeProvider value={DarkTheme}>
      <Stack>
        <Stack.Screen name="login" options={{ headerShown: false }} />
        <Stack.Screen name="register" options={{ headerShown: false }} />
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="details/[id]" options={{ 
            headerTitle: 'Detalhes', 
            headerTintColor: '#fff',
            headerStyle: { backgroundColor: '#000' }
        }} />
      </Stack>
    </ThemeProvider>
  );
}