import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, Alert, ActivityIndicator, ScrollView, Platform } from 'react-native';
import { supabase } from '../../src/lib/supabase';
import { Ionicons } from '@expo/vector-icons';
import { Stack, useRouter, useLocalSearchParams } from 'expo-router';

export default function ManagePackage() {
  const router = useRouter();
  const { id, title: initialTitle, price: initialPrice } = useLocalSearchParams();
  
  const [title, setTitle] = useState(initialTitle as string || '');
  const [price, setPrice] = useState(initialPrice as string || '');
  const [allDocs, setAllDocs] = useState<any[]>([]);
  const [selectedDocs, setSelectedDocs] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchInitialData();
  }, []);

  async function fetchInitialData() {
    setLoading(true);
    // 1. Busca todos os livros disponíveis
    const { data: docs } = await supabase.from('documents').select('id, title');
    if (docs) setAllDocs(docs);

    // 2. Busca quais livros já fazem parte deste combo
    const { data: currentItems } = await supabase
      .from('package_items')
      .select('document_id')
      .eq('package_id', id);

    if (currentItems) {
      setSelectedDocs(currentItems.map(item => item.document_id));
    }
    setLoading(false);
  }

  const toggleDoc = (docId: string) => {
    setSelectedDocs(prev => 
      prev.includes(docId) ? prev.filter(i => i !== docId) : [...prev, docId]
    );
  };

  async function handleUpdate() {
    if (!title || !price) {
      Alert.alert("Erro", "Nome e preço são obrigatórios.");
      return;
    }

    setLoading(true);
    try {
      // 1. Atualiza o combo (Título e Preço)
      const { error: pkgErr } = await supabase
        .from('packages')
        .update({ title, price: parseFloat(price) })
        .eq('id', id);

      if (pkgErr) throw pkgErr;

      // 2. Sincroniza os itens (O jeito mais seguro: apaga os antigos e insere os novos)
      await supabase.from('package_items').delete().eq('package_id', id);
      
      const newItems = selectedDocs.map(docId => ({
        package_id: id,
        document_id: docId
      }));

      const { error: itemErr } = await supabase.from('package_items').insert(newItems);
      if (itemErr) throw itemErr;

      Alert.alert("Sucesso", "Combo atualizado com sucesso! 🎉");
      router.replace('/(tabs)/' as any);
    } catch (err: any) {
      Alert.alert("Erro ao atualizar", err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete() {
  // 1. Criamos a lógica de exclusão em uma função separada para reutilizar
  const executeDelete = async () => {
    setLoading(true);
    try {
      const { error } = await supabase.from('packages').delete().eq('id', id);
      
      if (error) throw error;

      if (Platform.OS === 'web') {
        window.alert("Combo excluído com sucesso! 🗑️");
      }
      
      router.replace('/(tabs)/' as any);
    } catch (error: any) {
      if (Platform.OS === 'web') {
        window.alert("Erro ao excluir: " + error.message);
      } else {
        Alert.alert("Erro", error.message);
      }
    } finally {
      setLoading(false);
    }
  };

  // 2. Checagem de Plataforma para o Diálogo de Confirmação
  if (Platform.OS === 'web') {
    const confirmed = window.confirm("Tem certeza que deseja excluir este combo? Os livros continuarão no sistema, mas o pacote sumirá da Dashboard.");
    if (confirmed) {
      await executeDelete();
    }
  } else {
    // No celular (Android/iOS) o Alert.alert funciona com botões
    Alert.alert(
      "Excluir Combo",
      "Tem certeza? Isso não apagará os livros, apenas o pacote.",
      [
        { text: "Cancelar", style: "cancel" },
        { text: "Excluir", style: "destructive", onPress: executeDelete }
      ]
    );
  }
}

  return (
    <View style={styles.mainContainer}>
      <Stack.Screen options={{ headerShown: false }} />
      
      {/* HEADER */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Editar Combo</Text>
        <TouchableOpacity onPress={handleDelete}>
          <Ionicons name="trash-outline" size={24} color="#ff4444" />
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 50 }}>
        {/* INPUTS BÁSICOS */}
        <Text style={styles.label}>Nome do Combo</Text>
        <TextInput style={styles.input} value={title} onChangeText={setTitle} placeholderTextColor="#444" />
        
        <Text style={styles.label}>Preço (R$)</Text>
        <TextInput style={styles.input} value={price} onChangeText={setPrice} keyboardType="numeric" placeholderTextColor="#444" />

        <View style={{ borderBottomWidth: 1, borderBottomColor: '#222', marginVertical: 20 }} />

        {/* 🚀 NOVA SEÇÃO: BOTÕES DE AÇÃO (IGUAL AO CRIAR) */}
        <Text style={[styles.label, { color: '#FFD700' }]}>Livros no Combo:</Text>
        
        <View style={styles.actionRow}>
          <TouchableOpacity 
            style={styles.actionBtn} 
            onPress={() => router.push({ 
              pathname: '/admin/add-book', 
              params: { returnToPackage: id } 
            } as any)}
          >
            <Ionicons name="add-circle-outline" size={22} color="#fff" />
            <Text style={styles.actionBtnText}>Novo Livro</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.actionBtn, { backgroundColor: '#333' }]} 
            onPress={() => {/* Aqui você pode focar no campo de busca se tiver um */}}
          >
            <Ionicons name="list-outline" size={22} color="#fff" />
            <Text style={styles.actionBtnText}>Existentes</Text>
          </TouchableOpacity>
        </View>

        {/* LISTAGEM DOS LIVROS COM CHECKBOX */}
        {allDocs.map(doc => (
          <TouchableOpacity 
            key={doc.id} 
            style={[styles.docItem, selectedDocs.includes(doc.id) && styles.docItemSelected]} 
            onPress={() => toggleDoc(doc.id)}
          >
            <Ionicons 
              name={selectedDocs.includes(doc.id) ? "checkbox" : "square-outline"} 
              size={24} 
              color={selectedDocs.includes(doc.id) ? "#FF0000" : "#444"} 
            />
            <Text style={styles.docText}>{doc.title}</Text>
          </TouchableOpacity>
        ))}

        {/* BOTÃO SALVAR */}
        <TouchableOpacity style={styles.saveBtn} onPress={handleUpdate} disabled={loading}>
          {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.saveBtnText}>SALVAR ALTERAÇÕES</Text>}
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}



const styles = StyleSheet.create({
  mainContainer: { flex: 1, backgroundColor: '#000', paddingTop: 60 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, marginBottom: 20 },
  backBtn: { padding: 5 },
  headerTitle: { color: '#fff', fontSize: 20, fontWeight: 'bold' },
  container: { flex: 1, paddingHorizontal: 25 },
  label: { color: '#888', marginBottom: 8, fontWeight: 'bold', fontSize: 13 },
  input: { backgroundColor: '#111', color: '#fff', padding: 15, borderRadius: 10, marginBottom: 20, borderWidth: 1, borderColor: '#333' },
  docItem: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#111', padding: 15, borderRadius: 10, marginBottom: 10, borderWidth: 1, borderColor: '#222' },
  docItemSelected: { borderColor: '#FF0000', backgroundColor: 'rgba(255, 0, 0, 0.05)' },
  docText: { color: '#fff', marginLeft: 15 },
  saveBtn: { backgroundColor: '#FF0000', padding: 20, borderRadius: 12, alignItems: 'center', marginTop: 20 },
  saveBtnText: { color: '#fff', fontWeight: 'bold', fontSize: 16 },
  actionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
    paddingHorizontal: 5,
  },
  actionBtn: {
    flex: 0.48,
    flexDirection: 'row',
    backgroundColor: '#1A1A1A',
    paddingVertical: 15,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#333',
  },
  actionBtnText: {
    color: '#fff',
    fontWeight: 'bold',
    marginLeft: 10,
    fontSize: 14,
  },
});