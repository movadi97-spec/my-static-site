# Backend de configuración

Este Cloudflare Worker autentica a quien publica y envía el evento `campaign-config-update` a GitHub. El workflow `.github/workflows/update-campaign.yml` valida el JSON y lo escribe en `main:Data/contenido_mision.json`.

## Requisitos

1. Crear una GitHub App para `movadi97-spec/my-static-site` con **Contents: Read and write** y Metadata de solo lectura; instalarla únicamente en ese repositorio.
2. Configurar como callback OAuth la URL `https://<worker-host>/?action=callback`.
3. Desplegar este directorio con Wrangler y definir los siguientes secretos en el Worker:

```sh
cd backend
npx wrangler secret put GITHUB_APP_ID
npx wrangler secret put GITHUB_APP_CLIENT_ID
npx wrangler secret put GITHUB_APP_CLIENT_SECRET
npx wrangler secret put GITHUB_APP_PRIVATE_KEY
npx wrangler secret put SESSION_SECRET
npx wrangler deploy
```

`SESSION_SECRET` debe ser un valor aleatorio secreto de al menos 32 bytes. La clave privada y el client secret se ingresan directamente en Wrangler; no se guardan en este repositorio ni en la página web.

4. Copiar la URL HTTPS que Wrangler informa y ponerla en `config/app-config.json` como `oauthProxyUrl`. El `oauthClientId` puede contener el Client ID público de la App; la autorización la inicia el Worker usando su secreto.
5. Confirmar que GitHub Pages publica desde `main` y `/ (root)`.

El Worker limita OAuth y publicación a este repositorio, a la página de configuración de GitHub Pages y a la rama `main`. Antes de publicar comprueba la sesión y el permiso actual de escritura del usuario. GitHub App installation tokens se crean con acceso de escritura al contenido solo de este repositorio.
