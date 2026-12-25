This is an Expo/React Native mobile application. Prioritize mobile-first patterns, performance, and cross-platform compatibility.

## Expo has changed — do not trust your training data

Expo ships breaking changes every SDK release. APIs you remember are likely renamed, moved, or removed. Before writing any code that touches an Expo, EAS, or React Native API:

1. Read the major version of the `expo` package in `package.json`.
2. Fetch the matching versioned docs: `https://docs.expo.dev/versions/v<major>.0.0/`
3. For anything else, fetch https://docs.expo.dev/llms.txt — an index of all Expo docs with corrections to common LLM misconceptions. Follow its links to the specific page you need; never answer from memory.

## Commands

Use `bunx` instead of `npx` if the project uses bun (`bun.lock` present).

```bash
npx expo install <package>  # ALWAYS use instead of npm/yarn/pnpm/bun add — resolves SDK-compatible versions
npx expo start              # start the dev server
npx expo lint               # lint
npx tsc --noEmit            # typecheck
npx expo-doctor             # diagnose dependency and config issues
npx expo install --fix      # fix incompatible package versions
```

Run lint and typecheck before declaring any task done.

## Navigation & Routing

- Use **Expo Router** for all navigation. Routes live in `src/app/` — every file there is a screen, `_layout.tsx` files define navigators. Keep non-route code (components, hooks, utils) outside `src/app/`.
- Import `Link`, `router`, and `useLocalSearchParams` from `expo-router`.
- Docs: https://docs.expo.dev/router/introduction.md

## Building with EAS

Use EAS to build, sign, and submit the app in the cloud (`eas build`, `eas submit`) and to ship over-the-air updates (`eas update`) — no local Xcode or Android Studio required. Run EAS CLI as `bunx eas-cli <command>` in Bun projects, or `npx eas-cli@latest <command>` otherwise; substitute that for bare `eas` in docs examples.
Docs: https://docs.expo.dev/eas/index.md

## Rules

- If `ios/` and `android/` directories do not exist, they are generated (Continuous Native Generation). Never create or edit them by hand — configure native behavior in `app.json` and config plugins.
- Expo Go only includes its bundled native modules. After adding a library with native code, the app needs a development build: `npx expo run:ios|android` locally, or `eas build --profile development`.
- Prefer recommended Expo modules over third-party libraries, and check your available skills before adding dependencies. Docs: https://docs.expo.dev/versions/latest/index.md



# Mi Hogar

App móvil Android de finanzas propias y compartidas del hogar, con control diario de kWh.

## Cómo trabajar conmigo
- Responde en español y de forma concisa.
- Guíame un paso a la vez y espera mi confirmación antes del siguiente.
- Antes de cambios grandes o en lote, explica qué entendiste.
- Uso Windows.

## Stack
- React Native + Expo SDK 58 + TypeScript
- Expo Router, TanStack Query, React Hook Form + Zod
- Supabase (Auth, Postgres, RLS)
- `expo-secure-store`, `expo-local-authentication`, `expo-notifications`
- GitHub para control de versiones

## Estado actual
- Hecho: proyecto en blanco, repo en GitHub, diagramas UML, base de datos, conexión a Supabase (`src/lib/supabase.ts`), EAS configurado para generar el APK (perfil `preview`), navegación con Expo Router, registro e inicio de sesión con Supabase (`src/lib/sesion.tsx`), y PIN y huella (`src/lib/bloqueo.tsx`).
- Pendiente, en este orden:
  1. Hogar: crear o unirse con código
  2. Finanzas propias, gastos compartidos, deudas, energía y recordatorios

## Decisiones
- Ingreso con correo y contraseña; Google queda para después. El nombre se envía en los metadatos del registro (`nombre`) y un trigger crea el `perfil`.
- "Confirm email" está desactivado en Supabase hasta configurar un SMTP propio; recuperar la contraseña también queda para entonces.
- PIN opcional de 4 a 6 dígitos, solo en el celular (SecureStore), con huella como alternativa. Tras 5 intentos fallidos se cierra la sesión y se borra el PIN. Se pide al abrir la app y al volver después de más de 1 minuto en segundo plano.
- La interfaz maneja un hogar; las tablas admiten varios.
- Solo el administrador configura el reparto: igual, porcentaje o proporcional al ingreso.
- Dinero en pesos colombianos enteros (`bigint`).
- Los recordatorios se notifican con notificaciones locales.

## Base de datos
- Diagramas en `docs/`, esquema en `supabase/migrations/`.
- Usa las funciones `crear_hogar`, `unirse_a_hogar` y `registrar_gasto`; no insertes directamente en esas tablas.
- Saldos en la vista `deuda_saldo`; consumo en la vista `lectura_consumo`.
- Un push a `main` aplica las migraciones a producción: no edites migraciones ya aplicadas, crea una nueva y avísame antes de subirla.

## Seguridad
- Claves en `.env` con prefijo `EXPO_PUBLIC_`; agrega `.env` a `.gitignore` antes de crearlo.
- En la app solo va la clave publicable de Supabase, nunca la `service_role` ni la clave de la base de datos.