# Cancionero — Iglesia Príncipe de Paz

Aplicación web para consultar, buscar, editar y compartir canciones y la lista del culto. Los datos se sincronizan entre todos los visitantes mediante Supabase. La política elegida permite que cualquier persona que acceda a la página lea y modifique el contenido; no se requiere iniciar sesión.

## Configuración de la base compartida

1. Creá un proyecto en [Supabase](https://supabase.com/) y abrí **SQL Editor**.
2. Ejecutá el contenido de [`supabase/schema.sql`](supabase/schema.sql). Esto crea las tablas y habilita permisos públicos de lectura y escritura para la aplicación.
3. En **Project Settings → API** copiá la **Project URL** y la clave pública **anon / publishable**. Nunca uses ni publiques la `service_role` key.
4. Editá `config.js` en este repositorio y reemplazá `TU-PROYECTO` y `TU-CLAVE-PUBLICA-ANON` con esos valores.
5. En Supabase, habilitá la replicación de cambios para las tablas `songs` y `worship_list` (Database → Publications → `supabase_realtime`) para que los cambios aparezcan en vivo.

La clave `anon` está diseñada para estar en el navegador; la seguridad depende de las políticas de Row Level Security incluidas en el SQL. Como el acceso es público, cualquier visitante puede editar o eliminar canciones. No guardes información privada en esta base.

## Publicación

El workflow de GitHub Actions publica automáticamente el contenido de `main` en GitHub Pages. En el repositorio, abrí **Settings → Pages** y elegí **GitHub Actions** como fuente si aún no está seleccionada. Después del primer despliegue, el enlace aparece en esa misma sección. Cada actualización a `main` vuelve a publicar la página.
