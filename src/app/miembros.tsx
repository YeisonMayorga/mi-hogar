import { router } from 'expo-router';
import { Share, StyleSheet, Text, View } from 'react-native';

import { Boton } from '@/components/boton';
import { BotonTexto } from '@/components/boton-texto';
import { Consulta } from '@/components/consulta';
import { Fila } from '@/components/fila';
import { Pantalla } from '@/components/pantalla';
import { Dato, Nota, Tarjeta } from '@/components/tarjeta';
import { useHogar, usePerfiles, useUsuarioId } from '@/lib/consultas';
import { NOMBRE_REPARTO } from '@/lib/listas';
import { colores, fuentes, radios } from '@/lib/tema';

export default function Miembros() {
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
              <Tarjeta titulo={hogar.nombre} icono="home">
                {miembros.map((miembro) => (
                  <Fila
                    key={miembro.id}
                    persona={nombreDe(miembro.perfil_id)}
                    titulo={nombreDe(miembro.perfil_id)}
                    detalle={miembro.rol === 'ADMIN' ? 'Administrador' : 'Miembro'}
                  />
                ))}
                {soyAdmin && (
                  <BotonTexto
                    titulo="Cambiar nombre del hogar"
                    onPress={() => router.push('/nombre-hogar')}
                  />
                )}
              </Tarjeta>
              <Tarjeta titulo="Invitar" icono="group-add" orden={1}>
                <View style={styles.codigo}>
                  <Text style={styles.etiqueta}>Código de invitación</Text>
                  <Text selectable adjustsFontSizeToFit numberOfLines={1} style={styles.valor}>
                    {hogar.codigo_invitacion}
                  </Text>
                </View>
                <Nota>Quien tenga este código puede crear una cuenta y unirse. Compártelo solo con tu hogar.</Nota>
                <Boton
                  titulo="Compartir código"
                  icono="share"
                  onPress={() => {
                    Share.share({
                      message: `Únete a "${hogar.nombre}" en la app Mi Hogar con este código: ${hogar.codigo_invitacion}. Sirve para crear tu cuenta y para unirte.`,
                    }).catch(() => {});
                  }}
                />
              </Tarjeta>
              <Tarjeta titulo="Reparto de gastos" icono="pie-chart" orden={2}>
                <Dato etiqueta="Tipo" valor={NOMBRE_REPARTO[hogar.tipo_reparto]} />
                {soyAdmin ? (
                  <BotonTexto titulo="Configurar reparto" onPress={() => router.push('/reparto')} />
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

const styles = StyleSheet.create({
  codigo: {
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 18,
    borderRadius: radios.campo,
    backgroundColor: colores.tinta,
  },
  etiqueta: {
    fontFamily: fuentes.media,
    fontSize: 13,
    color: colores.claroSuave,
  },
  valor: {
    fontFamily: fuentes.titular,
    fontSize: 28,
    letterSpacing: 4,
    color: colores.dorado,
  },
});
