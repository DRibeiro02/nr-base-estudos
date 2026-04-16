import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TextInput, TouchableOpacity, Alert, ActivityIndicator, Platform } from 'react-native';
import { supabase } from '../../src/lib/supabase';
import { Ionicons } from '@expo/vector-icons';
import { Stack } from 'expo-router';

export default function ManageCategories() {
  const [categories, setCategories] = useState<any[]>([]);
  const [newTitle, setNewTitle] = useState('');
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);

  useEffect(() => {
    fetchCategories();
  }, []);

  async function fetchCategories() {
    const { data } = await supabase.from('categories').select('*').order('display_order', { ascending: true });
    if (data) setCategories(data);
    setLoading(false);
  }

  async function handleSaveCategory() {
    if (!newTitle.trim()) return;

    if (editingId) {
      // UPDATE
      const { error } = await supabase.from('categories').update({ title: newTitle }).eq('id', editingId);
      if (!error) {
        setCategories(prev => prev.map(c => c.id === editingId ? { ...c, title: newTitle } : c));
        setEditingId(null);
      }
    } else {
      // INSERT
      const { data, error } = await supabase.from('categories')
        .insert([{ title: newTitle, display_order: categories.length + 1 }])
        .select();
      if (!error && data) setCategories([...categories, data[0]]);
    }
    setNewTitle('');
  }

  async function handleDelete(id: string) {
    const confirmDelete = () => {
      supabase.from('categories').delete().eq('id', id).then(({ error }) => {
        if (!error) setCategories(prev => prev.filter(c => c.id !== id));
        else Alert.alert("Erro", "Essa categoria possui livros vinculados. Delete os livros primeiro.");
      });
    };

    if (Platform.OS === 'web') {
      if (window.confirm("Deseja excluir esta categoria?")) confirmDelete();
    } else {
      Alert.alert("Excluir", "Deseja excluir esta categoria?", [
        { text: "Cancelar" },
        { text: "Excluir", style: 'destructive', onPress: confirmDelete }
      ]);
    }
  }

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ title: 'Categorias', headerShown: true, headerStyle: { backgroundColor: '#000' }, headerTintColor: '#fff' }} />
      
      <View style={styles.inputContainer}>
        <TextInput 
          style={styles.input} 
          placeholder="Nome da categoria..." 
          placeholderTextColor="#444"
          value={newTitle}
          onChangeText={setNewTitle}
        />
        <TouchableOpacity style={styles.addBtn} onPress={handleSaveCategory}>
          <Ionicons name={editingId ? "save-outline" : "add-outline"} size={28} color="#fff" />
        </TouchableOpacity>
      </View>

      {loading ? <ActivityIndicator color="#FF0000" /> : (
        <FlatList 
          data={categories}
          keyExtractor={item => item.id.toString()}
          renderItem={({ item }) => (
            <View style={styles.item}>
              <Text style={styles.itemText}>{item.title}</Text>
              <View style={styles.actions}>
                <TouchableOpacity onPress={() => { setEditingId(item.id); setNewTitle(item.title); }}>
                  <Ionicons name="pencil" size={20} color="#FFD700" style={{ marginRight: 15 }} />
                </TouchableOpacity>
                <TouchableOpacity onPress={() => handleDelete(item.id)}>
                  <Ionicons name="trash-outline" size={20} color="#E50914" />
                </TouchableOpacity>
              </View>
            </View>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000', padding: 20 },
  inputContainer: { flexDirection: 'row', marginBottom: 20 },
  input: { flex: 1, backgroundColor: '#111', color: '#fff', padding: 15, borderRadius: 10, borderWidth: 1, borderColor: '#333' },
  addBtn: { backgroundColor: '#FF0000', marginLeft: 10, padding: 15, borderRadius: 10, justifyContent: 'center' },
  item: { flexDirection: 'row', justifyContent: 'space-between', backgroundColor: '#111', padding: 20, borderRadius: 12, marginBottom: 10, borderWidth: 1, borderColor: '#222' },
  itemText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
  actions: { flexDirection: 'row' }
});