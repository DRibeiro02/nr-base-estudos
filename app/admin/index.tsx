import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Stack } from 'expo-router';

export default function AdminDashboard() {
  const router = useRouter();

  const menuItems = [
    { title: 'Novo Livro/PDF', icon: 'book', route: '/admin/add-book' },
    { title: 'Gerenciar Categorias', icon: 'list', route: '/admin/categories' },
    // 🚀 NOVO BOTÃO ADICIONADO AQUI
    { title: 'Editar Livro', icon: 'library', route: '/admin/edit-books-list' },
    { title: 'Criar Pacote (Combo)', icon: 'gift', route: '/admin/packages' },
  ];

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />

      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Painel do Admin</Text>
      </View>

      <ScrollView contentContainerStyle={styles.menuGrid}>
        {menuItems.map((item, index) => (
          <TouchableOpacity 
            key={index} 
            style={styles.menuCard}
            onPress={() => router.push(item.route as any)}
          >
            <Ionicons name={item.icon as any} size={32} color="#FF0000" />
            <Text style={styles.menuText}>{item.title}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000', paddingTop: 60 },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, marginBottom: 30 },
  headerTitle: { color: '#fff', fontSize: 22, fontWeight: 'bold', marginLeft: 15 },
  menuGrid: { paddingHorizontal: 20, flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  menuCard: { 
    width: '47%', // Mantém 2 itens por linha
    backgroundColor: '#1a1a1a', 
    padding: 20, 
    borderRadius: 15, 
    alignItems: 'center', 
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#333'
  },
  menuText: { color: '#fff', marginTop: 10, fontWeight: 'bold', textAlign: 'center' }
});