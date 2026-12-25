import { zodResolver } from '@hookform/resolvers/zod';
import { router } from 'expo-router';
import { useForm } from 'react-hook-form';

import { Boton } from '@/components/boton';
import { BotonTexto } from '@/components/boton-texto';
import { CampoTexto } from '@/components/campo-texto';
import { PantallaFormulario } from '@/components/pantalla-formulario';
import { useBloqueo } from '@/lib/bloqueo';
import { esquemaPin, type DatosPin } from '@/lib/validacion';

export default function Pin() {
  const { tienePin, activarPin } = useBloqueo();
  const { control, handleSubmit, setError, formState } = useForm<DatosPin>({
    resolver: zodResolver(esquemaPin),
    defaultValues: { pin: '', confirmacion: '' },
  });

  const guardar = handleSubmit(async ({ pin }) => {
    try {
      await activarPin(pin);
      router.back();
    } catch {
      setError('root', { message: 'No se pudo guardar el PIN. Intenta de nuevo.' });
    }
  });

  return (
    <PantallaFormulario
      titulo={tienePin ? 'Cambiar PIN' : 'Crear PIN'}
      error={formState.errors.root?.message}
    >
      <CampoTexto
        control={control}
        nombre="pin"
        etiqueta="PIN nuevo (4 a 6 números)"
        keyboardType="number-pad"
        secureTextEntry
        autoComplete="off"
        maxLength={6}
      />
      <CampoTexto
        control={control}
        nombre="confirmacion"
        etiqueta="Repetir PIN"
        keyboardType="number-pad"
        secureTextEntry
        autoComplete="off"
        maxLength={6}
      />
      <Boton titulo="Guardar PIN" onPress={guardar} cargando={formState.isSubmitting} />
      <BotonTexto titulo="Cancelar" onPress={() => router.back()} />
    </PantallaFormulario>
  );
}
