import { router } from 'expo-router';
import { Share } from 'react-native';

import { Boton } from '@/components/boton';
import { BotonTexto } from '@/components/boton-texto';
import { Consulta } from '@/components/consulta';
import { Fila } from '@/components/fila';
import { Pantalla } from '@/components/pantalla';
import { Dato, Nota, Tarjeta } from '@/components/tarjeta';
import { useHogar, usePerfiles, useUsuarioId } from '@/lib/consultas';
import { NOMBRE_REPARTO } from '@/lib/listas';

export default function PantallaHogar() {
  const usuarioId = useUsuarioId();
  const consulta = useHogar();
  const { nombreDe } = usePerfiles();

  return (
    <Pantalla>
      <Consulta consulta={consulta}>
        {(datosHogar) => {
          if (!datosHogar) return null;
          const { hogar, miembros } = datosHogar;
          const soyAdmin = miembros.some((m) => m.perfil_id === usuarioId && m.rol === 'ADMIN');
          return (
            <>
              <Tarjeta titulo={hogar.nombre}>
                {miembros.map((miembro) => (
                  <Fila
                    key={miembro.id}
                    titulo={nombreDe(miembro.perfil_id)}
                    detalle={miembro.rol === 'ADMIN' ? 'Administrador' : 'Miembro'}
                  />
                ))}
              </Tarjeta>
              <Tarjeta titulo="Invitar">
                <Dato etiqueta="Código" valor={hogar.codigo_invitacion} />
                <Nota>Quien tenga este código puede unirse. Compártelo solo con tu hogar.</Nota>
                <Boton
                  titulo="Compartir código"
                  onPress={() => {
                    Share.share({
                      message: `Únete a "${hogar.nombre}" en la app Mi Hogar con este código: ${hogar.codigo_invitacion}`,
                    }).catch(() => {});
                  }}
                />
              </Tarjeta>
              <Tarjeta titulo="Reparto de gastos">
                <Dato etiqueta="Tipo" valor={NOMBRE_REPARTO[hogar.tipo_reparto]} />
                {soyAdmin ? (
                  <BotonTexto
                    titulo="Configurar reparto"
                    onPress={() => router.push('/reparto')}
                  />
                ) : (
                  <Nota>Solo el administrador puede cambiarlo.</Nota>
                )}
              </Tarjeta>
            </>
          );
        }}
      </Consulta>
    </Pantalla>
  );
}
