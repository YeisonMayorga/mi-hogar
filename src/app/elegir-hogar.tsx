import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';

import { Boton } from '@/components/boton';
import { BotonSalir } from '@/components/boton-salir';
import { CampoTexto } from '@/components/campo-texto';
import { Segmentos } from '@/components/opciones';
import { PantallaFormulario } from '@/components/pantalla-formulario';
import { datos, useAccion } from '@/lib/consultas';
import { mensajeError } from '@/lib/errores';
import { supabase } from '@/lib/supabase';
import { esquemaCrearHogar, esquemaUnirse } from '@/lib/validacion';

const OPCIONES = [
  { valor: 'CREAR', texto: 'Crear hogar' },
  { valor: 'UNIRSE', texto: 'Unirme con código' },
] as const;

export default function ElegirHogar() {
  const [modo, setModo] = useState<'CREAR' | 'UNIRSE'>('CREAR');
  const crear = useAccion((nombre: string) =>
    datos(supabase.rpc('crear_hogar', { p_nombre: nombre })),
  );
  const unirse = useAccion((codigo: string) =>
    datos(supabase.rpc('unirse_a_hogar', { p_codigo: codigo })),
  );
  const formCrear = useForm({
    resolver: zodResolver(esquemaCrearHogar),
    defaultValues: { nombre: '' },
  });
  const formUnirse = useForm({
    resolver: zodResolver(esquemaUnirse),
    defaultValues: { codigo: '' },
  });
  const accion = modo === 'CREAR' ? crear : unirse;

  // Al tener hogar, el navegador cambia solo a la pantalla principal
  return (
    <PantallaFormulario
      titulo="Tu hogar"
      subtitulo="Crea uno nuevo o entra al de tu familia"
      error={accion.error ? mensajeError(accion.error) : undefined}
    >
      <Segmentos opciones={OPCIONES} valor={modo} onCambio={setModo} />
      {modo === 'CREAR' ? (
        <>
          <CampoTexto
            control={formCrear.control}
            nombre="nombre"
            etiqueta="Nombre del hogar"
            autoCapitalize="sentences"
          />
          <Boton
            titulo="Crear hogar"
            onPress={formCrear.handleSubmit(({ nombre }) => crear.mutate(nombre))}
            cargando={crear.isPending}
          />
        </>
      ) : (
        <>
          <CampoTexto
            control={formUnirse.control}
            nombre="codigo"
            etiqueta="Código de invitación"
            autoCapitalize="characters"
            autoCorrect={false}
            autoComplete="off"
            maxLength={8}
          />
          <Boton
            titulo="Unirme"
            onPress={formUnirse.handleSubmit(({ codigo }) => unirse.mutate(codigo))}
            cargando={unirse.isPending}
          />
        </>
      )}
      <BotonSalir />
    </PantallaFormulario>
  );
}
