# Gestión de flotas de drones

Aplicación frontend para gestión de flota, pilotos, vuelos, permisos, reportes y administración.

## Despliegue en GitHub Pages

1. Cambia `NOMBRE_DEL_REPO` en `vite.config.ts` por el nombre real de tu repositorio.
2. Sube estos archivos al repositorio.
3. Haz push a la rama `main`.
4. En GitHub ve a **Settings > Pages**.
5. En **Build and deployment** selecciona **GitHub Actions**.
6. Espera a que termine el workflow.

## Desarrollo local

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
npm run preview
```

## Importante

Esta versión usa `localStorage`, así que los datos:
- se guardan en el navegador
- no se comparten entre dispositivos
- no requieren backend

## Estructura

```text
src/App.tsx
src/main.tsx
index.html
package.json
tsconfig.json
tsconfig.node.json
vite.config.ts
.github/workflows/deploy.yml
```
