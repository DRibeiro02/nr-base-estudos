import React from 'react';
import { Tabs } from 'expo-router';
import { FontAwesome } from '@expo/vector-icons';

export default function TabLayout() {
  return (
    <Tabs screenOptions={{ 
      tabBarActiveTintColor: '#E50914', // Vermelho Netflix
      tabBarStyle: {
      backgroundColor: '#000',      // Fundo preto
      borderTopWidth: 0,            // Remove a linha cinza do topo se quiser
      height: 70,                   // Aumente para 70, 80 ou 90 conforme o gosto
      paddingBottom: 10,            // Espaço interno embaixo dos nomes
      paddingTop: 10,               // Espaço interno acima dos ícones
    },
      headerShown: false, // Remove a barra superior "Tab One"
    }}>
      <Tabs.Screen
        name="index"
        options={{
          title: 'Início',
          tabBarIcon: ({ color }) => <FontAwesome name="home" size={24} color={color} />,
        }}
      />
      <Tabs.Screen
        name="two"
        options={{
          title: 'Meus Estudos',
          tabBarIcon: ({ color }) => <FontAwesome name="book" size={24} color={color} />,
        }}
      />
      <Tabs.Screen
  name="profile" // Nome do arquivo que vamos criar
  options={{
    title: 'Perfil',
    tabBarIcon: ({ color }) => <FontAwesome name="user" size={24} color={color} />,
  }}
/>
    </Tabs>
    
  );
}