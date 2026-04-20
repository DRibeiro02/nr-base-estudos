import { Tabs } from 'expo-router';
import { FontAwesome } from '@expo/vector-icons';
import { Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context'; // Hook importante

export default function TabLayout() {
  const insets = useSafeAreaInsets(); // Pega as medidas da barra do sistema

  return (
    <Tabs screenOptions={{ 
  tabBarActiveTintColor: '#E50914', 
  tabBarStyle: {
    backgroundColor: '#000',
    borderTopWidth: 0,
    // Aumentamos a base para 80 no Android para caber o texto
    height: Platform.OS === 'ios' ? 90 : 80 + insets.bottom, 
    // O segredo: um padding menor no bottom para o texto subir
    paddingBottom: Platform.OS === 'ios' ? insets.bottom : insets.bottom + 12,
    paddingTop: 8,
  },
  // Garante que o texto tenha um tamanho bom e não suma
  tabBarLabelStyle: {
    fontSize: 12,
    fontWeight: 'bold',
    marginBottom: 5, // Dá uma subidinha extra no texto
  },
  headerShown: false,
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
        name="profile"
        options={{
          title: 'Perfil',
          tabBarIcon: ({ color }) => <FontAwesome name="user" size={24} color={color} />,
        }}
      />
    </Tabs>
  );
}