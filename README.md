# App de gestión de casa

Aplicación web para organizar la casa entre varias personas. Funciona en el móvil como una app y se sincroniza en tiempo real.

- **Compra:** lista por pasillos, «lo de siempre», pasillos plegables, aviso por Telegram cuando hay cosas nuevas. Al terminar la compra, lo comprado pasa a la despensa.
- **Casa:**
  - Despensa con caducidades y mínimos.
  - Tareas de mantenimiento con responsable, en dos listas: por realizar y realizadas.
  - Objetos con fecha de compra, garantía y foto de la factura.
- **Recetas:**
  - Se escriben o se pegan, y se separan en ingredientes y pasos.
  - Se puede adjuntar el PDF original.
  - «Analizar» compara los ingredientes con la despensa y añade lo que falta a la compra.
- **Gastos:** foto del ticket, lector de texto (OCR) en el navegador, resumen mensual por categoría y tienda, y buscador de precios.
- **Hogares:** cada casa tiene sus miembros y sus datos. Las reglas de Firestore impiden que un hogar vea los datos de otro.

## Tecnología

HTML, CSS y JavaScript sin frameworks · Firebase (Authentication con Google, Cloud Firestore, Hosting) · Tesseract.js (OCR) · PDF.js · API de bots de Telegram.

## Instalación

1. Crea un proyecto en [Firebase](https://console.firebase.google.com):
   - Activa **Authentication > Google**.
   - Crea una base de datos **Firestore**.
   - Registra una **app web**.
2. Pega la configuración de tu app en `public/firebase-config.js`.
3. En `firestore.rules`, pon tu correo en la lista de `creador()`. Son quienes pueden crear hogares.
4. Publica:
   ```bash
   npm install -g firebase-tools
   firebase login
   firebase use --add        # elige tu proyecto
   firebase deploy
   ```
5. Entra con tu cuenta de Google, crea un hogar y añade los correos de quien viva contigo.

Todo funciona dentro del plan gratuito de Firebase.
