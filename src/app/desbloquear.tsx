import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Alert } from 'react-native';

import { Boton } from '@/components/boton';
import { BotonTexto } from '@/components/boton-texto';
import { CampoTexto } from '@/components/campo-texto';
import { PantallaFormulario } from '@/components/pantalla-formulario';
import { useBloqueo } from '@/lib/bloqueo';
import { hayHuella } from '@/lib/huella';
import { esquemaDesbloqueo, type DatosDesbloqueo } from '@/lib/validacion';

export default function Desbloquear() {
  const { desbloquearConPin, desbloquearConHuella, olvidarPin } = useBloqueo();
  const [conHuella, setConHuella] = useState(false);
  const { control, handleSubmit, reset, setError, formState } = useForm<DatosDesbloqueo>({
    resolver: zodResolver(esquemaDesbloqueo),
    defaultValues: { pin: '' },
  });

  useEffect(() => {
    hayHuella()
      .then(setConHuella)
      .catch(() => setConHuella(false));
  }, []);

  const entrar = handleSubmit(async ({ pin }) => {
    try {
      const resultado = await desbloquearConPin(pin);
      if (resultado.estado === 'incorrecto') {
        const { restantes } = resultado;
        reset();
        setError('root', {
          message:
            restantes === 1
              ? 'PIN incorrecto. Te queda 1 intento.'
              : `PIN incorrecto. Te quedan ${restantes} intentos.`,
        });
      } else if (resultado.estado === 'agotado') {
        Alert.alert(
          'Sesión cerrada',
          'Se agotaron los intentos. Entra con tu correo y contraseña y crea un PIN nuevo.',
        );
      }
    } catch {
      setError('root', { message: 'No se pudo comprobar el PIN. Intenta de nuevo.' });
    }
  });

  async function usarHuella() {
    try {
      await desbloquearConHuella();
    } catch {
      setError('root', { message: 'No se pudo usar la huella. Escribe tu PIN.' });
    }
  }

  function confirmarOlvido() {
    Alert.alert(
      '¿Olvidaste tu PIN?',
      'Se cerrará la sesión y se borrará el PIN. Entrarás con tu correo y contraseña.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Cerrar sesión',
          style: 'destructive',
          onPress: () => {
            olvidarPin().catch(() => {
              Alert.alert('No se pudo cerrar la sesión', 'Intenta de nuevo.');
            });
          },
        },
      ],
    );
  }

  return (
    <PantallaFormulario
      titulo="Desbloquear"
      subtitulo="Escribe tu PIN para continuar"
      error={formState.errors.root?.message}
    >
      <CampoTexto
        control={control}
        nombre="pin"
        etiqueta="PIN"
        keyboardType="number-pad"
        secureTextEntry
        autoComplete="off"
        maxLength={6}
        onSubmitEditing={() => entrar()}
      />
      <Boton
        titulo="Desbloquear"
        icono="lock-open"
        onPress={entrar}
        cargando={formState.isSubmitting}
      />
      {conHuella && <BotonTexto titulo="Usar huella" icono="fingerprint" onPress={usarHuella} />}
      <BotonTexto titulo="Olvidé mi PIN" plano onPress={confirmarOlvido} />
    </PantallaFormulario>
  );
}
