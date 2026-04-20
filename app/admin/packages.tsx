import React, { useState, useEffect } from 'react';
import { 
  View, Text, StyleSheet, TextInput, TouchableOpacity, 
  Alert, ActivityIndicator, ScrollView, Image, Platform, 
  FlatList // Importação que faltava
} from 'react-native';
import { supabase } from '../../src/lib/supabase';
import { Ionicons } from '@expo/vector-icons';
import { Stack, useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';

export default function CreatePackageAdvanced() {
  const router = useRouter();
  const [view, setView] = useState<'main' | 'new' | 'existing'>('main');
  const [loading, setLoading] = useState(false);

  // ESTADOS DO COMBO
  const [comboName, setComboName] = useState('');
  const [comboPrice, setComboPrice] = useState('');
  const [cart, setCart] = useState<any[]>([]);

  // ESTADOS PARA "LIVRO EXISTENTE"
  const [allDocs, setAllDocs] = useState<any[]>([]);

  // ESTADOS PARA "NOVO LIVRO"
  const [newBook, setNewBook] = useState({ 
    title: '', 
    sinopse: '', 
    category_id: '', 
    thumbnail: null as any, 
    pdf: null as any 
  });
  const [categories, setCategories] = useState<any[]>([]);

  useEffect(() => {
    fetchBaseData();
  }, []);

  // Função para selecionar a Capa
  const pickImage = async () => {
    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [3, 4],
      quality: 1,
    });

    if (!result.canceled) {
      setNewBook({ ...newBook, thumbnail: result.assets[0] });
    }
  };

  // Função para selecionar o PDF
  const pickDocument = async () => {
    let result = await DocumentPicker.getDocumentAsync({
      type: 'application/pdf',
      copyToCacheDirectory: true,
    });

    if (result.assets && result.assets.length > 0) {
      setNewBook({ ...newBook, pdf: result.assets[0] });
    }
  };

  async function fetchBaseData() {
    const { data: cats } = await supabase.from('categories').select('*');
    const { data: docs } = await supabase.from('documents').select('id, title, thumbnail_url');
    if (cats) setCategories(cats);
    if (docs) setAllDocs(docs);
  }

  const addToCart = (item: any) => {
    setCart([...cart, item]);
    setView('main');
  };

  const removeFromCart = (index: number) => {
    setCart(cart.filter((_, i) => i !== index));
  };

// Função auxiliar para limpar o nome do arquivo
function sanitizeFileName(name: string) {
  return name
    .normalize("NFD")               // Decompõe caracteres com acento (ex: 'ã' vira 'a' + '~')
    .replace(/[\u0300-\u036f]/g, "") // Remove os acentos
    .replace(/[^\w\s.-]/g, "")      // Remove tudo que não for letra, número, ponto ou hífen
    .replace(/\s+/g, "-")          // Substitui espaços por hifens
    .toLowerCase();                // Deixa tudo em minúsculo por segurança
}

// AJUSTE NA FUNÇÃO DE UPLOAD
async function uploadToSupabase(file: any, folder: string) {
  // folder aqui será 'capas' ou 'estudos'
  const fileName = `${Date.now()}-${sanitizeFileName(file.name || 'file')}`;
  const filePath = `${folder}/${fileName}`; 

  const response = await fetch(file.uri);
  const blob = await response.blob();

  const { error } = await supabase.storage
    .from('educational-content')
    .upload(filePath, blob, {
      contentType: file.mimeType || (folder === 'capas' ? 'image/jpeg' : 'application/pdf'),
      upsert: true 
    });

  if (error) throw error;

  // PEGA A URL PÚBLICA LIMPA
  const { data } = supabase.storage
    .from('educational-content')
    .getPublicUrl(filePath);

  return data.publicUrl; 
}

  async function postCombo() {
  if (!comboName || !comboPrice || cart.length === 0) {
    Alert.alert("Erro", "Preencha tudo e adicione livros ao carrinho.");
    return;
  }

  setLoading(true);
  let createdPackageId = null; // Guardamos o ID para deletar se der erro

  try {
    // 1. Criar o Package (Combo) primeiro
    const { data: pkg, error: pkgErr } = await supabase.from('packages')
      .insert([{ title: comboName, price: parseFloat(comboPrice) }])
      .select().single();
    
    if (pkgErr) throw pkgErr;
    createdPackageId = pkg.id; // Sucesso! Agora temos um ID para monitorar

    // 2. Loop dos itens do Carrinho
    for (const item of cart) {
      let docId = item.id;

      if (item.type === 'new') {
        // Uploads
        const thumbnailUrl = item.thumbnail ? await uploadToSupabase(item.thumbnail, 'capas') : null;
        const pdfUrl = await uploadToSupabase(item.pdf, 'estudos');

        // CRITICAL: Aqui é onde estava dando erro. 
        // Verifique se o nome da coluna é pdf_url ou file_path!
        const { data: newDoc, error: docErr } = await supabase.from('documents')
          .insert([{ 
            title: item.title, 
            sinopse: item.sinopse,
            thumbnail_url: thumbnailUrl,
            file_path: pdfUrl, // <--- AJUSTE AQUI conforme seu banco
            category_id: item.category_id || null 
          }])
          .select().single();

        if (docErr) throw docErr;
        docId = newDoc.id;
      }

      // 3. Vincula ao Combo
      const { error: linkErr } = await supabase.from('package_items')
        .insert({ package_id: createdPackageId, document_id: docId });
      
      if (linkErr) throw linkErr;
    }

    Alert.alert("Sucesso!", "Combo postado com sucesso! 🚀");
    router.replace('/(tabs)/' as any);

  } catch (err: any) {
    console.error("ERRO CRÍTICO:", err);
    
    // O PULO DO GATO: Se criou o combo mas deu erro depois, a gente deleta ele!
    if (createdPackageId) {
      await supabase.from('packages').delete().eq('id', createdPackageId);
    }

    Alert.alert("Erro ao postar", "Ocorreu um erro e o combo foi cancelado: " + err.message);
  } finally {
    setLoading(false);
  }
}

  // --- VIEW: CADASTRAR NOVO LIVRO ---
  if (view === 'new') {
    return (
      <View style={styles.mainContainer}>
        <ScrollView style={styles.container}>
          <Text style={styles.headerTitle}>Novo Material para Combo</Text>
          
          <Text style={styles.label}>Título</Text>
          <TextInput 
            style={styles.input} 
            placeholder="Título do material" 
            placeholderTextColor="#444" 
            onChangeText={(t) => setNewBook({...newBook, title: t})} 
          />
          
          <Text style={styles.label}>Sinopse</Text>
          <TextInput 
            style={[styles.input, {height: 80}]} 
            placeholder="Breve descrição..." 
            multiline 
            placeholderTextColor="#444" 
            onChangeText={(t) => setNewBook({...newBook, sinopse: t})} 
          />

          {/* ÁREA DE SELEÇÃO DE ARQUIVOS */}
          <View style={styles.uploadRow}>
            <TouchableOpacity style={[styles.uploadBox, newBook.thumbnail && styles.uploadBoxActive]} onPress={pickImage}>
              <Ionicons name={newBook.thumbnail ? "image" : "image-outline"} size={30} color={newBook.thumbnail ? "#FF0000" : "#555"} />
              <Text style={styles.uploadText}>{newBook.thumbnail ? "Capa Selecionada" : "Selecionar Capa"}</Text>
            </TouchableOpacity>

            <TouchableOpacity style={[styles.uploadBox, newBook.pdf && styles.uploadBoxActive]} onPress={pickDocument}>
              <Ionicons name={newBook.pdf ? "document-text" : "document-text-outline"} size={30} color={newBook.pdf ? "#FF0000" : "#555"} />
              <Text style={styles.uploadText}>{newBook.pdf ? "PDF Selecionado" : "Selecionar PDF"}</Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity 
            style={[styles.postBtn, (!newBook.title || !newBook.pdf) && { opacity: 0.5 }]} 
            onPress={() => {
              if(!newBook.title || !newBook.pdf) {
                Alert.alert("Atenção", "O título e o PDF são obrigatórios.");
                return;
              }
              addToCart({ ...newBook, type: 'new' });
              // Reseta o estado para o próximo livro novo
              setNewBook({ title: '', sinopse: '', category_id: '', thumbnail: null, pdf: null });
            }}
          >
            <Text style={styles.postBtnText}>Adicionar ao Carrinho</Text>
          </TouchableOpacity>

          <TouchableOpacity onPress={() => setView('main')}>
            <Text style={{color: '#888', textAlign: 'center', marginTop: 20}}>Cancelar</Text>
          </TouchableOpacity>
        </ScrollView>
      </View>
    );
  }

  // --- VIEW: SELECIONAR EXISTENTES ---
  if (view === 'existing') {
    return (
      <View style={styles.mainContainer}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Livros Disponíveis</Text>
        </View>
        <FlatList 
          data={allDocs}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ padding: 20 }}
          renderItem={({item}: {item: any}) => (
            <TouchableOpacity style={styles.docItem} onPress={() => addToCart({...item, type: 'existing'})}>
              <Text style={styles.docText}>{item.title}</Text>
              <Ionicons name="add-circle" size={24} color="#0f0" />
            </TouchableOpacity>
          )}
        />
        <TouchableOpacity onPress={() => setView('main')} style={{ marginBottom: 30 }}><Text style={{color: '#fff', textAlign: 'center'}}>Voltar</Text></TouchableOpacity>
      </View>
    );
  }

  // --- VIEW: CARRINHO / MAIN ---
  return (
    <View style={styles.mainContainer}>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}><Ionicons name="arrow-back" size={24} color="#fff" /></TouchableOpacity>
        <Text style={styles.headerTitle}>Criar Combo</Text>
      </View>

      <ScrollView contentContainerStyle={{ padding: 25 }}>
        <Text style={styles.label}>Nome do Combo</Text>
        <TextInput style={styles.input} value={comboName} onChangeText={setComboName} placeholder="Ex: Master Pack OAB" placeholderTextColor="#444" />
        
        <Text style={styles.label}>Preço (R$)</Text>
        <TextInput style={styles.input} value={comboPrice} onChangeText={setComboPrice} keyboardType="numeric" placeholder="97.00" placeholderTextColor="#444" />

        <View style={styles.divider} />

        <Text style={[styles.label, {color: '#FFD700'}]}>Livros no Carrinho ({cart.length})</Text>
        {cart.map((item, index) => (
          <View key={index} style={styles.cartItem}>
            <Text style={styles.docText}>{item.title} {item.type === 'new' && '(Novo)'}</Text>
            <TouchableOpacity onPress={() => removeFromCart(index)}>
              <Ionicons name="trash" size={20} color="#ff4444" />
            </TouchableOpacity>
          </View>
        ))}

        <View style={styles.actionRow}>
          <TouchableOpacity style={styles.actionBtn} onPress={() => setView('new')}>
            <Ionicons name="add-circle-outline" size={20} color="#fff" />
            <Text style={styles.actionBtnText}>Novo Livro</Text>
          </TouchableOpacity>
          
          <TouchableOpacity style={styles.actionBtn} onPress={() => setView('existing')}>
            <Ionicons name="list-outline" size={20} color="#fff" />
            <Text style={styles.actionBtnText}>Existentes</Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity 
          style={[styles.postBtn, (loading || cart.length === 0) && { opacity: 0.5 }]} 
          onPress={postCombo}
          disabled={loading || cart.length === 0}
        >
          {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.postBtnText}>POSTAR COMBO</Text>}
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  mainContainer: { flex: 1, backgroundColor: '#000', paddingTop: 60 },
  container: { padding: 25 },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 25, marginBottom: 20 },
  headerTitle: { color: '#fff', fontSize: 22, fontWeight: 'bold', marginLeft: 15 },
  label: { color: '#888', marginBottom: 8, fontWeight: 'bold' },
  input: { backgroundColor: '#111', color: '#fff', padding: 15, borderRadius: 10, marginBottom: 20, borderWidth: 1, borderColor: '#333' },
  
  // Grid de Categorias
  catGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 20 },
  catBtn: { padding: 10, borderRadius: 8, borderWidth: 1, borderColor: '#333', backgroundColor: '#111' },
  catBtnActive: { borderColor: '#FF0000', backgroundColor: 'rgba(255,0,0,0.1)' },
  catBtnText: { color: '#fff', fontSize: 12 },

  // Itens do Carrinho e Listas
  divider: { height: 1, backgroundColor: '#222', marginVertical: 20 },
  cartItem: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#111', padding: 15, borderRadius: 10, marginBottom: 10, borderLeftWidth: 4, borderLeftColor: '#FFD700' },
  docItem: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#111', padding: 15, borderRadius: 10, marginBottom: 10 },
  docText: { color: '#fff', flex: 1, fontSize: 15 },

  // Botões de Ação
  actionRow: { flexDirection: 'row', gap: 10, marginTop: 10 },
  actionBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: '#222', padding: 15, borderRadius: 10, gap: 8 },
  actionBtnText: { color: '#fff', fontWeight: 'bold', fontSize: 13 },
  
  postBtn: { backgroundColor: '#FF0000', padding: 20, borderRadius: 12, alignItems: 'center', marginTop: 30 },
  postBtnText: { color: '#fff', fontWeight: 'bold', fontSize: 16 },
  uploadRow: { 
    flexDirection: 'row', 
    gap: 15, 
    marginBottom: 25, 
    marginTop: 10 
  },
  uploadBox: { 
    flex: 1, 
    height: 100, 
    backgroundColor: '#111', 
    borderRadius: 12, 
    borderWidth: 1, 
    borderStyle: 'dashed', 
    borderColor: '#333', 
    justifyContent: 'center', 
    alignItems: 'center',
    padding: 10
  },
  uploadBoxActive: { 
    borderColor: '#FF0000', 
    backgroundColor: 'rgba(255,0,0,0.05)' 
  },
  uploadText: { 
    color: '#888', 
    fontSize: 11, 
    marginTop: 8, 
    textAlign: 'center' 
  },
});