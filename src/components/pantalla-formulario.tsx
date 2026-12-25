import type { ReactNode } from 'react';
import { KeyboardAvoidingView, ScrollView, StyleSheet, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

type Props = {
  titulo: string;
  error?: string;
  children: ReactNode;
};

export function PantallaFormulario({ titulo, error, children }: Props) {
  const insets = useSafeAreaInsets();

  return (
    <KeyboardAvoidingView behavior="padding" style={styles.pantalla}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[
          styles.contenido,
          { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 24 },
        ]}
      >
        <Text accessibilityRole="header" style={styles.titulo}>
          {titulo}
        </Text>
        {error && (
          <Text accessibilityLiveRegion="polite" style={styles.error}>
            {error}
          </Text>
        )}
        {children}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  pantalla: {
    flex: 1,
    backgroundColor: '#fff',
  },
  contenido: {
    flexGrow: 1,
    justifyContent: 'center',
    gap: 16,
    paddingHorizontal: 24,
  },
  titulo: {
    marginBottom: 8,
    fontSize: 28,
    fontWeight: '600',
    textAlign: 'center',
    color: '#111827',
  },
  error: {
    padding: 12,
    borderRadius: 8,
    fontSize: 14,
    color: '#991B1B',
    backgroundColor: '#FEE2E2',
  },
});
