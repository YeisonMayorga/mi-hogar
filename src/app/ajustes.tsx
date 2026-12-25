import { router } from 'expo-router';

import { BotonSalir } from '@/components/boton-salir';
import { BotonTexto } from '@/components/boton-texto';
import { confirmar } from '@/components/confirmar';
import { Pantalla } from '@/components/pantalla';
import { Nota, Tarjeta } from '@/components/tarjeta';
import { useBloqueo } from '@/lib/bloqueo';
import { useSesion } from '@/lib/sesion';

export default function Ajustes() {
  const { sesion } = useSesion();
  const { tienePin, quitarPin } = useBloqueo();

  return (
    <Pantalla>
      <Tarjeta titulo="Seguridad">
        <Nota>
          {tienePin
            ? 'La app pide PIN o huella al abrirla y después de 1 minuto sin usarla.'
            : 'Crea un PIN para proteger la app en este celular.'}
        </Nota>
        <BotonTexto
          titulo={tienePin ? 'Cambiar PIN' : 'Crear PIN'}
          onPress={() => router.push('/pin')}
        />
        {tienePin && (
          <BotonTexto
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
      <Tarjeta titulo="Cuenta">
        <Nota>{sesion?.user.email}</Nota>
        <BotonSalir />
      </Tarjeta>
    </Pantalla>
  );
}
