import { zodResolver } from '@hookform/resolvers/zod';
import { Link } from 'expo-router';
import { useForm } from 'react-hook-form';
import { StyleSheet } from 'react-native';

import { Boton } from '@/components/boton';
import { CampoTexto } from '@/components/campo-texto';
import { PantallaFormulario } from '@/components/pantalla-formulario';
import { Nota } from '@/components/tarjeta';
import { mensajeError } from '@/lib/errores';
import { mensajeErrorAuth } from '@/lib/errores-auth';
import { conIngreso } from '@/lib/sesion';
import { supabase } from '@/lib/supabase';
import { colores, fuentes } from '@/lib/tema';
import { esquemaRegistro, type DatosRegistro } from '@/lib/validacion';

export default function Registro() {
  const { control, handleSubmit, setError, formState } = useForm<DatosRegistro>({
    resolver: zodResolver(esquemaRegistro),
    defaultValues: { codigo: '', nombre: '', correo: '', contrasena: '', confirmacion: '' },
  });

  const registrar = handleSubmit(async ({ codigo, nombre, correo, contrasena }) => {
    // La base de datos también lo exige, pero desde aquí se puede explicar qué falló
    const acceso = await supabase.rpc('codigo_acceso_valido', { p_codigo: codigo });
    // PGRST202: la base de datos todavía no exige el código
    const sinExigir = acceso.error?.code === 'PGRST202';
    if (acceso.error && !sinExigir) {
      setError('root', { message: mensajeError(acceso.error) });
      return;
    }
    if (!acceso.data && !sinExigir) {
      setError('codigo', { message: 'Ese código no es válido' });
      return;
    }
    const { data, error } = await conIngreso(() =>
      supabase.auth.signUp({
        email: correo,
        password: contrasena,
        // Un trigger en la base de datos crea el perfil con este nombre
        options: { data: { nombre, codigo_acceso: codigo } },
      }),
    );
    if (error) {
      setError('root', { message: mensajeErrorAuth(error) });
    } else if (!data.session) {
      // Solo ocurre si se activa "Confirm email" en Supabase
      setError('root', {
        message: 'Revisa tu correo para confirmar la cuenta y luego inicia sesión.',
      });
    }
  });

  return (
    <PantallaFormulario
      titulo="Crear cuenta"
      subtitulo="Empieza a organizar tu hogar"
      error={formState.errors.root?.message}
    >
      <CampoTexto
        control={control}
        nombre="codigo"
        etiqueta="Código de acceso"
        autoCapitalize="characters"
        autoCorrect={false}
        autoComplete="off"
        maxLength={40}
      />
      <Nota>Pídeselo a quien te invitó. También sirve el código de invitación de su hogar.</Nota>
      <CampoTexto
        control={control}
        nombre="nombre"
        etiqueta="Nombre"
        autoCapitalize="words"
        autoComplete="name"
      />
      <CampoTexto
        control={control}
        nombre="correo"
        etiqueta="Correo"
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
      />
      <CampoTexto
        control={control}
        nombre="contrasena"
        etiqueta="Contraseña (mínimo 8 caracteres)"
        secureTextEntry
        autoCapitalize="none"
        autoComplete="new-password"
      />
      <CampoTexto
        control={control}
        nombre="confirmacion"
        etiqueta="Confirmar contraseña"
        secureTextEntry
        autoCapitalize="none"
        autoComplete="new-password"
      />
      <Boton titulo="Crear cuenta" onPress={registrar} cargando={formState.isSubmitting} />
      <Link href="/iniciar-sesion" dismissTo style={styles.enlace}>
        ¿Ya tienes cuenta? Inicia sesión
      </Link>
    </PantallaFormulario>
  );
}

const styles = StyleSheet.create({
  enlace: {
    paddingVertical: 12,
    fontFamily: fuentes.negrita,
    fontSize: 15,
    textAlign: 'center',
    color: colores.primario,
  },
});
