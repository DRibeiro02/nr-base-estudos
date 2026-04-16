import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Image, TouchableOpacity, ScrollView, ActivityIndicator, Alert } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { supabase } from '../../src/lib/supabase';

interface DocumentData {
  id: string;
  title: string;
  description: string;
  thumbnail_url: string;
  file_path: string;
}

export default function Details() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  
  const [doc, setDoc] = useState<DocumentData | null>(null);
  const [loading, setLoading] = useState(true);
  const [hasAccess, setHasAccess] = useState(false); // Novo estado para controle de acesso

  useEffect(() => {
    if (id) {
      loadData();
    }
  }, [id]);

  async function loadData() {
    setLoading(true);
    // Executa as duas buscas em paralelo para ganhar performance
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

    // Verifica se existe uma entrada para este usuário e este documento
    const { data, error } = await supabase
      .from('user_access')
      .select('*')
      .eq('user_id', user.id)
      .eq('document_id', id)
      .single();

    if (data && !error) {
      setHasAccess(true);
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

  return (
    <ScrollView style={styles.container}>
      <Image 
        source={{ uri: doc.thumbnail_url || 'https://via.placeholder.com/400x600' }} 
        style={styles.cover} 
      />
      
      <View style={styles.info}>
        <Text style={styles.title}>{doc.title}</Text>
        <Text style={styles.description}>{doc.description}</Text>
        
        {hasAccess ? (
          // SE TIVER ACESSO: Botão branco "Ler Agora"
          <TouchableOpacity 
            style={styles.buttonEnabled}
            onPress={() => router.push({
              pathname: "/viewer/[id]",
              params: { id: doc.id, path: doc.file_path }
            })}
          >
            <Text style={styles.buttonTextEnabled}>Ler Agora</Text>
          </TouchableOpacity>
        ) : (
          // SE NÃO TIVER ACESSO: Botão vermelho de "Compra"
          <TouchableOpacity 
            style={styles.buttonDisabled}
            onPress={() => Alert.alert("Acesso Restrito", "Você ainda não adquiriu este material. Entre em contato para liberar seu acesso.")}
          >
            <Text style={styles.buttonTextDisabled}>Adquirir Material</Text>
          </TouchableOpacity>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  center: { justifyContent: 'center', alignItems: 'center' },
  cover: { width: '100%', height: 450, resizeMode: 'cover' },
  info: { padding: 20 },
  title: { color: '#fff', fontSize: 28, fontWeight: 'bold', marginBottom: 10 },
  description: { color: '#aaa', fontSize: 16, lineHeight: 24, marginBottom: 30 },
  
  // Estilo do botão quando liberado (Estilo Netflix "Play")
  buttonEnabled: { 
    backgroundColor: '#fff', 
    padding: 18, 
    borderRadius: 8, 
    alignItems: 'center',
  },
  buttonTextEnabled: { color: '#000', fontWeight: 'bold', fontSize: 18 },

  // Estilo do botão quando bloqueado
  buttonDisabled: { 
    backgroundColor: '#E50914', 
    padding: 18, 
    borderRadius: 8, 
    alignItems: 'center',
  },
  buttonTextDisabled: { color: '#fff', fontWeight: 'bold', fontSize: 18 }
});