import { StyleSheet } from 'react-native';

export const colores = {
  fondo: '#F4F6FB',
  superficie: '#FFFFFF',
  tinta: '#0B1B3F',
  texto: '#0F1B33',
  textoSuave: '#55617A',
  borde: '#E3E8F2',
  bordeCampo: '#8390A8',
  primario: '#1D4ED8',
  primarioSuave: '#E6EDFD',
  primarioCarril: '#D5E0FB',
  primarioMedio: '#A9C1F8',
  neutro: '#DDE4F1',
  dorado: '#F0C674',
  doradoSuave: '#FBF1DC',
  positivo: '#0B7048',
  positivoSuave: '#E1F4EC',
  negativo: '#B8232F',
  negativoSuave: '#FCE8E9',
  // Sobre los fondos oscuros
  claro: '#FFFFFF',
  claroSuave: '#C9D6F5',
  velo: 'rgba(255, 255, 255, 0.12)',
  // Oscurece la pantalla detrás de una ventana
  telon: 'rgba(11, 27, 63, 0.6)',
};

// Orden fijo, comprobado para personas con daltonismo
export const coloresGrafica = ['#2563EB', '#0F9D76', '#E0A030'] as const;

export const degradados = {
  noche: ['#0B1B3F', '#132C68', '#1D4ED8'],
  boton: ['#2F66F0', '#1D4ED8', '#1A3FB0'],
  peligro: ['#CC2F3B', '#B8232F', '#9C1B26'],
} as const;

// Cada grosor es un archivo distinto, por eso no se usa fontWeight
export const fuentes = {
  normal: 'Manrope_400Regular',
  media: 'Manrope_500Medium',
  seminegrita: 'Manrope_600SemiBold',
  negrita: 'Manrope_700Bold',
  titular: 'Manrope_800ExtraBold',
};

export const radios = { campo: 14, tarjeta: 22, hoja: 32, pildora: 999 };

export const sombras = {
  tarjeta: '0px 8px 24px rgba(15, 35, 85, 0.07)',
  boton: '0px 8px 18px rgba(29, 78, 216, 0.28)',
  peligro: '0px 8px 18px rgba(184, 35, 47, 0.24)',
  barra: '0px -6px 24px rgba(15, 35, 85, 0.08)',
};

export const ANCHO_MAXIMO = 720;

export type Tono = 'normal' | 'positivo' | 'negativo';

export const estilosTono = StyleSheet.create({
  normal: { color: colores.texto },
  positivo: { color: colores.positivo },
  negativo: { color: colores.negativo },
});
