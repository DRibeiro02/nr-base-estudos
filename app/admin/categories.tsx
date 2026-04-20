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

  async function handleDelete(id: string, title: string) {
    
    // 1. Função para deletar TUDO (Livros + Categoria)
    const executeCascadeDelete = async () => {
      try {
        setLoading(true);
        console.log("Iniciando limpeza profunda da categoria:", id);

        // 1. Buscar os IDs de todos os documentos desta categoria
        const { data: docs, error: fetchError } = await supabase
          .from('documents')
          .select('id')
          .eq('category_id', id);

        if (fetchError) throw fetchError;

        if (docs && docs.length > 0) {
          const docIds = docs.map(d => d.id);
          console.log("Documentos encontrados para apagar:", docIds);

          // 2. Limpar referências em 'package_items' (Combos)
          await supabase.from('package_items').delete().in('document_id', docIds);

          // 3. Limpar referências em 'user_access' (Acessos de usuários)
          await supabase.from('user_access').delete().in('document_id', docIds);

          // 4. Agora sim, apagar os documentos
          const { error: docError } = await supabase
            .from('documents')
            .delete()
            .in('id', docIds);

          if (docError) throw docError;
        }

        // 5. Por fim, apagar a categoria
        const { error: catError } = await supabase
          .from('categories')
          .delete()
          .eq('id', id);

        if (catError) throw catError;

        // Sucesso total
        setCategories(prev => prev.filter(c => c.id !== id));
        console.log("Categoria e todas as dependências apagadas com sucesso!");
        
        if (Platform.OS !== 'web') {
          Alert.alert("Sucesso", "Categoria e materiais removidos.");
        }

      } catch (error: any) {
        console.error("Erro na exclusão completa:", error.message);
        const errorMsg = "Erro ao apagar dependências. Verifique o console F12.";
        Platform.OS === 'web' ? window.alert(errorMsg) : Alert.alert("Erro", errorMsg);
      } finally {
        setLoading(false);
      }
    };

    // 2. Tentativa de exclusão simples
    const trySimpleDelete = async () => {
      const { error } = await supabase.from('categories').delete().eq('id', id);

      if (error) {
        // Se cair aqui, é porque tem livros vinculados
        if (Platform.OS === 'web') {
          const confirmCascade = window.confirm(
            `A categoria "${title}" possui livros vinculados. Deseja apagar a categoria E todos os livros dentro dela?`
          );
          if (confirmCascade) executeCascadeDelete();
        } else {
          Alert.alert(
            "Categoria Ocupada",
            `A categoria "${title}" possui livros vinculados. Deseja apagar a categoria E todos os livros dentro dela?`,
            [
              { text: "Não, cancelar", style: "cancel" },
              { text: "Sim, apagar tudo", style: "destructive", onPress: executeCascadeDelete }
            ]
          );
        }
      } else {
        // Deletou direto (não tinha livros)
        setCategories(prev => prev.filter(c => c.id !== id));
      }
    };

    // 3. Primeira confirmação (Botão da lixeira)
    if (Platform.OS === 'web') {
      if (window.confirm(`Deseja excluir a categoria "${title}"?`)) trySimpleDelete();
    } else {
      Alert.alert("Excluir", `Deseja excluir a categoria "${title}"?`, [
        { text: "Cancelar", style: "cancel" },
        { text: "Excluir", style: "destructive", onPress: trySimpleDelete }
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
                <TouchableOpacity onPress={() => handleDelete(item.id, item.title)}>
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