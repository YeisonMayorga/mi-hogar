# Mi Hogar

App móvil Android para manejar las finanzas propias y compartidas del hogar, con control del consumo de energía. Está hecha con Expo SDK 58, React Native, TypeScript y Supabase.

## Requisitos

- [Node.js](https://nodejs.org) 22.13 o superior de la versión 22, o 24.3 o superior de la versión 24
- [Git](https://git-scm.com)
- Un celular Android con Expo Go compatible con SDK 58
- Una cuenta de [Expo](https://expo.dev) con acceso al proyecto, solo para generar el APK

## Instalar el proyecto

```bash
git clone https://github.com/YeisonMayorga/mi-hogar.git
cd mi-hogar
npm install
```

Copia `.env.example` con el nombre `.env`:

```bash
# Windows (CMD)
copy .env.example .env

# macOS, Linux o Git Bash
cp .env.example .env
```

Completa `.env` con los datos del proyecto de Supabase:

```bash
EXPO_PUBLIC_SUPABASE_URL=
EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
```

Usa solo la clave **publicable**. Nunca pongas la `service_role` ni la contraseña de la base de datos.

## Probar el proyecto

Conecta el computador y el celular a la misma red wifi y ejecuta:

```bash
npx expo start --clear
```

Escanea el código QR desde Expo Go. Los cambios en el código se ven al instante.

Si el celular no logra conectarse, prueba con un túnel:

```bash
npx expo start --tunnel
```

> La app usa la base de datos de Supabase que indique `.env`. Si es la de producción, lo que registres al probar queda guardado allí.

El nombre y el ícono de la app no se ven en Expo Go, solo en el APK.

### Revisar el código

```bash
npx expo lint
npx tsc --noEmit
npx expo-doctor
```

## Generar el APK

El APK se compila en los servidores de Expo (EAS), así que no necesitas Android Studio.

1. Inicia sesión en Expo:

   ```bash
   npx eas-cli@latest login
   ```

2. Comprueba que el entorno `preview` tenga las dos variables de Supabase. EAS no usa tu archivo `.env`:

   ```bash
   npx eas-cli@latest env:list --environment preview
   ```

   Si falta alguna, agrégala:

   ```bash
   npx eas-cli@latest env:create --environment preview
   ```

3. Genera el APK:

   ```bash
   npx eas-cli@latest build --platform android --profile preview
   ```

   Tarda varios minutos. Puedes cerrar la espera con Ctrl+C: la compilación sigue en EAS.

4. Abre en el celular el enlace o el código QR que aparece al terminar, descarga el APK y permite instalar apps de origen desconocido.

Para volver a ver las compilaciones y sus enlaces:

```bash
npx eas-cli@latest build:list --platform android
```

Genera otro APK cuando cambien el nombre, el ícono o las librerías, o cuando quieras instalar una versión nueva.

## Agregar librerías

Usa siempre `expo install`, que elige versiones compatibles con el SDK:

```bash
npx expo install nombre-de-la-libreria
```

## Base de datos

El esquema está en `supabase/migrations/` y los diagramas en `docs/`. Un push a `main` aplica las migraciones nuevas a producción. No edites una migración ya aplicada: crea otra.
