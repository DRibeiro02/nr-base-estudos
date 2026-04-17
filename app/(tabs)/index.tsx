import React, { useEffect, useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View, FlatList, Image, ScrollView, TouchableOpacity, ImageBackground, Dimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { supabase } from '../../src/lib/supabase';
import { useRouter } from 'expo-router';

const { height: screenHeight } = Dimensions.get('window');

export default function Dashboard() {
  const [categories, setCategories] = useState<any[]>([]);
  const [userName, setUserName] = useState('');
  const [isAdmin, setIsAdmin] = useState(false); // Estado para controle de Admin
  const router = useRouter();

  useEffect(() => {
    fetchData();
    getUserName();
  }, []);

  async function getUserName() {
    const { data: { user } } = await supabase.auth.getUser();
    if (user?.user_metadata?.full_name) {
      setUserName(user.user_metadata.full_name.split(' ')[0]);
    }
  }

  async function fetchData() {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    // 1. Checamos se o usuário é Admin primeiro
    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single();
    
    const userIsAdmin = profile?.role === 'admin';
    setIsAdmin(userIsAdmin);

    // 2. Buscamos as categorias e documentos
    const { data: categoriesData } = await supabase
  .from('categories')
  .select(`
    id, 
    title, 
    documents (
      id, 
      title, 
      thumbnail_url,
      created_at
    )
  `)
  .order('display_order', { ascending: true }) // Ordena as fileiras (Novos Estudos, Dicas, etc)
  .order('created_at', { foreignTable: 'documents', ascending: false });

    // 3. Buscamos os acessos
    const { data: accessData } = await supabase
      .from('user_access')
      .select('document_id')
      .eq('user_id', user.id);

    if (categoriesData) {
      const myOwnedDocs = accessData?.map(a => a.document_id) || [];

      const finalData = categoriesData.map((cat: any) => ({
        ...cat,
        documents: cat.documents?.map((doc: any) => ({
          ...doc,
          // LÓGICA DE BLOQUEIO: Se for admin, sempre false. Se não, checa a compra.
          is_locked: userIsAdmin ? false : !myOwnedDocs.includes(doc.id)
        }))
      }));

      setCategories(finalData);
    }
  }

  const renderStudyCard = ({ item }: any) => (
    <TouchableOpacity 
      style={styles.card}
      onPress={() => router.push(`/details/${item.id}` as any)}
      activeOpacity={0.9}
    >
      <View style={{ flex: 1 }}>
        <Image source={{ uri: item.thumbnail_url }} style={styles.cardImage} />
        
        <View style={styles.cardTextContainer}>
           <Text style={styles.cardTitle} numberOfLines={1}>{item.title}</Text>
        </View>

        {/* CADEADO: Só aparece se estiver trancado */}
        {item.is_locked && (
          <>
            <View style={styles.lockedOverlay} />
            <View style={styles.lockIconContainer}>
              <Ionicons name="lock-closed-outline" size={32} color="#f5c20d" />
            </View>
          </>
        )}
      </View>
    </TouchableOpacity>
  );

  return (
    <ImageBackground 
      source={require('../../assets/images/fundo.png')} 
      style={[styles.container, { height: screenHeight }]}
      imageStyle={{ resizeMode: 'cover', top: 0 }}
    >
      <LinearGradient
        colors={['rgba(0,0,0,0.6)', 'rgba(0,0,0,0.2)', 'rgba(0,0,0,0.9)']}
        style={StyleSheet.absoluteFill}
      />

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: 60 }}>
        <View style={styles.hero}>
          <Text style={styles.greeting}>
            Olá, <Text style={styles.userNameRed}>{userName || 'Estudante'}!</Text>
          </Text>
          <Text style={styles.heroTitle}>NR Base de Estudos</Text>
          <View style={styles.badge}>
            <Text style={styles.badgeText}>CONTEÚDO PREMIUM</Text>
          </View>
        </View>

        <View style={styles.content}>
          {categories.map((category) => (
            <View key={category.id} style={styles.section}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>{category.title}</Text>
                
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  {/* BOTÃO EDITAR: Aparece apenas para Admin ao lado do Ver Tudo */}
                  {isAdmin && (
                    <TouchableOpacity 
                      style={{ marginRight: 15 }}
                      onPress={() => router.push({
                        pathname: '/admin/manage-category',
                        params: { id: category.id, title: category.title }
                      } as any)}
                    >
                      <Text style={[styles.seeMore, { color: '#FFD700' }]}>Editar</Text> 
                    </TouchableOpacity>
                  )}

                  <TouchableOpacity 
                    onPress={() => router.push({
                      pathname: '/category/[id]',
                      params: { id: category.id, title: category.title }
                    } as any)}
                  >
                    <Text style={styles.seeMore}>Ver tudo</Text>
                  </TouchableOpacity>
                </View>
              </View>
              
              <FlatList
                data={category.documents?.slice(0, 6)} 
                renderItem={renderStudyCard}
                keyExtractor={(item) => item.id.toString()}
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ paddingLeft: 25, paddingRight: 20 }}
                snapToAlignment="start"
                decelerationRate="fast"
                snapToInterval={185}
              />
            </View>
          ))}
        </View>
        <View style={{ height: 120 }} />
      </ScrollView>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  hero: { paddingHorizontal: 25, marginBottom: 30 },
  greeting: { 
    color: '#fff', 
    fontSize: 18, 
    fontWeight: 'bold',
    textShadowColor: 'rgba(0, 0, 0, 0.9)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 3
  },
  userNameRed: {
    color: '#FF3131', 
    fontWeight: '900',
    textShadowColor: 'rgba(0, 0, 0, 0.87)', 
    textShadowRadius: 10
  },
  heroTitle: { 
    color: '#fff', 
    fontSize: 40, 
    fontWeight: '900', 
    marginTop: 5,
    lineHeight: 45,
    textShadowColor: 'rgba(0, 0, 0, 0.8)',
    textShadowRadius: 15
  },
  badge: { backgroundColor: 'rgba(255,255,255,0.2)', paddingHorizontal: 12, paddingVertical: 4, borderRadius: 5, alignSelf: 'flex-start', marginTop: 15, borderWidth: 1, borderColor: 'rgba(255,255,255,0.3)' },
  badgeText: { color: '#fff', fontSize: 10, fontWeight: 'bold' },

  content: { flex: 1 },
  section: { marginBottom: 35 },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 25, marginBottom: 15 },
  sectionTitle: { color: '#fff', fontSize: 24, fontWeight: 'bold', textShadowColor: '#000', textShadowRadius: 5 },
  seeMore: { 
    color: '#FF3131', 
    fontSize: 13, 
    fontWeight: 'bold',
    textShadowColor: '#000',
    textShadowRadius: 5
  },

  card: {
    width: 170,
    height: 250,
    marginRight: 15,
    borderRadius: 18,
    backgroundColor: '#1a1a1a', 
    overflow: 'hidden',
    elevation: 10,
    borderWidth: 1,
    borderColor: 'rgba(184, 134, 11, 0.5)', 
  },
  cardImage: { 
    width: '100%', 
    height: '100%', 
    resizeMode: 'cover',
  },
  cardTextContainer: { 
    position: 'absolute', 
    bottom: 0,
    width: '100%',
    height: '25%', 
    justifyContent: 'center', 
    alignItems: 'center',
    paddingHorizontal: 8,
    backgroundColor: 'rgba(20, 20, 20, 0.85)', 
  },
  cardTitle: { 
    color: '#fff', 
    fontSize: 12, 
    fontWeight: 'bold', 
    textAlign: 'center',
    textShadowColor: '#000',
    textShadowRadius: 5,
  },
  lockedOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(40, 40, 40, 0.8)', 
    borderRadius: 18,
  },
  lockIconContainer: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
  },
});