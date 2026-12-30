# Guía Misionera Offline (PWA) — Algarrobo Norte 2027

**Comunidad Sagrado Corazón de Jesús** · Salida Misionera Verano 2027 (Martes 26 al sábado 30 de enero de 2027 · Hito previo: lunes 18 de enero de 2027).

Aplicación web progresiva (**PWA 100% offline**, mobile-first y de alto contraste) diseñada para abrirse en **Android e iOS en modo avión**, alimentada por `Data/contenido_mision.json` (esquema compatible con la *Guía Técnica* para futura sincronización con VB.NET si lo necesitas).

---

## Estructura de archivos

```text
MisionAlgarroboNortePWA/
├── index.html                  # App móvil (4 pestañas, búsqueda global, actualización desde GitHub)
├── config/
│   ├── index.html              # Página separada para editar la configuración
│   └── app-config.json         # Repositorio, rama, JSON y endpoint OAuth seguro
├── .github/workflows/
│   └── update-campaign.yml     # Actualiza el JSON publicado después de una publicación autorizada
├── manifest.json               # Manifiesto PWA (instalable en Android e iOS)
├── sw.js                       # Service Worker (estrategia Cache-First 100% offline)
├── icons/
│   ├── icon-192.png            # Ícono Android / iOS (apple-touch-icon)
│   ├── icon-512.png            # Ícono pantalla de bienvenida PWA
│   └── icon.svg                # Ícono vectorial
└── Data/
    ├── contenido_mision.json   # Base de datos editable (Plan Verano 2027 + Módulos 1-6 + 8 perfiles + Ritos + FAQ)
    └── contenido_mision.js     # Respaldo automático si se abre directo sin servidor (file://)
```

---

## Cómo probarla en tu computador

1. Puedes abrir `index.html` directamente con doble clic para ver el contenido inmediato (usa el respaldo automático `Data/contenido_mision.js`).
2. Para probar la instalación PWA y el **Service Worker (modo avión)** localmente, sirve la carpeta por HTTP en `localhost` (por ejemplo con Python, Node o VS Code *Live Server*):
   ```powershell
   python -m http.server 8080
   ```
   Luego abre `http://localhost:8080` en Chrome/Edge, abre DevTools → **Application → Service Workers** y marca **Offline** para verificar que todo carga sin internet.

---

## Cómo instalarla en los celulares de los misioneros (previo al 18 de enero)

Para que Android e iOS permitan instalar la PWA y activar el Service Worker offline, sube toda la carpeta `MisionAlgarroboNortePWA/` a un hosting HTTPS gratuito (por ejemplo **GitHub Pages**, **Netlify Drop** o **Cloudflare Pages**):

- **En Android (Chrome):** Abrir el enlace HTTPS → tocar el botón **Instalar** en la barra superior (o menú `⋮` → *Instalar aplicación*).
- **En iPhone / iOS (Safari):** Abrir el enlace HTTPS en Safari → tocar **Compartir** (`↑`) → **Agregar a pantalla de inicio**.
- **Prueba en modo avión:** Abrir la app instalada al menos una vez con internet, activar **Modo avión**, cerrar y volver a abrir la app; comprobar lectura de *Visita*, reemplazo de `[Nombre de familia]`, `A-`/`A+` y guardado/exportación CSV en *Registro (M6)*.

---

## Cómo editar y publicar los contenidos

- Abre `config/index.html` en el hosting para editar territorio, fechas y duración, cantidad y datos de comisiones, y rutina diaria base; el JSON completo permite administrar el resto del contenido.
- Configura `config/app-config.json` con el repositorio, la rama y la URL del backend OAuth seguro.
- La página de configuración publica el JSON mediante el backend; el backend dispara el evento `campaign-config-update` y la acción `.github/workflows/update-campaign.yml` reemplaza `Data/contenido_mision.json`.
- En la PWA, toca **Actualizar** para descargar y aplicar inmediatamente la configuración publicada.
- El botón no funciona como editor; la configuración no se publica ni se modifica desde la PWA.
