import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TextInput, TouchableOpacity, Alert, ActivityIndicator, ScrollView } from 'react-native';
import { supabase } from '../../src/lib/supabase';
import { Ionicons } from '@expo/vector-icons';
import { Stack, useRouter } from 'expo-router'; // Certifique-se que o useRouter está aqui


export default function CreatePackage() {
  const router = useRouter();
  const [title, setTitle] = useState('');
  const [price, setPrice] = useState('');
  const [allDocs, setAllDocs] = useState<any[]>([]);
  const [selectedDocs, setSelectedDocs] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchDocuments();
  }, []);

  async function fetchDocuments() {
    const { data } = await supabase.from('documents').select('id, title');
    if (data) setAllDocs(data);
  }

  const toggleDoc = (id: string) => {
    setSelectedDocs(prev => 
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  async function handleCreatePackage() {
    if (!title || !price || selectedDocs.length === 0) {
      Alert.alert("Erro", "Preencha tudo e selecione pelo menos um livro.");
      return;
    }

    setLoading(true);
    try {
      // 1. Criar o Pacote
      const { data: pkg, error: pkgErr } = await supabase.from('packages')
        .insert([{ title, price: parseFloat(price) }])
        .select()
        .single();

      if (pkgErr) throw pkgErr;

      // 2. Vincular os livros ao pacote (tabela de ligação)
      const items = selectedDocs.map(docId => ({
        package_id: pkg.id,
        document_id: docId
      }));

      const { error: itemErr } = await supabase.from('package_items').insert(items);
      if (itemErr) throw itemErr;

      Alert.alert("Sucesso", "Combo criado com sucesso!");
      setTitle(''); setPrice(''); setSelectedDocs([]);
    } catch (err: any) {
      Alert.alert("Erro", err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    
    <View style={styles.mainContainer}>
    {/* 1. Remove o cabeçalho padrão do Expo Router */}
    <Stack.Screen options={{ headerShown: false }} />

    {/* 2. Cabeçalho Personalizado Premium */}
    <View style={styles.header}>
      <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
        <Ionicons name="arrow-back" size={24} color="#fff" />
      </TouchableOpacity>
      <Text style={styles.headerTitle}>Criar Combo</Text>
    </View>

    <ScrollView 
      style={styles.container} 
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{ paddingBottom: 50 }}
    >
      <Text style={styles.label}>Nome do Combo</Text>
      <TextInput 
        style={styles.input} 
        value={title} 
        onChangeText={setTitle} 
        placeholder="Ex: Kit OAB 2026" 
        placeholderTextColor="#444" 
      />
      
      <Text style={styles.label}>Preço (R$)</Text>
      <TextInput 
        style={styles.input} 
        value={price} 
        onChangeText={setPrice} 
        keyboardType="numeric" 
        placeholder="99.90" 
        placeholderTextColor="#444" 
      />

      <Text style={styles.label}>Selecione os Livros do Pacote:</Text>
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

      <TouchableOpacity 
        style={[styles.saveBtn, loading && { opacity: 0.6 }]} 
        onPress={handleCreatePackage} 
        disabled={loading}
      >
        {loading ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.saveBtnText}>CRIAR COMBO PREMIUM</Text>
        )}
      </TouchableOpacity>
    </ScrollView>
  </View>
  );
}

const styles = StyleSheet.create({
  mainContainer: { 
    flex: 1, 
    backgroundColor: '#000', 
    paddingTop: 60 // Espaço para a barra de status do celular
  },
  header: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    paddingHorizontal: 20, 
    marginBottom: 20,
    height: 50
  },
  backBtn: { 
    padding: 5 
  },
  headerTitle: { 
    color: '#fff', 
    fontSize: 22, 
    fontWeight: 'bold', 
    marginLeft: 15 
  },
  container: { 
    flex: 1, 
    paddingHorizontal: 25 
  },
  label: { 
    color: '#888', 
    marginBottom: 8, 
    fontWeight: 'bold',
    fontSize: 14 
  },
  input: { 
    backgroundColor: '#111', 
    color: '#fff', 
    padding: 15, 
    borderRadius: 10, 
    marginBottom: 20, 
    borderWidth: 1, 
    borderColor: '#333' 
  },
  docItem: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    backgroundColor: '#111', 
    padding: 15, 
    borderRadius: 10, 
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#222'
  },
  docItemSelected: { 
    borderColor: '#FF0000', 
    backgroundColor: 'rgba(255, 0, 0, 0.05)' 
  },
  docText: { 
    color: '#fff', 
    marginLeft: 15,
    fontSize: 15
  },
  saveBtn: { 
    backgroundColor: '#FF0000', 
    padding: 20, 
    borderRadius: 12, 
    alignItems: 'center', 
    marginTop: 20,
    elevation: 5,
    shadowColor: '#FF0000',
    shadowOpacity: 0.3,
    shadowRadius: 10
  },
  saveBtnText: { 
    color: '#fff', 
    fontWeight: 'bold',
    fontSize: 16
  }
});