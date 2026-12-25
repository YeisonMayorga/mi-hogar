import { Pressable, StyleSheet, Text } from 'react-native';

type Props = {
  titulo: string;
  onPress: () => void;
};

export function BotonTexto({ titulo, onPress }: Props) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={styles.boton}>
      <Text style={styles.texto}>{titulo}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  boton: {
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  texto: {
    fontSize: 16,
    color: '#1D4ED8',
  },
});
