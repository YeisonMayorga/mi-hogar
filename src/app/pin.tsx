import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';

import { Boton } from '@/components/boton';
import { BotonTexto } from '@/components/boton-texto';
import { CampoTexto } from '@/components/campo-texto';
import { PantallaFormulario } from '@/components/pantalla-formulario';
import { useBloqueo } from '@/lib/bloqueo';
import { esquemaPin, type DatosPin } from '@/lib/validacion';
import { useVolver } from '@/lib/volver';

export default function Pin() {
  const volver = useVolver();
  const { tienePin, activarPin } = useBloqueo();
  const { control, handleSubmit, setError, formState } = useForm<DatosPin>({
    resolver: zodResolver(esquemaPin),
    defaultValues: { pin: '', confirmacion: '' },
  });

  const guardar = handleSubmit(async ({ pin }) => {
    try {
      await activarPin(pin);
      volver();
    } catch {
      setError('root', { message: 'No se pudo guardar el PIN. Intenta de nuevo.' });
    }
  });

  return (
    <PantallaFormulario
      titulo={tienePin ? 'Cambiar PIN' : 'Crear PIN'}
      subtitulo="Protege tus cuentas en este celular"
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
      <Boton
        titulo="Guardar PIN"
        icono="lock"
        onPress={guardar}
        cargando={formState.isSubmitting || formState.isSubmitSuccessful}
      />
      <BotonTexto titulo="Cancelar" plano onPress={volver} />
    </PantallaFormulario>
  );
}
