import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Image, TouchableOpacity, ScrollView, ActivityIndicator, Alert, Linking } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { supabase } from '../../src/lib/supabase';

interface DocumentData {
  id: string;
  title: string;
  description: string;
  thumbnail_url: string;
  file_path: string;
  checkout_url?: string;
}

export default function Details() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  
  const [doc, setDoc] = useState<DocumentData | null>(null);
  const [loading, setLoading] = useState(true);
  const [hasAccess, setHasAccess] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false); // 1. Novo estado para Admin

  useEffect(() => {
    if (id) {
      loadData();
    }
  }, [id]);

  async function loadData() {
    setLoading(true);
    await Promise.all([
      fetchDocumentDetails(),
      checkUserAccess()
    ]);
    setLoading(false);
  }

  async function fetchDocumentDetails() {
    const { data, error } = await supabase
      .from('documents')
      .select('*')
      .eq('id', id)
      .single();

    if (!error) setDoc(data);
  }

  async function checkUserAccess() {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return;

  // 1. Check Admin
  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single();
  if (profile?.role === 'admin') {
    setIsAdmin(true);
    return;
  }

  // 2. Check Acesso Individual
  const { data: directAccess } = await supabase.from('user_access').select('*').eq('user_id', user.id).eq('document_id', id).single();
  if (directAccess) { setHasAccess(true); return; }

  // 3. 🚀 NOVO: Check se ele comprou o COMBO (via Hotmart)
  const { data: myPackages } = await supabase.from('user_packages').select('package_id').eq('user_id', user.id);
  if (myPackages && myPackages.length > 0) {
    const packageIds = myPackages.map(p => p.package_id);
    const { data: packageDoc } = await supabase
      .from('package_items')
      .select('*')
      .in('package_id', packageIds)
      .eq('document_id', id)
      .single();

    if (packageDoc) setHasAccess(true);
  }
}

  if (loading) {
    return (
      <View style={[styles.container, styles.center]}>
        <ActivityIndicator size="large" color="#E50914" />
      </View>
    );
  }

  if (!doc) {
    return (
      <View style={[styles.container, styles.center]}>
        <Text style={{ color: '#fff' }}>Documento não encontrado.</Text>
      </View>
    );
  }

  // 4. Criamos a variável de controle: Acesso liberado se TIVER COMPRADO OU FOR ADMIN
  const canRead = hasAccess || isAdmin;

  return (
    <ScrollView style={styles.container}>
      <Image 
        source={{ uri: doc.thumbnail_url || 'https://via.placeholder.com/400x600' }} 
        style={styles.cover} 
      />
      
      <View style={styles.info}>
        <Text style={styles.title}>{doc.title}</Text>
        <Text style={styles.description}>{doc.description}</Text>
        
        {/* 5. Ajuste no condicional para usar o canRead */}
        {canRead ? (
          <TouchableOpacity 
  style={styles.buttonEnabled}
  onPress={() => {
    // 🚀 A MUDANÇA É AQUI: Nome exato do seu bucket no Supabase
    const { data } = supabase.storage
      .from('educational-content') 
      .getPublicUrl(doc.file_path);

    console.log("Link gerado:", data.publicUrl);

    router.push({
      pathname: `/viewer/${doc.id}`,
      params: { 
        path: data.publicUrl, 
        title: doc.title 
      }
    } as any);
  }}
>
  <Text style={styles.buttonTextEnabled}>Ler Agora</Text>
</TouchableOpacity>
        ) : (
          <TouchableOpacity 
  style={styles.buttonDisabled}
  onPress={() => {
    if (doc.checkout_url) {
      // 🚀 Abre o navegador do celular direto no checkout da Hotmart
      Linking.openURL(doc.checkout_url);
    } else {
      Alert.alert("Aviso", "O link para este material ainda não está disponível.");
    }
  }}
>
  <Text style={styles.buttonTextDisabled}>Adquirir Material</Text>
</TouchableOpacity>
        )}
      </View>
    </ScrollView>
  );
}

// ... Mantive seus estilos originais ...
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  center: { justifyContent: 'center', alignItems: 'center' },
  cover: { width: '100%', height: 450, resizeMode: 'cover' },
  info: { padding: 20 },
  title: { color: '#fff', fontSize: 28, fontWeight: 'bold', marginBottom: 10 },
  description: { color: '#aaa', fontSize: 16, lineHeight: 24, marginBottom: 30 },
  buttonEnabled: { backgroundColor: '#fff', padding: 18, borderRadius: 8, alignItems: 'center' },
  buttonTextEnabled: { color: '#000', fontWeight: 'bold', fontSize: 18 },
  buttonDisabled: { backgroundColor: '#E50914', padding: 18, borderRadius: 8, alignItems: 'center' },
  buttonTextDisabled: { color: '#fff', fontWeight: 'bold', fontSize: 18 }
});