-- La API solo atiende los esquemas de esta lista; Mi Hogar sigue usando "public".
-- Esta lista tiene prioridad sobre "Exposed schemas" del panel de Supabase.
-- Para volver al panel: alter role authenticator reset pgrst.db_schemas;
alter role authenticator set pgrst.db_schemas = 'public, graphql_public, mi_casa';
notify pgrst, 'reload config';
notify pgrst, 'reload schema';
