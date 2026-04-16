import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Image, Alert, ActivityIndicator, Platform } from 'react-native';
import { useLocalSearchParams, useRouter, Stack } from 'expo-router';
import { supabase } from '../../src/lib/supabase';
import { Ionicons } from '@expo/vector-icons';

export default function ManageCategory() {
  const { id, title } = useLocalSearchParams();
  const [documents, setDocuments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    fetchDocuments();
  }, []);

  async function fetchDocuments() {
    try {
      const { data, error } = await supabase
        .from('documents')
        .select('*')
        .eq('category_id', id)
        .order('title', { ascending: true });

      if (error) throw error;
      setDocuments(data || []);
    } catch (error) {
      console.error(error);
      Alert.alert('Erro', 'Não foi possível carregar os livros.');
    } finally {
      setLoading(false);
    }
  }

async function handleDelete(docId: string, docTitle: string) {
  console.log("A tentar eliminar:", docId);

  // Função que faz o trabalho sujo de deletar
  const executeDeletion = async () => {
    try {
      const { error } = await supabase
        .from('documents')
        .delete()
        .eq('id', docId);

      if (error) throw error;

      // Remove da lista na tela
      setDocuments((prev) => prev.filter((doc) => doc.id !== docId));
      console.log("Sucesso: Item removido.");
    } catch (error: any) {
      console.error('Erro ao eliminar:', error.message);
      Alert.alert('Erro', 'Não foi possível eliminar o material.');
    }
  };

  // 2. Lógica de Confirmação Diferenciada
  if (Platform.OS === 'web') {
    // Se estiver no navegador, usa o confirm padrão do sistema
    const confirmed = window.confirm(`Tem a certeza que deseja eliminar "${docTitle}"?`);
    if (confirmed) {
      executeDeletion();
    }
  } else {
    // Se estiver no celular, usa o Alert bonitão
    Alert.alert(
      'Eliminar Material',
      `Tem a certeza que deseja eliminar "${docTitle}"?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Eliminar', style: 'destructive', onPress: executeDeletion },
      ]
    );
  }
}

  const renderItem = ({ item }: any) => (
    <View style={styles.itemCard}>
      <Image source={{ uri: item.thumbnail_url }} style={styles.itemImage} />
      
      <View style={styles.itemInfo}>
        <Text style={styles.itemTitle} numberOfLines={1}>{item.title}</Text>
        <Text style={styles.itemSub}>{item.description || 'Sem sinopse cadastrada'}</Text>
      </View>

      <View style={styles.actions}>
        <TouchableOpacity 
          onPress={() => router.push({ pathname: '/admin/add-book', params: { id: item.id } } as any)}
          style={styles.actionBtn}
        >
          <Ionicons name="pencil" size={20} color="#FFD700" />
        </TouchableOpacity>

        <TouchableOpacity 
          onPress={() => handleDelete(item.id, item.title)}
          style={styles.actionBtn}
        >
          <Ionicons name="trash-outline" size={20} color="#E50914" />
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />
      
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <View>
          <Text style={styles.headerSubtitle}>Gerenciar Categoria</Text>
          <Text style={styles.headerTitle}>{title}</Text>
        </View>
      </View>

      {loading ? (
        <ActivityIndicator size="large" color="#FF0000" style={{ marginTop: 50 }} />
      ) : (
        <FlatList
          data={documents}
          renderItem={renderItem}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            <Text style={styles.emptyText}>Nenhum livro nesta categoria.</Text>
          }
        />
      )}

      {/* Botão flutuante para adicionar rápido nesta categoria */}
      <TouchableOpacity 
        style={styles.fab}
        onPress={() => router.push({ pathname: '/admin/add-book', params: { categoryId: id } } as any)}
      >
        <Ionicons name="add" size={30} color="#fff" />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000', paddingTop: 60 },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, marginBottom: 20 },
  backBtn: { marginRight: 15, padding: 8 },
  headerSubtitle: { color: '#888', fontSize: 12, textTransform: 'uppercase' },
  headerTitle: { color: '#fff', fontSize: 24, fontWeight: 'bold' },
  list: { paddingHorizontal: 20, paddingBottom: 100 },
  itemCard: { 
    flexDirection: 'row', 
    backgroundColor: '#111', 
    borderRadius: 12, 
    padding: 12, 
    marginBottom: 12, 
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#222'
  },
  itemImage: { width: 50, height: 70, borderRadius: 6, backgroundColor: '#222' },
  itemInfo: { flex: 1, marginLeft: 15 },
  itemTitle: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
  itemSub: { color: '#666', fontSize: 12, marginTop: 4 },
  actions: { flexDirection: 'row' },
  actionBtn: { padding: 10, marginLeft: 5 },
  emptyText: { color: '#444', textAlign: 'center', marginTop: 50 },
  fab: {
    position: 'absolute',
    bottom: 30,
    right: 30,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#FF0000',
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 5,
    shadowColor: '#000',
    shadowOpacity: 0.3,
    shadowRadius: 5,
  }
});