import { zodResolver } from '@hookform/resolvers/zod';
import { Link } from 'expo-router';
import { useForm } from 'react-hook-form';
import { StyleSheet } from 'react-native';

import { Boton } from '@/components/boton';
import { CampoTexto } from '@/components/campo-texto';
import { PantallaFormulario } from '@/components/pantalla-formulario';
import { mensajeErrorAuth } from '@/lib/errores-auth';
import { conIngreso } from '@/lib/sesion';
import { supabase } from '@/lib/supabase';
import { esquemaInicio, type DatosInicio } from '@/lib/validacion';

export default function IniciarSesion() {
  const { control, handleSubmit, setError, formState } = useForm<DatosInicio>({
    resolver: zodResolver(esquemaInicio),
    defaultValues: { correo: '', contrasena: '' },
  });

  // Al entrar, el navegador cambia solo a la pantalla principal
  const entrar = handleSubmit(async ({ correo, contrasena }) => {
    const { error } = await conIngreso(() =>
      supabase.auth.signInWithPassword({ email: correo, password: contrasena }),
    );
    if (error) {
      setError('root', { message: mensajeErrorAuth(error) });
    }
  });

  return (
    <PantallaFormulario titulo="Mi Hogar" error={formState.errors.root?.message}>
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
        etiqueta="Contraseña"
        secureTextEntry
        autoCapitalize="none"
        autoComplete="current-password"
      />
      <Boton titulo="Entrar" onPress={entrar} cargando={formState.isSubmitting} />
      <Link href="/registro" style={styles.enlace}>
        ¿No tienes cuenta? Regístrate
      </Link>
    </PantallaFormulario>
  );
}

const styles = StyleSheet.create({
  enlace: {
    paddingVertical: 12,
    fontSize: 16,
    textAlign: 'center',
    color: '#1D4ED8',
  },
});
