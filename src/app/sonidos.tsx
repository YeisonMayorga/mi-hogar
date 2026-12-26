import { useAudioPlayer } from 'expo-audio';
import { useState } from 'react';

import { AvisosDesactivados } from '@/components/avisos-desactivados';
import { Boton } from '@/components/boton';
import { BotonTexto } from '@/components/boton-texto';
import { avisar } from '@/components/confirmar';
import { Opciones } from '@/components/opciones';
import { Pantalla } from '@/components/pantalla';
import { Nota, Tarjeta } from '@/components/tarjeta';
import { useAccion } from '@/lib/consultas';
import { mensajeError } from '@/lib/errores';
import { enviarAvisoDePrueba } from '@/lib/notificaciones';
import {
  guardarSonido,
  nombreDeSonido,
  PREDETERMINADO,
  sonidoElegido,
  SONIDOS,
  type Sonido,
} from '@/lib/sonidos';
import { useVolver } from '@/lib/volver';

const OPCIONES = [PREDETERMINADO, ...(Object.keys(SONIDOS) as (keyof typeof SONIDOS)[])].map(
  (sonido) => ({
    valor: sonido as Sonido,
    texto: nombreDeSonido(sonido as Sonido),
    icono: sonido === PREDETERMINADO ? ('smartphone' as const) : ('music-note' as const),
  }),
);

export default function PantallaSonidos() {
  const volver = useVolver();
  const reproductor = useAudioPlayer(null);
  const [elegido, setElegido] = useState(sonidoElegido);
  // Al guardar se refrescan las consultas, y con ellas se vuelven a programar los avisos
  const guardar = useAccion(async (sonido: Sonido) => guardarSonido(sonido));
  const probar = useAccion((sonido: Sonido) => enviarAvisoDePrueba(sonido));

  function elegir(sonido: Sonido) {
    setElegido(sonido);
    if (sonido === PREDETERMINADO) {
      reproductor.pause();
      return;
    }
    reproductor.replace(SONIDOS[sonido].archivo);
    reproductor.play();
  }

  return (
    <Pantalla>
      <AvisosDesactivados texto="Da permiso para que la app pueda mostrar y hacer sonar los avisos." />
      <Tarjeta titulo="Elige un sonido" icono="music-note">
        <Nota>Toca uno para escucharlo. Suena con el volumen multimedia del celular.</Nota>
        <Opciones opciones={OPCIONES} valor={elegido} onCambio={elegir} />
      </Tarjeta>
      <Boton
        titulo="Guardar"
        icono="check"
        cargando={guardar.isPending || guardar.isSuccess}
        onPress={() => guardar.mutate(elegido, { onSuccess: volver })}
      />
      <BotonTexto
        titulo="Enviarme un aviso de prueba"
        icono="notifications-active"
        onPress={() =>
          probar.mutate(elegido, {
            onError: (error) => avisar('No se pudo enviar el aviso', mensajeError(error)),
          })
        }
      />
      <Nota>El sonido se usa en todos los avisos de la app, solo en este celular.</Nota>
    </Pantalla>
  );
}
