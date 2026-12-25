import * as SecureStore from 'expo-secure-store';

export const MAX_INTENTOS = 5;

type RegistroPin = { pin: string; fallos: number };

export type ResultadoPin =
  | { estado: 'correcto' }
  | { estado: 'incorrecto'; restantes: number }
  | { estado: 'agotado' };

// SecureStore cifra el valor; cada cuenta tiene su propio PIN en este celular
const clave = (usuarioId: string) => `pin_${usuarioId}`;

async function leer(usuarioId: string): Promise<RegistroPin | null> {
  const valor = await SecureStore.getItemAsync(clave(usuarioId));
  return valor ? (JSON.parse(valor) as RegistroPin) : null;
}

async function escribir(usuarioId: string, registro: RegistroPin) {
  await SecureStore.setItemAsync(clave(usuarioId), JSON.stringify(registro));
}

export async function existePin(usuarioId: string) {
  return (await leer(usuarioId)) !== null;
}

export async function guardarPin(usuarioId: string, pin: string) {
  await escribir(usuarioId, { pin, fallos: 0 });
}

export async function borrarPin(usuarioId: string) {
  await SecureStore.deleteItemAsync(clave(usuarioId));
}

export async function intentosAgotados(usuarioId: string) {
  const registro = await leer(usuarioId);
  return registro !== null && registro.fallos >= MAX_INTENTOS;
}

export async function reiniciarIntentos(usuarioId: string) {
  const registro = await leer(usuarioId);
  if (registro && registro.fallos > 0) {
    await escribir(usuarioId, { ...registro, fallos: 0 });
  }
}

export async function comprobarPin(usuarioId: string, pin: string): Promise<ResultadoPin> {
  const registro = await leer(usuarioId);
  if (!registro || registro.fallos >= MAX_INTENTOS) {
    return { estado: 'agotado' };
  }
  if (registro.pin === pin) {
    await reiniciarIntentos(usuarioId);
    return { estado: 'correcto' };
  }
  // Se guarda en el celular para que cerrar la app no reinicie el conteo
  const fallos = registro.fallos + 1;
  await escribir(usuarioId, { ...registro, fallos });
  return fallos >= MAX_INTENTOS
    ? { estado: 'agotado' }
    : { estado: 'incorrecto', restantes: MAX_INTENTOS - fallos };
}
