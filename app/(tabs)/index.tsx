import React, { useEffect, useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View, FlatList, Image, ScrollView, TouchableOpacity, ImageBackground, Dimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { supabase } from '../../src/lib/supabase';
import { useRouter } from 'expo-router';

const { height: screenHeight } = Dimensions.get('window');

export default function Dashboard() {
  const [categories, setCategories] = useState<any[]>([]);
  const [combos, setCombos] = useState<any[]>([]);
  const [userName, setUserName] = useState('');
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(false);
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
  setLoading(true);
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return;

  try {
    // 1. Check Admin
    const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single();
    const userIsAdmin = profile?.role === 'admin';
    setIsAdmin(userIsAdmin);

    // 2. Busca Acessos Totais
    const { data: individualAccess } = await supabase.from('user_access').select('document_id').eq('user_id', user.id);
    const myIndividualDocs = individualAccess?.map(a => a.document_id) || [];

    const { data: myPackages } = await supabase.from('user_packages').select('package_id').eq('user_id', user.id);
    const myPackageIds = myPackages?.map(p => p.package_id) || [];

    const { data: docsFromPackages } = await supabase
      .from('package_items')
      .select('document_id')
      .in('package_id', myPackageIds);
    const myComboDocs = docsFromPackages?.map(d => d.document_id) || [];

    const allUnlockedDocs = [...new Set([...myIndividualDocs, ...myComboDocs])];

    // 3. Busca Categorias e Documentos (Fileiras Normais)
    // 🚀 BUSCA REPARADA:
    const { data: categoriesData } = await supabase
  .from('categories')
  .select(`
    id, 
    title, 
    documents (
      id, 
      title, 
      thumbnail_url, 
      created_at,
      is_combo_only
    )
  `)
  .order('display_order', { ascending: true }) // Isso ordena as CATEGORIAS
  .order('created_at', { foreignTable: 'documents', ascending: false });

    if (categoriesData) {
      const finalCategories = categoriesData
        .map((cat: any) => {
          // FILTRO: Só deixa nas fileiras o que NÃO for combo_only
          const visibleDocs = (cat.documents || []).filter((doc: any) => !doc.is_combo_only);

          return {
            ...cat,
            documents: visibleDocs.map((doc: any) => ({
              ...doc,
              is_locked: userIsAdmin ? false : !allUnlockedDocs.includes(doc.id)
            }))
          };
        })
        // Opcional: Esconde a categoria se ela ficar vazia após o filtro
        .filter(cat => cat.documents.length > 0); 

      setCategories(finalCategories);
    }

    // 4. Busca os COMBOS
    const { data: packagesData } = await supabase
      .from('packages')
      .select(`
        id, title, price,
        package_items (
          documents (id, title, thumbnail_url, created_at)
        )
      `)
      .order('created_at', { ascending: false });

    if (packagesData) {
      const finalCombos = packagesData.map((pkg: any) => ({
        id: pkg.id,
        title: pkg.title,
        price: pkg.price,
        documents: pkg.package_items?.map((item: any) => ({
          ...item.documents,
          is_locked: userIsAdmin ? false : !myPackageIds.includes(pkg.id) 
        })).filter((d: any) => d.id !== undefined)
      }));
      setCombos(finalCombos);
    }

  } catch (error) {
    console.error("Erro Dashboard:", error);
  } finally {
    setLoading(false);
  }
}

  const renderStudyCard = ({ item }: any) => (
    <TouchableOpacity 
      style={styles.card}
      onPress={() => router.push(`/details/${item.id}` as any)}
      activeOpacity={0.9}
    >
      <View style={{ flex: 1 }}>
        <Image 
          source={{ uri: item.thumbnail_url || 'https://via.placeholder.com/170x250?text=Sem+Capa' }} 
          style={styles.cardImage} 
          onError={(e) => console.log("Erro ao carregar imagem:", e.nativeEvent.error)}
        />
        <View style={styles.cardTextContainer}>
           <Text style={styles.cardTitle} numberOfLines={1}>{item.title}</Text>
        </View>
        {item.is_locked && (
          <View style={styles.lockedContainer}>
            <View style={styles.lockedOverlay} />
            <Ionicons name="lock-closed-outline" size={32} color="#f5c20d" style={styles.lockIcon} />
          </View>
        )}
      </View>
    </TouchableOpacity>
  );

  return (
    <ImageBackground 
      source={require('../../assets/images/fundo.png')} 
      style={[styles.container, { minHeight: screenHeight }]}
    >
      <LinearGradient 
        colors={['rgba(0,0,0,0.8)', 'rgba(0,0,0,0.4)', 'rgba(0,0,0,0.9)']} 
        style={StyleSheet.absoluteFill} 
      />
      
      <ScrollView 
        showsVerticalScrollIndicator={false} 
        contentContainerStyle={{ paddingTop: 60, paddingBottom: 100 }}
      >
        <View style={styles.hero}>
          <Text style={styles.greeting}>
            Olá, <Text style={styles.userNameRed}>{userName}!</Text>
          </Text>
          <Text style={styles.heroTitle}>NR Base de Estudos</Text>
        </View>

        {/* 1. MÓDULOS NORMAIS (CATEGORIAS) */}
        <View style={styles.content}>
          {categories.map((category) => (
            <View key={category.id} style={styles.section}>
              <View style={styles.sectionHeader}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.sectionTitle}>{category.title}</Text>
                </View>
                
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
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

                  <TouchableOpacity onPress={() => router.push({ pathname: '/category/[id]', params: { id: category.id, title: category.title } } as any)}>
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
                contentContainerStyle={{ paddingLeft: 25 }}
                snapToInterval={185}
                decelerationRate="fast"
              />
            </View>
          ))}
        </View>

        {/* 2. SEÇÃO DE COMBOS */}
        {combos.map((combo) => (
          <View key={combo.id} style={styles.section}>
            <View style={styles.sectionHeader}>
              <View style={{ flex: 1 }}>
                <Text style={styles.sectionTitle}>{combo.title}</Text>
                <Text style={{ color: '#FFD700', fontSize: 12, fontWeight: 'bold' }}>
                  LIBERAR TUDO POR: R$ {combo.price}
                </Text>
              </View>
              
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                {isAdmin && (
                  <TouchableOpacity 
                    style={{ marginRight: 15 }}
                    onPress={() => router.push({
                      pathname: '/admin/manage-package',
                      params: { id: combo.id, title: combo.title, price: combo.price }
                    } as any)}
                  >
                    <Text style={[styles.seeMore, { color: '#FFD700' }]}>Editar</Text> 
                  </TouchableOpacity>
                )}

                <TouchableOpacity 
                  onPress={() => router.push(`/package/${combo.id}` as any)}
                  style={styles.buyBadge}
                >
                  <Text style={styles.buyBadgeText}>Adquirir</Text>
                </TouchableOpacity>
              </View>
            </View>
            
            <FlatList
              data={combo.documents}
              renderItem={renderStudyCard}
              keyExtractor={(item) => `combo-${combo.id}-${item.id}`}
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ paddingLeft: 25, paddingRight: 20 }}
            />
          </View>
        ))}

      </ScrollView>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  hero: { paddingHorizontal: 25, marginBottom: 30 },
  greeting: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
  userNameRed: { color: '#FF3131', fontWeight: '900' },
  heroTitle: { color: '#fff', fontSize: 32, fontWeight: '900' },
  content: { flex: 1 },
  section: { marginBottom: 35 },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 25, marginBottom: 15 },
  sectionTitle: { color: '#fff', fontSize: 22, fontWeight: 'bold' },
  seeMore: { color: '#FF3131', fontSize: 13, fontWeight: 'bold' },
  card: { width: 160, height: 230, marginRight: 15, borderRadius: 15, backgroundColor: '#1a1a1a', overflow: 'hidden', borderWidth: 1, borderColor: '#333' },
  cardImage: { width: '100%', height: '100%' },
  cardTextContainer: { position: 'absolute', bottom: 0, width: '100%', padding: 10, backgroundColor: 'rgba(0,0,0,0.8)' },
  cardTitle: { color: '#fff', fontSize: 12, fontWeight: 'bold', textAlign: 'center' },
  lockedContainer: { ...StyleSheet.absoluteFillObject, justifyContent: 'center', alignItems: 'center' },
  lockedOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.6)' },
  lockIcon: { zIndex: 1 },
  badgeCombo: { backgroundColor: '#FFD700', paddingHorizontal: 8, borderRadius: 4, marginTop: 10 },
  badgeComboText: { color: '#000', fontSize: 10, fontWeight: '900' },
  buyBadge: {
    backgroundColor: '#E50914',
    paddingHorizontal: 15,
    paddingVertical: 5,
    borderRadius: 20,
  },
  buyBadgeText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
  },
});