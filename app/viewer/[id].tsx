import { useLocalSearchParams, Stack } from 'expo-router';
import { View, StyleSheet, ActivityIndicator, Text, Dimensions, Platform } from 'react-native';
import { useState } from 'react';
// IMPORTANTE: Ajuste o caminho abaixo para onde você criou os arquivos no Passo 1 e 2
import PdfReader from '../../src/components/PdfReader'; 

export default function PDFViewer() {
  const { path, title } = useLocalSearchParams();
  const [loading, setLoading] = useState(true);
  
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);

  const pdfUrl = path as string;

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ 
        headerTitle: (title as string) || 'Leitura',
        headerShown: true,
        headerStyle: { backgroundColor: '#000' },
        headerTintColor: '#fff'
      }} />

      {!path ? (
        <View style={styles.center}>
          <Text style={{color: '#fff'}}>Caminho do arquivo inválido.</Text>
        </View>
      ) : (
        <View style={{ flex: 1 }}>
          
          {/* O Expo escolhe o .web ou .native automaticamente! */}
          <PdfReader 
            url={pdfUrl}
            style={styles.pdf}
            onLoad={() => setLoading(false)} // Usado pelo iframe (Web)
            onLoadComplete={(numberOfPages: number) => { // Usado pelo nativo (Celular)
              setTotalPages(numberOfPages);
              setLoading(false);
            }}
            onPageChanged={(page: number) => setCurrentPage(page)} // Nativo
            onError={(error: any) => { // Nativo
              console.log("Erro no PDF:", error);
              setLoading(false);
            }}
          />

          {/* Rodapé com Contador (Só aparece no celular onde totalPages é calculado) */}
          {!loading && totalPages > 0 && Platform.OS !== 'web' && (
            <View style={styles.footer}>
              <Text style={styles.pageText}>
                {currentPage} de {totalPages}
              </Text>
            </View>
          )}

          {/* Loading Flutuante */}
          {loading && (
            <View style={[styles.center, StyleSheet.absoluteFill, { backgroundColor: '#000' }]}>
              <ActivityIndicator size="large" color="#E50914" />
            </View>
          )}

        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  pdf: {
    flex: 1,
    width: Dimensions.get('window').width,
    height: Dimensions.get('window').height,
    backgroundColor: '#000'
  },
  footer: {
    position: 'absolute',
    bottom: 20,
    alignSelf: 'center',
    backgroundColor: 'rgba(30, 30, 30, 0.9)',
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#333'
  },
  pageText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 14
  }
});