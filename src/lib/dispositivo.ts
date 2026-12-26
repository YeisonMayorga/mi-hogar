import { supabase } from '@/lib/supabase';

const CLAVE = 'token_avisos';
const ESPERA_MS = 3000;

export async function registrarDispositivo(token: string, canal: string) {
  const { error } = await supabase.rpc('registrar_dispositivo', {
    p_token: token,
    p_canal: canal,
  });
  if (error) throw error;
  localStorage.setItem(CLAVE, token);
}

// Al salir de la cuenta, este celular deja de recibir sus avisos. Sin internet no se espera más
export async function olvidarDispositivo() {
  const token = localStorage.getItem(CLAVE);
  if (!token) return;
  localStorage.removeItem(CLAVE);
  await Promise.race([
    supabase.rpc('borrar_dispositivo', { p_token: token }).then(() => {}),
    new Promise((resolver) => setTimeout(resolver, ESPERA_MS)),
  ]).catch(() => {});
}
