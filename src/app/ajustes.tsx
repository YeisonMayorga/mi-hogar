import { router } from 'expo-router';

import { BotonSalir } from '@/components/boton-salir';
import { confirmar } from '@/components/confirmar';
import { Fila } from '@/components/fila';
import { Pantalla } from '@/components/pantalla';
import { Nota, Tarjeta } from '@/components/tarjeta';
import { useBloqueo } from '@/lib/bloqueo';
import { useSesion } from '@/lib/sesion';

export default function Ajustes() {
  const { sesion } = useSesion();
  const { tienePin, quitarPin } = useBloqueo();

  return (
    <Pantalla>
      <Tarjeta titulo="Seguridad" icono="shield">
        <Nota>
          {tienePin
            ? 'La app pide PIN o huella al abrirla y después de 1 minuto sin usarla.'
            : 'Crea un PIN para proteger la app en este celular.'}
        </Nota>
        <Fila
          icono="pin"
          titulo={tienePin ? 'Cambiar PIN' : 'Crear PIN'}
          onPress={() => router.push('/pin')}
        />
        {tienePin && (
          <Fila
            icono="lock-open"
            tono="negativo"
            titulo="Quitar PIN"
            onPress={() =>
              confirmar(
                '¿Quitar el PIN?',
                'La app se abrirá sin pedir PIN ni huella.',
                'Quitar',
                quitarPin,
              )
            }
          />
        )}
      </Tarjeta>
      <Tarjeta titulo="Cuenta" icono="person" orden={1}>
        <Nota>{sesion?.user.email}</Nota>
        <BotonSalir />
      </Tarjeta>
    </Pantalla>
  );
}
