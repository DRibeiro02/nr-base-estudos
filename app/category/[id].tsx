import React, { useEffect, useState } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  FlatList, 
  TouchableOpacity, 
  Image, 
  Dimensions 
} from 'react-native';
import { useLocalSearchParams, Stack, useRouter } from 'expo-router';
import { supabase } from '../../src/lib/supabase';
import { LinearGradient } from 'expo-linear-gradient';
import { FontAwesome } from '@expo/vector-icons';

const { width } = Dimensions.get('window');
// Ajuste para 2 colunas perfeitas no PC e no Celular
const cardWidth = width > 600 ? 250 : (width - 50) / 2;

export default function CategoryDetails() {
  const { id, title } = useLocalSearchParams();
  const [docs, setDocs] = useState<any[]>([]);
  const router = useRouter();

  useEffect(() => {
    fetchCategoryDocs();
  }, [id]);

  async function fetchCategoryDocs() {
    const { data, error } = await supabase
      .from('documents')
      .select('*')
      .eq('category_id', id)
      .order('created_at', { ascending: false });
    
    if (!error && data) setDocs(data);
  }

  const renderGridItem = ({ item }: any) => (
    <TouchableOpacity 
      style={styles.gridCard}
      onPress={() => router.push(`/details/${item.id}`)}
      activeOpacity={0.8}
    >
      <Image 
        source={{ uri: item.thumbnail_url || 'https://via.placeholder.com/150x220' }} 
        style={styles.gridImage} 
      />
      <View style={styles.cardOverlay}>
        <Text style={styles.gridTitle} numberOfLines={2}>{item.title}</Text>
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={styles.mainContainer}>
      <Stack.Screen options={{ headerShown: false }} />
      
      {/* CAMADA 1: A IMAGEM DE FUNDO AGORA É FIXA E NÃO EMPURRA NADA */}
      <Image 
        source={require('../../assets/images/fundo.png')} 
        style={styles.backgroundImage}
      />
      
      {/* CAMADA 2: GRADIENTE PARA ESCURECER O FUNDO */}
      <LinearGradient 
        colors={['rgba(0,0,0,0.9)', 'rgba(0,0,0,0.7)', '#000']} 
        style={StyleSheet.absoluteFill} 
      />

      {/* CAMADA 3: O CONTEÚDO QUE DESLIZA POR CIMA */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <FontAwesome name="chevron-left" size={16} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{title}</Text>
      </View>

      <FlatList
        data={docs}
        renderItem={renderGridItem}
        keyExtractor={(item) => item.id.toString()}
        numColumns={width > 600 ? 3 : 2} // 3 colunas no PC, 2 no Celular
        contentContainerStyle={styles.listContainer}
        showsVerticalScrollIndicator={false}
        ListFooterComponent={<View style={{ height: 50 }} />}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  mainContainer: { 
    flex: 1, 
    backgroundColor: '#000' 
  },
  backgroundImage: {
    ...StyleSheet.absoluteFillObject,
    width: '100%',
    height: '100%',
    opacity: 0.3,
    // Isso aqui no ADS é o segredo: a imagem não estica o conteúdo
    position: 'absolute', 
  },
  header: { 
    paddingTop: 60, 
    paddingHorizontal: 20, 
    flexDirection: 'row', 
    alignItems: 'center',
    zIndex: 10 // Garante que o cabeçalho fique por cima
  },
  backBtn: { 
    width: 35, 
    height: 35, 
    justifyContent: 'center', 
    alignItems: 'center', 
    backgroundColor: 'rgba(255,255,255,0.1)', 
    borderRadius: 20, 
    marginRight: 15 
  },
  headerTitle: { color: '#fff', fontSize: 24, fontWeight: 'bold' },
  listContainer: { 
    paddingHorizontal: 15, 
    paddingTop: 20 
  },
  gridCard: {
    flex: 1,
    maxWidth: cardWidth,
    height: 240,
    margin: 8,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#111',
    borderWidth: 1,
    borderColor: '#333',
  },
  gridImage: { width: '100%', height: '100%', resizeMode: 'cover' },
  cardOverlay: {
    position: 'absolute',
    bottom: 0,
    width: '100%',
    padding: 10,
    backgroundColor: 'rgba(0,0,0,0.85)',
  },
  gridTitle: { color: '#fff', fontSize: 11, fontWeight: 'bold', textAlign: 'center' }
});