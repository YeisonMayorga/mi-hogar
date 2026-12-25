import { router, useNavigation } from 'expo-router';

// Cierra la pantalla actual una sola vez, aunque se toque el botón varias veces
export function useVolver() {
  const navegacion = useNavigation();
  return () => {
    // Si ya no está al frente, se está cerrando o la app se bloqueó
    if (!navegacion.isFocused()) return;
    if (router.canGoBack()) router.back();
    else router.replace('/');
  };
}
