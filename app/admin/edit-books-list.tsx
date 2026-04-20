import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Image, Alert, ActivityIndicator, Platform, TextInput } from 'react-native';
import { useRouter, Stack } from 'expo-router';
import { supabase } from '../../src/lib/supabase';
import { Ionicons } from '@expo/vector-icons';

export default function EditBooksList() {
  const [documents, setDocuments] = useState<any[]>([]);
  const [filteredDocs, setFilteredDocs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const router = useRouter();

  useEffect(() => {
    fetchAllDocuments();
  }, []);

  async function fetchAllDocuments() {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('documents')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setDocuments(data || []);
      setFilteredDocs(data || []);
    } catch (error) {
      console.error(error);
      Alert.alert('Erro', 'Não foi possível carregar a biblioteca completa.');
    } finally {
      setLoading(false);
    }
  }

  // Lógica de Busca em tempo real
  useEffect(() => {
    const filtered = documents.filter(doc => 
      doc.title.toLowerCase().includes(search.toLowerCase())
    );
    setFilteredDocs(filtered);
  }, [search, documents]);

  async function handleDelete(id: string, title: string) {
    const executeDelete = async () => {
      try {
        setLoading(true);
        // 1. Limpa vínculos em combos e acessos primeiro (Deep Delete)
        await supabase.from('package_items').delete().eq('document_id', id);
        await supabase.from('user_access').delete().eq('document_id', id);
        
        // 2. Deleta o documento real
        const { error } = await supabase.from('documents').delete().eq('id', id);
        if (error) throw error;

        setDocuments(prev => prev.filter(d => d.id !== id));
        if (Platform.OS === 'web') window.alert("Material excluído!");
      } catch (error: any) {
        Alert.alert("Erro", error.message);
      } finally {
        setLoading(false);
      }
    };

    if (Platform.OS === 'web') {
      if (window.confirm(`Deseja apagar permanentemente "${title}"?`)) executeDelete();
    } else {
      Alert.alert("Excluir Material", `Apagar "${title}" de todos os combos e categorias?`, [
        { text: "Cancelar", style: 'cancel' },
        { text: "Excluir", style: 'destructive', onPress: executeDelete }
      ]);
    }
  }

  const renderItem = ({ item }: any) => (
    <View style={styles.itemCard}>
      <Image source={{ uri: item.thumbnail_url }} style={styles.itemImage} />
      <View style={styles.itemInfo}>
        <Text style={styles.itemTitle} numberOfLines={1}>{item.title}</Text>
        <Text style={styles.itemSub}>{item.is_combo_only ? "📌 Exclusivo de Combo" : "📖 Biblioteca Geral"}</Text>
      </View>
      <View style={styles.actions}>
        <TouchableOpacity 
          onPress={() => router.push({ pathname: '/admin/add-book', params: { id: item.id } } as any)}
          style={styles.actionBtn}
        >
          <Ionicons name="pencil" size={20} color="#FFD700" />
        </TouchableOpacity>
        <TouchableOpacity onPress={() => handleDelete(item.id, item.title)} style={styles.actionBtn}>
          <Ionicons name="trash-outline" size={20} color="#E50914" />
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ title: 'Gerenciar Biblioteca', headerShown: true, headerStyle: { backgroundColor: '#000' }, headerTintColor: '#fff' }} />
      
      <View style={styles.searchBar}>
        <Ionicons name="search" size={20} color="#444" />
        <TextInput 
          style={styles.searchInput} 
          placeholder="Buscar livro pelo nome..." 
          placeholderTextColor="#444"
          value={search}
          onChangeText={setSearch}
        />
      </View>

      {loading ? (
        <ActivityIndicator size="large" color="#FF0000" style={{ marginTop: 50 }} />
      ) : (
        <FlatList
          data={filteredDocs}
          renderItem={renderItem}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          ListEmptyComponent={<Text style={styles.emptyText}>Nenhum material encontrado.</Text>}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  searchBar: { flexDirection: 'row', backgroundColor: '#111', margin: 20, padding: 15, borderRadius: 10, alignItems: 'center', borderWidth: 1, borderColor: '#222' },
  searchInput: { flex: 1, color: '#fff', marginLeft: 10 },
  list: { paddingHorizontal: 20, paddingBottom: 50 },
  itemCard: { flexDirection: 'row', backgroundColor: '#111', borderRadius: 12, padding: 12, marginBottom: 12, alignItems: 'center', borderWidth: 1, borderColor: '#222' },
  itemImage: { width: 45, height: 60, borderRadius: 6, backgroundColor: '#222' },
  itemInfo: { flex: 1, marginLeft: 15 },
  itemTitle: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
  itemSub: { color: '#666', fontSize: 11, marginTop: 4 },
  actions: { flexDirection: 'row' },
  actionBtn: { padding: 10, marginLeft: 5 },
  emptyText: { color: '#444', textAlign: 'center', marginTop: 50 }
});