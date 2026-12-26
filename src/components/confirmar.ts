import type { NombreIcono } from '@/components/icono';

export type DatosDialogo = {
  titulo: string;
  detalle: string;
  icono: NombreIcono;
  peligro: boolean;
  accion: string;
  // Sin esto solo informa y tiene un único botón
  alConfirmar?: () => Promise<unknown>;
};

let actual: DatosDialogo | null = null;
const oyentes = new Set<() => void>();

function mostrar(dialogo: DatosDialogo | null) {
  actual = dialogo;
  oyentes.forEach((avisarCambio) => avisarCambio());
}

export const dialogoActual = () => actual;

export function alCambiarDialogo(oyente: () => void) {
  oyentes.add(oyente);
  return () => {
    oyentes.delete(oyente);
  };
}

export const cerrarDialogo = () => mostrar(null);

type Estilo = { icono?: NombreIcono; peligro?: boolean };

// Pregunta antes de hacer algo. La ventana la dibuja <Dialogo />, en src/app/_layout.tsx
export function confirmar(
  titulo: string,
  detalle: string,
  accion: string,
  alConfirmar: () => Promise<unknown>,
  { icono = 'delete-outline', peligro = true }: Estilo = {},
) {
  mostrar({ titulo, detalle, accion, alConfirmar, icono, peligro });
}

export function avisar(titulo: string, detalle: string, icono: NombreIcono = 'error-outline') {
  mostrar({ titulo, detalle, accion: 'Entendido', icono, peligro: false });
}
