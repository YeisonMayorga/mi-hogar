import type { Session } from '@supabase/supabase-js';
import { createContext, use, useEffect, useState, type ReactNode } from 'react';

import { supabase } from '@/lib/supabase';

type EstadoSesion = {
  sesion: Session | null;
  cargando: boolean;
};

const SesionContext = createContext<EstadoSesion | null>(null);

export function SesionProvider({ children }: { children: ReactNode }) {
  const [estado, setEstado] = useState<EstadoSesion>({ sesion: null, cargando: true });

  useEffect(() => {
    // Al suscribirse, Supabase avisa primero con la sesión guardada (INITIAL_SESSION)
    const { data } = supabase.auth.onAuthStateChange((_evento, sesion) => {
      setEstado({ sesion, cargando: false });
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
