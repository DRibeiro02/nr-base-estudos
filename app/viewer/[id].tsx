import { useLocalSearchParams, Stack } from 'expo-router';
import { View, StyleSheet, ActivityIndicator, Text } from 'react-native';
import { useEffect, useState } from 'react';
import { supabase } from '../../src/lib/supabase';

export default function PDFViewer() {
  const { path, title } = useLocalSearchParams();
  const [signedUrl, setSignedUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => { if (path) getSecureUrl(); }, [path]);

  async function getSecureUrl() {
    const { data } = await supabase.storage
      .from('educational-content')
      .createSignedUrl(path as string, 3600);

    if (data) setSignedUrl(data.signedUrl);
    setLoading(false);
  }

  return (
    <View style={styles.container}>
      {/* 1. Ajustando o Título no Topo Dinamicamente */}
      <Stack.Screen options={{ 
        headerTitle: (title as string) || 'Leitura',
        headerShown: true,
        headerStyle: { backgroundColor: '#000' },
        headerTintColor: '#fff'
      }} />

      {loading ? (
        <View style={styles.center}><ActivityIndicator size="large" color="#E50914" /></View>
      ) : signedUrl ? (
        <iframe
          src={`${signedUrl}#toolbar=0&navpanes=0`}
          style={{ width: '100%', height: '100%', border: 'none' }}
        />
      ) : (
        <View style={styles.center}><Text style={{color: '#fff'}}>Erro ao carregar arquivo.</Text></View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' }
});