import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image, ActivityIndicator } from 'react-native';
import { supabase } from '../../src/lib/supabase'; 
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

export default function ProfileScreen() {
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [userData, setUserData] = useState<any>(null);
  const router = useRouter();

  useEffect(() => {
    getProfile();
  }, []);

  async function getProfile() {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      
      if (user) {
        setUserData(user);

        // Busca o papel (role) na tabela profiles que criamos via SQL
        const { data: profile, error } = await supabase
          .from('profiles')
          .select('role')
          .eq('id', user.id)
          .single();

        if (profile?.role === 'admin') {
          setIsAdmin(true);
        }
      }
    } catch (error) {
      console.error('Erro ao carregar perfil:', error);
    } finally {
      setLoading(false);
    }
  }

  async function handleSignOut() {
    await supabase.auth.signOut();
    router.replace('/login');
  }

  if (loading) {
    return (
      <View style={[styles.container, { justifyContent: 'center' }]}>
        <ActivityIndicator size="large" color="#FF0000" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Cabeçalho do Perfil */}
      <View style={styles.header}>
        <View style={styles.avatarContainer}>
          <Text style={styles.avatarText}>
            {userData?.user_metadata?.full_name?.charAt(0) || 'U'}
          </Text>
        </View>
        <Text style={styles.userName}>{userData?.user_metadata?.full_name || 'Usuário'}</Text>
        <Text style={styles.userEmail}>{userData?.email}</Text>
      </View>

      <View style={styles.menuContainer}>
        {/* BOTÃO DO ADMINISTRADOR - SÓ APARECE SE FOR ADMIN */}
        {isAdmin && (
          <TouchableOpacity 
            style={[styles.menuItem, styles.adminBorder]}
            onPress={() => router.push('/admin' as any)}
          >
            <Ionicons name="shield-checkmark" size={22} color="#FF0000" />
            <Text style={[styles.menuText, { color: '#FF0000' }]}>Painel do Administrador</Text>
            <Ionicons name="chevron-forward" size={20} color="#FF0000" />
          </TouchableOpacity>
        )}

        <TouchableOpacity style={styles.menuItem}>
          <Ionicons name="lock-closed-outline" size={22} color="#fff" />
          <Text style={styles.menuText}>Segurança da Conta</Text>
          <Ionicons name="chevron-forward" size={20} color="#444" />
        </TouchableOpacity>

        <TouchableOpacity style={styles.menuItem} onPress={handleSignOut}>
          <Ionicons name="log-out-outline" size={22} color="#E50914" />
          <Text style={[styles.menuText, { color: '#E50914' }]}>Sair da Conta</Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.versionText}>Versão 1.0.0 • NR Base de Estudos</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000', paddingTop: 80 },
  header: { alignItems: 'center', marginBottom: 40 },
  avatarContainer: { 
    width: 100, 
    height: 100, 
    borderRadius: 50, 
    backgroundColor: '#FF0000', 
    justifyContent: 'center', 
    alignItems: 'center',
    marginBottom: 15
  },
  avatarText: { color: '#fff', fontSize: 40, fontWeight: 'bold' },
  userName: { color: '#fff', fontSize: 24, fontWeight: 'bold' },
  userEmail: { color: '#888', fontSize: 14 },
  
  menuContainer: { paddingHorizontal: 25 },
  menuItem: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    padding: 18, 
    borderRadius: 15, 
    backgroundColor: '#111',
    marginBottom: 12
  },
  adminBorder: {
    borderColor: '#FF0000',
    borderWidth: 1,
    backgroundColor: 'rgba(255, 0, 0, 0.05)'
  },
  menuText: { flex: 1, color: '#fff', marginLeft: 15, fontSize: 16, fontWeight: '600' },
  versionText: { color: '#444', textAlign: 'center', marginTop: 40, fontSize: 12 }
});