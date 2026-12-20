import { v2 as cloudinary } from "cloudinary";
/**
 * @fileoverview Inicializa y exporta la instancia configurada del SDK v2 de Cloudinary
 * para la gestión y subida de archivos multimedia desde el servidor.
 *
 * @remarks
 * - **Variables de entorno requeridas:** `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` y
 *   `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME` (con respaldo en `CLOUDINARY_CLOUD_NAME`).
 * - **Seguridad:** Fuerza URLs con protocolo HTTPS (`secure: true`) y debe importarse
 *   únicamente en código del servidor (Server Actions / Route Handlers) para no exponer el `api_secret`.
 */

const cloud_name = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME || process.env.CLOUDINARY_CLOUD_NAME;
const api_key = process.env.CLOUDINARY_API_KEY;
const api_secret = process.env.CLOUDINARY_API_SECRET;

cloudinary.config({
  cloud_name,
  api_key,
  api_secret,
  secure: true,
});

export default cloudinary;
