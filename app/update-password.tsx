import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, Alert } from 'react-native';
import { supabase } from '../src/lib/supabase';
import { useRouter } from 'expo-router';
import { Stack } from 'expo-router';

export default function UpdatePassword() {
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  async function handleUpdate() {
    if (password.length < 6) {
      Alert.alert("Erro", "A senha precisa de pelo menos 6 caracteres.");
      return;
    }

    setLoading(true);
    const { error } = await supabase.auth.updateUser({ password });

    if (error) {
      Alert.alert("Erro", error.message);
    } else {
      alert("Senha atualizada com sucesso!");
      router.replace('/(tabs)'); // Volta para o app logado
    }
    setLoading(false);
  }

  return (
    <View style={styles.container}>
    <Stack.Screen options={{ headerShown: false }} />
      <Text style={styles.title}>Nova Senha</Text>
      <Text style={styles.subtitle}>Digite sua nova senha abaixo para recuperar o acesso.</Text>

      <TextInput
        style={styles.input}
        placeholder="Nova Senha"
        placeholderTextColor="#737373"
        secureTextEntry
        value={password}
        onChangeText={setPassword}
      />

      <TouchableOpacity style={styles.button} onPress={handleUpdate} disabled={loading}>
        <Text style={styles.buttonText}>{loading ? 'Salvando...' : 'Atualizar Senha'}</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000', padding: 30, justifyContent: 'center' },
  title: { color: '#fff', fontSize: 32, fontWeight: 'bold', marginBottom: 10 },
  subtitle: { color: '#a3a3a3', fontSize: 16, marginBottom: 30 },
  input: { backgroundColor: '#171717', color: '#fff', padding: 18, borderRadius: 10, marginBottom: 20, borderWidth: 1, borderColor: '#262626' },
  button: { backgroundColor: '#E50914', padding: 18, borderRadius: 10, alignItems: 'center' },
  buttonText: { color: '#fff', fontSize: 18, fontWeight: 'bold' }
});