import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

// Respuesta táctil suave. Android la omite si el usuario la tiene desactivada.
export function vibrar() {
  const vibracion =
    Platform.OS === 'android'
      ? Haptics.performAndroidHapticsAsync(Haptics.AndroidHaptics.Context_Click)
      : Haptics.selectionAsync();
  vibracion.catch(() => {});
}
