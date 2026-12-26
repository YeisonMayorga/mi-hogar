import { createContext, use, useEffect, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';

import { pedirHuella } from '@/lib/huella';
import {
  borrarPin,
  comprobarPin,
  existePin,
  guardarPin,
  intentosAgotados,
  reiniciarIntentos,
  type ResultadoPin,
} from '@/lib/pin';
import { cerrarSesion, useSesion } from '@/lib/sesion';

const ESPERA_MS = 15 * 60_000;

type Estado = { listo: boolean; tienePin: boolean; bloqueada: boolean };

type Bloqueo = {
  cargando: boolean;
  tienePin: boolean;
  bloqueada: boolean;
  desbloquearConPin: (pin: string) => Promise<ResultadoPin>;
  desbloquearConHuella: () => Promise<void>;
  activarPin: (pin: string) => Promise<void>;
  quitarPin: () => Promise<void>;
  olvidarPin: () => Promise<void>;
};

const INICIAL: Estado = { listo: false, tienePin: false, bloqueada: false };

const BloqueoContext = createContext<Bloqueo | null>(null);

async function prepararPin(usuarioId: string, conCredenciales: boolean) {
  try {
    if (conCredenciales) {
      // Escribir la contraseña ya demuestra quién es: no se pide el PIN
      if (await intentosAgotados(usuarioId)) {
        await borrarPin(usuarioId);
      }
      await reiniciarIntentos(usuarioId);
    }
    return await existePin(usuarioId);
  } catch {
    // Si no se puede leer el PIN, se bloquea; "Olvidé mi PIN" permite salir
    return true;
  }
}

export function BloqueoProvider({ children }: { children: ReactNode }) {
  const { sesion, conCredenciales } = useSesion();
  const usuarioId = sesion?.user.id;
  const [estado, setEstado] = useState<Estado>(INICIAL);

  useEffect(() => {
    if (!usuarioId) return;
    let vigente = true;
    prepararPin(usuarioId, conCredenciales).then((tienePin) => {
      if (vigente) {
        setEstado({ listo: true, tienePin, bloqueada: tienePin && !conCredenciales });
      }
    });
    return () => {
      vigente = false;
      setEstado(INICIAL);
    };
  }, [usuarioId, conCredenciales]);

  useEffect(() => {
    if (!estado.tienePin) return;
    let ocultaDesde: number | null = null;
    const suscripcion = AppState.addEventListener('change', (appState) => {
      if (appState === 'background') {
        ocultaDesde = Date.now();
      } else if (appState === 'active' && ocultaDesde !== null) {
        const transcurrido = Date.now() - ocultaDesde;
        ocultaDesde = null;
        // Un tiempo negativo indica que cambiaron la hora del celular
        if (transcurrido > ESPERA_MS || transcurrido < 0) {
          setEstado((previo) => ({ ...previo, bloqueada: true }));
        }
      }
    });
    return () => suscripcion.remove();
  }, [estado.tienePin]);

  function idActual() {
    if (!usuarioId) {
      throw new Error('No hay una sesión activa');
    }
    return usuarioId;
  }

  const desbloquear = () => setEstado((previo) => ({ ...previo, bloqueada: false }));

  async function olvidarPin() {
    const id = idActual();
    // Primero la sesión: así la app nunca queda abierta y sin PIN
    await cerrarSesion();
    await borrarPin(id);
  }

  const valor: Bloqueo = {
    cargando: !!usuarioId && !estado.listo,
    tienePin: estado.tienePin,
    bloqueada: estado.bloqueada,
    olvidarPin,
    async desbloquearConPin(pin) {
      const resultado = await comprobarPin(idActual(), pin);
      if (resultado.estado === 'correcto') {
        desbloquear();
      } else if (resultado.estado === 'agotado') {
        await olvidarPin();
      }
      return resultado;
    },
    async desbloquearConHuella() {
      const id = idActual();
      if (await intentosAgotados(id)) {
        await olvidarPin();
      } else if (await pedirHuella()) {
        await reiniciarIntentos(id);
        desbloquear();
      }
    },
    async activarPin(pin) {
      await guardarPin(idActual(), pin);
      setEstado((previo) => ({ ...previo, tienePin: true }));
    },
    async quitarPin() {
      await borrarPin(idActual());
      setEstado((previo) => ({ ...previo, tienePin: false }));
    },
  };

  return <BloqueoContext value={valor}>{children}</BloqueoContext>;
}

export function useBloqueo() {
  const bloqueo = use(BloqueoContext);
  if (!bloqueo) {
    throw new Error('useBloqueo debe usarse dentro de BloqueoProvider');
  }
  return bloqueo;
}
