import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, ScrollView, Image, Alert, ActivityIndicator, Platform } from 'react-native';
import { useLocalSearchParams, useRouter, Stack } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import { supabase } from '../../src/lib/supabase';
import { Ionicons } from '@expo/vector-icons';
import { decode } from 'base64-arraybuffer';
import * as FileSystem from 'expo-file-system/legacy';

export default function AddBook() {
  const { categoryId, id, returnToPackage } = useLocalSearchParams();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(false);
  const [categories, setCategories] = useState<any[]>([]);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [selectedCategory, setSelectedCategory] = useState(categoryId || '');
  const [image, setImage] = useState<any>(null);
  const [pdf, setPdf] = useState<any>(null);
  const [existingImageUrl, setExistingImageUrl] = useState('');
  const [existingPdfPath, setExistingPdfPath] = useState('');

  useEffect(() => {
    fetchCategories();
    if (id) loadBookData();
  }, [id]);

  async function fetchCategories() {
  const { data } = await supabase.from('categories').select('id, title');
  if (data) {
    setCategories(data);
    
    // Se estiver vindo de um combo, define o ID da categoria fantasma automaticamente
    if (returnToPackage && !selectedCategory) {
      const hiddenCat = data.find(c => c.title === 'Exclusivo Combo');
      if (hiddenCat) {
        setSelectedCategory(hiddenCat.id);
      } else {
        setSelectedCategory(data[0].id); // Fallback caso não ache a categoria
      }
    }
  }
}

  const [isComboOnly, setIsComboOnly] = useState(false);

// No seu loadBookData, carregue esse valor
async function loadBookData() {
  setFetching(true);
  const { data, error } = await supabase
    .from('documents')
    .select('*')
    .eq('id', id)
    .single();
  
  if (data) {
    setTitle(data.title);
    setDescription(data.description || '');
    setSelectedCategory(data.category_id);
    setExistingImageUrl(data.thumbnail_url);
    setExistingPdfPath(data.file_path);
    setIsComboOnly(data.is_combo_only); // 🚀 Carrega a marcação do banco
  }
  setFetching(false);
}

  

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [3, 4],
      quality: 0.7,
    });
    if (!result.canceled) setImage(result.assets[0]);
  };

  const pickDocument = async () => {
    const result = await DocumentPicker.getDocumentAsync({ type: 'application/pdf' });
    if (!result.canceled) setPdf(result.assets[0]);
  };

  async function uploadToStorage(folder: string, file: any) {
    // Definimos a extensão de forma fixa para evitar o erro do "blob:"
    const extension = folder === 'capas' ? 'jpg' : 'pdf';
    const fileName = `${Date.now()}-${Math.floor(Math.random() * 1000)}.${extension}`;
    const filePath = `${folder}/${fileName}`;

    try {
      let base64Data: string;

      if (Platform.OS === 'web') {
        const response = await fetch(file.uri);
        const blob = await response.blob();
        base64Data = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onloadend = () => resolve((reader.result as string).split(',')[1]);
          reader.onerror = reject;
          reader.readAsDataURL(blob);
        });
      } else {
        base64Data = await FileSystem.readAsStringAsync(file.uri, { encoding: 'base64' });
      }

      const { error } = await supabase.storage
        .from('educational-content')
        .upload(filePath, decode(base64Data), { 
          contentType: folder === 'capas' ? 'image/jpeg' : 'application/pdf',
          upsert: true
        });

      if (error) throw error;
      
      const { data: { publicUrl } } = supabase.storage.from('educational-content').getPublicUrl(filePath);
      return { path: filePath, url: publicUrl };
    } catch (err) {
      console.error("Erro no upload:", err);
      throw err;
    }
  }

  // --- FUNÇÃO HANDLE SAVE UNIFICADA (Lógica de ADS: Insert ou Update) ---
  async function handleSave() {
  // 🚀 VALIDAÇÃO ATUALIZADA:
  const isComboBook = isComboOnly || !!returnToPackage;

  if (!title || (!isComboBook && !selectedCategory) || (!id && (!image || !pdf))) {
    const msg = 'Preencha os campos obrigatórios e selecione os arquivos.';
    if (Platform.OS === 'web') window.alert(msg);
    else Alert.alert('Erro', msg);
    return;
  }

    setLoading(true);
    try {
      let finalImageUrl = existingImageUrl;
      let finalPdfPath = existingPdfPath;

      if (image) {
        const uploadImg = await uploadToStorage('capas', image);
        finalImageUrl = uploadImg.url;
      }

      if (pdf) {
        const uploadPdf = await uploadToStorage('estudos', pdf);
        finalPdfPath = uploadPdf.path;
      }

      const bookData = {
  title,
  description,
  category_id: selectedCategory,
  thumbnail_url: finalImageUrl,
  file_path: finalPdfPath,
  is_combo_only: !!returnToPackage // 🚀 Isso garante que se veio de um combo, vira TRUE
};

      if (id) {
        // --- MODO EDIÇÃO ---
        const { error } = await supabase.from('documents').update(bookData).eq('id', id);
        if (error) throw error;
      } else {
        // --- MODO NOVO CADASTRO (Ajustado para pegar o ID gerado) ---
        const { data: newBook, error: insertError } = await supabase
          .from('documents')
          .insert([bookData])
          .select() // Importante para retornar os dados inseridos
          .single();

        if (insertError) throw insertError;

        // 🚀 LÓGICA DE VÍNCULO AO COMBO
        if (returnToPackage && newBook) {
          console.log("Vinculando novo livro ao combo:", returnToPackage);
          const { error: linkError } = await supabase
            .from('package_items')
            .insert([{
              package_id: returnToPackage,
              document_id: newBook.id
            }]);
          
          if (linkError) {
            console.error("Erro ao vincular ao combo:", linkError.message);
            // Aqui você decide se quer avisar o usuário ou apenas logar
          }
        }
      }

      const successMsg = id ? 'Material atualizado!' : 'Material cadastrado e vinculado!';
      if (Platform.OS === 'web') window.alert(successMsg);
      else Alert.alert('Sucesso!', successMsg);
      
      router.back();
    } catch (error: any) {
      console.error("Erro ao salvar:", error.message);
      if (Platform.OS === 'web') window.alert("Erro: " + error.message);
      else Alert.alert('Erro', error.message);
    } finally {
      setLoading(false);
    }
  }

  if (fetching) return <ActivityIndicator size="large" color="#FF0000" style={{marginTop: 100}} />;

  return (
    <ScrollView style={styles.container}>
      <Stack.Screen options={{ title: id ? 'Editar Material' : 'Novo Material' }} />
      
      <View style={styles.form}>
        <Text style={styles.label}>Título</Text>
        <TextInput style={styles.input} value={title} onChangeText={setTitle} placeholder="Título do material" placeholderTextColor="#444" />

        <Text style={styles.label}>Sinopse</Text>
        <TextInput style={[styles.input, { height: 100 }]} multiline value={description} onChangeText={setDescription} placeholder="Descrição..." placeholderTextColor="#444" />

        {/* --- ALTERAÇÃO 2: Esconder Categoria se for Combo --- */}
        {!returnToPackage && (
          <>
            <Text style={styles.label}>Categoria</Text>
            <View style={styles.categoryList}>
              {categories.map((cat) => (
                <TouchableOpacity 
                  key={cat.id} 
                  style={[styles.catBtn, selectedCategory === cat.id && styles.catBtnSelected]}
                  onPress={() => setSelectedCategory(cat.id)}
                >
                  <Text style={[styles.catBtnText, selectedCategory === cat.id && { color: '#fff' }]}>{cat.title}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </>
        )}

        <View style={styles.uploadSection}>
          <TouchableOpacity style={styles.uploadBtn} onPress={pickImage}>
            <Ionicons name="image-outline" size={24} color="#FF0000" />
            <Text style={styles.uploadBtnText}>{image ? 'Nova Capa OK' : (id ? 'Alterar Capa' : 'Selecionar Capa')}</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.uploadBtn} onPress={pickDocument}>
            <Ionicons name="document-text-outline" size={24} color="#FF0000" />
            <Text style={styles.uploadBtnText}>{pdf ? 'Novo PDF OK' : (id ? 'Alterar PDF' : 'Selecionar PDF')}</Text>
          </TouchableOpacity>
        </View>

        {(image || existingImageUrl) && (
          <Image source={{ uri: image ? image.uri : existingImageUrl }} style={styles.preview} />
        )}

        <TouchableOpacity style={styles.saveBtn} onPress={handleSave} disabled={loading}>
          {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.saveBtnText}>{id ? 'SALVAR ALTERAÇÕES' : 'CADASTRAR'}</Text>}
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  form: { padding: 25 },
  label: { color: '#888', fontSize: 14, marginBottom: 8, fontWeight: 'bold' },
  input: { backgroundColor: '#111', borderRadius: 10, padding: 15, color: '#fff', marginBottom: 20, borderWidth: 1, borderColor: '#222' },
  categoryList: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: 20 },
  catBtn: { padding: 10, borderRadius: 8, backgroundColor: '#111', marginRight: 10, marginBottom: 10, borderWidth: 1, borderColor: '#333' },
  catBtnSelected: { borderColor: '#FF0000', backgroundColor: 'rgba(255,0,0,0.1)' },
  catBtnText: { color: '#666', fontSize: 12 },
  uploadSection: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 20 },
  uploadBtn: { width: '48%', height: 100, backgroundColor: '#111', borderRadius: 12, justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderStyle: 'dashed', borderColor: '#444' },
  uploadBtnText: { color: '#fff', fontSize: 12, marginTop: 10, textAlign: 'center' },
  preview: { width: 100, height: 140, borderRadius: 8, alignSelf: 'center', marginBottom: 20 },
  saveBtn: { backgroundColor: '#FF0000', padding: 20, borderRadius: 12, alignItems: 'center', marginTop: 10 },
  saveBtnText: { color: '#fff', fontWeight: 'bold', fontSize: 16 }
});