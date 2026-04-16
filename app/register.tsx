import React, { useState } from 'react';
import { StyleSheet, Text, View, TextInput, TouchableOpacity, Alert, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { supabase } from '../src/lib/supabase';
import { useRouter } from 'expo-router';

export default function Register() {
  const [name, setName] = useState(''); // 1. Adicionado State do Nome
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  async function handleSignUp() {
    if (!name || !email || !password) {
      Alert.alert('Erro', 'Preencha todos os campos!');
      return;
    }

    if (password !== confirmPassword) {
      Alert.alert('Erro', 'As senhas não coincidem!');
      return;
    }

    setLoading(true);
    
    // 2. Enviando o nome para os metadados do usuário no Supabase
    const { error } = await supabase.auth.signUp({ 
      email, 
      password,
      options: {
        data: {
          full_name: name, // Isso salva o nome na coluna raw_user_meta_data
        }
      }
    });

    if (error) {
      Alert.alert('Erro no cadastro', error.message);
    } else {
      Alert.alert('Sucesso!', 'Conta criada! Agora você já pode fazer login.');
      router.replace('/login');
    }
    setLoading(false);
  }

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Text style={styles.backText}>← Voltar</Text>
        </TouchableOpacity>

        <Text style={styles.title}>Criar Conta</Text>
        <Text style={styles.subtitle}>Preencha os dados para acessar seus estudos.</Text>

        {/* 3. Novo Campo: Nome Completo */}
        <TextInput
          style={styles.input}
          placeholder="Nome Completo"
          placeholderTextColor="#737373"
          value={name}
          onChangeText={setName}
        />

        <TextInput
          style={styles.input}
          placeholder="E-mail"
          placeholderTextColor="#737373"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          keyboardType="email-address"
        />

        <TextInput
          style={styles.input}
          placeholder="Senha"
          placeholderTextColor="#737373"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
        />

        <TextInput
          style={styles.input}
          placeholder="Confirmar Senha"
          placeholderTextColor="#737373"
          value={confirmPassword}
          onChangeText={setConfirmPassword}
          secureTextEntry
        />

        <TouchableOpacity style={styles.button} onPress={handleSignUp} disabled={loading}>
          <Text style={styles.buttonText}>{loading ? 'Processando...' : 'Finalizar Cadastro'}</Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { 
    flex: 1, 
    backgroundColor: '#000' 
  },
  content: { 
    padding: 30, 
    paddingTop: 60 
  },
  backButton: { 
    marginBottom: 30 
  },
  backText: { 
    color: '#fff', // Branco fica mais elegante que vermelho no "voltar"
    fontSize: 16, 
    opacity: 0.8
  },
  title: { 
    color: '#fff', 
    fontSize: 34, 
    fontWeight: 'bold', 
    marginBottom: 10 
  },
  subtitle: { 
    color: '#a3a3a3', 
    fontSize: 16, 
    marginBottom: 40,
    lineHeight: 22 
  },
  input: { 
    backgroundColor: '#171717', // Cinza quase preto para profundidade
    color: '#fff', 
    padding: 18, 
    borderRadius: 10, 
    marginBottom: 16,
    fontSize: 16,
    borderWidth: 1,
    borderColor: '#262626' // Bordas sutis
  },
  button: { 
    backgroundColor: '#E50914', 
    padding: 18, 
    borderRadius: 10, 
    alignItems: 'center', 
    marginTop: 20,
    // Efeito de sombra leve para o botão saltar
    shadowColor: '#E50914',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 5
  },
  buttonText: { 
    color: '#fff', 
    fontSize: 18, 
    fontWeight: 'bold' 
  },
});