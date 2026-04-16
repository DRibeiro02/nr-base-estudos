import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Image, ImageBackground } from 'react-native';
import { useLocalSearchParams, Stack, useRouter } from 'expo-router';
import { supabase } from '../../src/lib/supabase';
import { LinearGradient } from 'expo-linear-gradient';
import { FontAwesome } from '@expo/vector-icons';

export default function CategoryDetails() {
  const { id, title } = useLocalSearchParams();
  const [docs, setDocs] = useState<any[]>([]);
  const router = useRouter();

  useEffect(() => {
    fetchCategoryDocs();
  }, []);

  async function fetchCategoryDocs() {
    const { data, error } = await supabase
      .from('documents')
      .select('*')
      .eq('category_id', id);
    
    if (!error && data) setDocs(data);
  }

  const renderGridItem = ({ item }: any) => (
    <TouchableOpacity 
      style={styles.gridCard}
      onPress={() => router.push(`/details/${item.id}`)}
    >
      <Image source={{ uri: item.thumbnail_url }} style={styles.gridImage} />
      <View style={styles.cardOverlay}>
        <Text style={styles.gridTitle} numberOfLines={2}>{item.title}</Text>
      </View>
    </TouchableOpacity>
  );

  return (
    <ImageBackground source={require('../../assets/images/fundo.png')} style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />
      <LinearGradient colors={['rgba(0,0,0,0.7)', '#000']} style={StyleSheet.absoluteFill} />

      {/* Header Customizado */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <FontAwesome name="chevron-left" size={20} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{title}</Text>
      </View>

      <FlatList
        data={docs}
        renderItem={renderGridItem}
        keyExtractor={(item) => item.id.toString()}
        numColumns={2} // Transforma em grade
        contentContainerStyle={styles.listContainer}
        showsVerticalScrollIndicator={false}
      />
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  listContainer: { paddingHorizontal: 15, paddingTop: 20, paddingBottom: 50 },
  header: { 
    paddingTop: 60, 
    paddingHorizontal: 20, 
    flexDirection: 'row', 
    alignItems: 'center',
    marginBottom: 10 
  },
  backBtn: { padding: 10, backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 50, marginRight: 15 },
  headerTitle: { color: '#fff', fontSize: 24, fontWeight: 'bold' },
  gridCard: {
    flex: 1,
    height: 240,
    margin: 8,
    borderRadius: 15,
    overflow: 'hidden',
    backgroundColor: '#1a1a1a',
    borderWidth: 1,
    borderColor: '#b8860b',
  },
  gridImage: { width: '100%', height: '100%', resizeMode: 'cover' },
  cardOverlay: {
    position: 'absolute',
    bottom: 0,
    width: '100%',
    padding: 10,
    backgroundColor: 'rgba(0,0,0,0.8)',
  },
  gridTitle: { color: '#fff', fontSize: 12, fontWeight: 'bold', textAlign: 'center' }
});