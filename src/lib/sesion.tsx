import { createContext, use, useState, type ReactNode } from 'react';

type Sesion = {
  activa: boolean;
  entrar: () => void;
  salir: () => void;
};

const SesionContext = createContext<Sesion | null>(null);

// Provisional: el estado vive en memoria hasta conectar la sesión de Supabase
export function SesionProvider({ children }: { children: ReactNode }) {
  const [activa, setActiva] = useState(false);

  return (
    <SesionContext
      value={{
        activa,
        entrar: () => setActiva(true),
        salir: () => setActiva(false),
      }}
    >
      {children}
    </SesionContext>
  );
}

export function useSesion() {
  const sesion = use(SesionContext);
  if (!sesion) {
    throw new Error('useSesion debe usarse dentro de SesionProvider');
  }
  return sesion;
}
