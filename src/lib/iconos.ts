import type { NombreIcono } from '@/components/icono';
import type { TipoActivo } from '@/lib/tipos';

const ICONO_CATEGORIA: Record<string, NombreIcono> = {
  Salario: 'payments',
  Negocio: 'storefront',
  Regalo: 'card-giftcard',
  Hogar: 'groups',
  Mercado: 'shopping-cart',
  Transporte: 'directions-bus',
  Arriendo: 'home',
  Servicios: 'receipt-long',
  Salud: 'favorite',
  Educación: 'school',
  Ocio: 'movie',
  Ropa: 'checkroom',
};

export const iconoDeCategoria = (categoria: string) => ICONO_CATEGORIA[categoria] ?? 'category';

export const ICONO_ACTIVO: Record<TipoActivo, NombreIcono> = {
  EFECTIVO: 'payments',
  CUENTA: 'account-balance',
  INVERSION: 'trending-up',
  VEHICULO: 'directions-car',
  INMUEBLE: 'home-work',
  OTRO: 'category',
};
