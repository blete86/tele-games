# 🎮 TeleGames v2.0 — Multi-Layout Edition

Aplicación web **100% Client-Side** e instalable como **PWA** para gestionar tu colección privada de backups de videojuegos alojados en Telegram con **privacidad absoluta**.

## 🚀 Novedades de la versión 2.0

1. **5 Motores de Interfaz Profundos (no solo temas de color):**
   - ⚡ **TeleGames Arcade (Grid):** Cuadrícula moderna con cristal esmerilado, favoritos rápidos y etiquetas de estado.
   - 🖥️ **Playnite Desktop:** Interfaz de escritorio dividida (*Master-Detail*) con lista lateral compacta y ficha incrustada a pantalla completa.
   - 🎬 **GameFlix (Netflix de Videojuegos):** Cartelera *Hero Billboard* cinematográfica superior + carruseles horizontales por estado, crítica y consola.
   - 🍿 **Plex / Jellyfin Media Server:** Barra vertical de servidor multimedia, indicadores dorados de pendiente/visto e índice alfabético lateral `A–Z`.
   - 🎮 **Console OS (Switch / PS5):** Dock horizontal inmersivo a pantalla completa con fondo dinámico y **soporte para Mando USB/Bluetooth (Gamepad API)** y teclado.
2. **Selector Visual Multi-Portada de SteamGridDB:** Pestaña dedicada en cada juego para explorar hasta 24 portadas alternativas (`600x900` estáticas o animadas), cambiar de edición o pegar una URL propia.
3. **Fichas Ultra-Completas:** Puntuación Metacritic, valoración de la comunidad RAWG, clasificación PEGI/ESRB, tiempos **HowLongToBeat** (*Historia*, *Extras*, *Completista* automáticos vía Worker/RAWG y editables), notas personales y **Vitrina de Trofeos PlayStation** (*Platino, Oro, Plata, Bronce* + checklist interactivo y enlace directo a *PSNProfiles* y *TrueTrophies*).
4. **Motor Híbrido IndexedDB + `localStorage`:** Capacidad para decenas de miles de juegos sin sufrir el límite de 5 MB del navegador, migrando automáticamente tus datos previos de `telegames_v3_data`.
5. **Micro-Proxy Privado en Cloudflare Workers:** Código listo en `cloudflare-worker/worker.js` para olvidarte para siempre de errores CORS en SteamGridDB y consultar HowLongToBeat.

## ☁️ Despliegue del Micro-Proxy en Cloudflare Workers (Gratis)

1. Crea una cuenta gratuita en [Cloudflare](https://dash.cloudflare.com/) (incluye 100.000 peticiones diarias gratis).
2. En el menú lateral entra en **Compute (Workers) → Workers & Pages → Create**.
3. Pulsa **Create Worker**, ponle un nombre como `telegames-proxy` y pulsa **Deploy**.
4. Haz clic en **Edit code**, borra el código de ejemplo, pega el contenido íntegro de `cloudflare-worker/worker.js` y pulsa **Deploy** arriba a la derecha.
5. Copia tu URL (`https://telegames-proxy.<tu-subdominio>.workers.dev`), pégala en el campo **Micro-Proxy Cloudflare Worker** dentro de TeleGames y pulsa **⚡ Test**.
