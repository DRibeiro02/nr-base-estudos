import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View, FlatList, Image, TouchableOpacity, ActivityIndicator } from 'react-native';
import { supabase } from '../../src/lib/supabase';
import { useRouter } from 'expo-router';

interface Document {
  id: string;
  title: string;
  thumbnail_url: string;
  file_path: string;
}

export default function MyStudies() {
  const [myDocuments, setMyDocuments] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    fetchMyStudies();
  }, []);

  async function fetchMyStudies() {
    setLoading(true);
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) return;

    // Busca os documentos através da tabela de acesso (JOIN)
    const { data, error } = await supabase
      .from('user_access')
      .select(`
        documents (
          id,
          title,
          thumbnail_url,
          file_path
        )
      `)
      .eq('user_id', user.id);

    if (!error && data) {
      // Mapeia o resultado para extrair apenas os dados do documento
      const docs = data.map((item: any) => item.documents).filter(Boolean);
      setMyDocuments(docs);
    }
    setLoading(false);
  }

  const renderItem = ({ item }: { item: Document }) => (
    <TouchableOpacity 
      style={styles.card}
      onPress={() => router.push({
        pathname: "/details/[id]",
        params: { id: item.id }
      })}
    >
      <Image source={{ uri: item.thumbnail_url }} style={styles.thumbnail} />
      <View style={styles.info}>
        <Text style={styles.title}>{item.title}</Text>
        <Text style={styles.actionText}>Continuar lendo →</Text>
      </View>
    </TouchableOpacity>
  );

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#E50914" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.headerTitle}>Meus Estudos</Text>
      
      {myDocuments.length > 0 ? (
        <FlatList
          data={myDocuments}
          renderItem={renderItem}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ padding: 20 }}
        />
      ) : (
        <View style={styles.center}>
          <Text style={styles.emptyText}>Você ainda não possui materiais liberados.</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000', paddingTop: 60 },
  headerTitle: { color: '#fff', fontSize: 24, fontWeight: 'bold', marginLeft: 20, marginBottom: 20 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#000' },
  card: { flexDirection: 'row', backgroundColor: '#1a1a1a', marginBottom: 15, borderRadius: 8, overflow: 'hidden' },
  thumbnail: { width: 100, height: 130 },
  info: { flex: 1, padding: 15, justifyContent: 'center' },
  title: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
  actionText: { color: '#E50914', marginTop: 10, fontWeight: 'bold' },
  emptyText: { color: '#aaa', textAlign: 'center', padding: 40, fontSize: 16 }
});