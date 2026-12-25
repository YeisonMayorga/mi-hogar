import * as LocalAuthentication from 'expo-local-authentication';

// Solo biometría fuerte: descarta el desbloqueo facial con cámara simple
export async function hayHuella() {
  const nivel = await LocalAuthentication.getEnrolledLevelAsync();
  return nivel === LocalAuthentication.SecurityLevel.BIOMETRIC_STRONG;
}

export async function pedirHuella() {
  const resultado = await LocalAuthentication.authenticateAsync({
    promptMessage: 'Desbloquear Mi Hogar',
    cancelLabel: 'Usar PIN',
    biometricsSecurityLevel: 'strong',
    disableDeviceFallback: true,
  });
  return resultado.success;
}
