import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, ScrollView, Image, Alert, ActivityIndicator } from 'react-native';
import { useLocalSearchParams, useRouter, Stack } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import { supabase } from '../../src/lib/supabase';
import { Ionicons } from '@expo/vector-icons';
import { decode } from 'base64-arraybuffer';
import * as FileSystem from 'expo-file-system';

export default function AddBook() {
  const { categoryId, id } = useLocalSearchParams(); // O 'id' vem aqui quando clicamos no lápis
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(false);
  const [categories, setCategories] = useState<any[]>([]);

  // States do formulário
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [selectedCategory, setSelectedCategory] = useState(categoryId || '');
  const [image, setImage] = useState<any>(null);
  const [pdf, setPdf] = useState<any>(null);
  const [existingImageUrl, setExistingImageUrl] = useState('');

  useEffect(() => {
    fetchCategories();
    if (id) {
      loadBookData(); // Se tem ID, carrega os dados para editar
    }
  }, [id]);

  async function fetchCategories() {
    const { data } = await supabase.from('categories').select('id, title');
    if (data) setCategories(data);
  }

  // Busca os dados do livro caso seja EDIÇÃO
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
    const fileExt = file.uri.split('.').pop();
    const fileName = `${Date.now()}.${fileExt}`;
    const filePath = `${folder}/${fileName}`;

    const base64 = await FileSystem.readAsStringAsync(file.uri, { encoding: 'base64' });
    const { error } = await supabase.storage
      .from('educational-content')
      .upload(filePath, decode(base64), { 
        contentType: folder === 'covers' ? 'image/jpeg' : 'application/pdf' 
      });

    if (error) throw error;
    const { data: { publicUrl } } = supabase.storage.from('educational-content').getPublicUrl(filePath);
    return { path: filePath, url: publicUrl };
  }

  async function handleSave() {
    if (!title || !selectedCategory) {
      Alert.alert('Erro', 'Título e Categoria são obrigatórios.');
      return;
    }

    setLoading(true);
    try {
      let imageUrl = existingImageUrl;
      let pdfPath = '';

      if (image) {
        const uploadImg = await uploadToStorage('covers', image);
        imageUrl = uploadImg.url;
      }

      if (pdf) {
        const uploadPdf = await uploadToStorage('materials', pdf);
        pdfPath = uploadPdf.path;
      }

      const updateData: any = {
        title,
        description,
        category_id: selectedCategory,
        thumbnail_url: imageUrl,
      };

      if (pdfPath) updateData.file_path = pdfPath;

      if (id) {
        // LÓGICA DE UPDATE
        const { error } = await supabase.from('documents').update(updateData).eq('id', id);
        if (error) throw error;
      } else {
        // LÓGICA DE INSERT
        const { error } = await supabase.from('documents').insert([updateData]);
        if (error) throw error;
      }

      Alert.alert('Sucesso!', id ? 'Material atualizado!' : 'Material cadastrado!');
      router.back();
    } catch (error: any) {
      Alert.alert('Erro', error.message);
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

        <View style={styles.uploadSection}>
          <TouchableOpacity style={styles.uploadBtn} onPress={pickImage}>
            <Ionicons name="image-outline" size={24} color="#FF0000" />
            <Text style={styles.uploadBtnText}>{image ? 'Nova Capa OK' : 'Alterar Capa'}</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.uploadBtn} onPress={pickDocument}>
            <Ionicons name="document-text-outline" size={24} color="#FF0000" />
            <Text style={styles.uploadBtnText}>{pdf ? 'Novo PDF OK' : 'Alterar PDF'}</Text>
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

// Reutilize o StyleSheet anterior...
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