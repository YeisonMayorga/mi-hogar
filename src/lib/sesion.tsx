import type { Session } from '@supabase/supabase-js';
import { createContext, use, useEffect, useState, type ReactNode } from 'react';

import { olvidarDispositivo } from '@/lib/dispositivo';
import { supabase } from '@/lib/supabase';

type EstadoSesion = {
  sesion: Session | null;
  cargando: boolean;
  // true si acaba de escribir su contraseña; false si la sesión estaba guardada
  conCredenciales: boolean;
};

const SesionContext = createContext<EstadoSesion | null>(null);

// Supabase también emite SIGNED_IN al recuperar una sesión guardada, así que el
// evento no basta para saber si la persona escribió su contraseña
let ingresando = false;

export async function conIngreso<T>(accion: () => Promise<T>) {
  ingresando = true;
  try {
    return await accion();
  } finally {
    ingresando = false;
  }
}

// "local" cierra la sesión solo en este celular y funciona sin internet
export async function cerrarSesion() {
  await olvidarDispositivo();
  await supabase.auth.signOut({ scope: 'local' });
}

export function SesionProvider({ children }: { children: ReactNode }) {
  const [estado, setEstado] = useState<EstadoSesion>({
    sesion: null,
    cargando: true,
    conCredenciales: false,
  });

  useEffect(() => {
    // Al suscribirse, Supabase avisa primero con la sesión guardada
    const { data } = supabase.auth.onAuthStateChange((_evento, sesion) => {
      const esIngreso = ingresando;
      setEstado((previo) => {
        const mismaSesion = !!sesion && previo.sesion?.user.id === sesion.user.id;
        return {
          sesion,
          cargando: false,
          conCredenciales: mismaSesion ? previo.conCredenciales : !!sesion && esIngreso,
        };
      });
    });
    return () => data.subscription.unsubscribe();
  }, []);

  return <SesionContext value={estado}>{children}</SesionContext>;
}

export function useSesion() {
  const estado = use(SesionContext);
  if (!estado) {
    throw new Error('useSesion debe usarse dentro de SesionProvider');
  }
  return estado;
}
