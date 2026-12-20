/**
 * @fileoverview Utilidades para la normalización, resolución y extracción de nombres
 * de rutas de imágenes de productos (tanto locales en `/img/products/` como URLs remotas o embebidas).
 */

/**
 * Resuelve y normaliza la URL o ruta de imagen de un producto.
 *
 * @remarks
 * - Si el valor es nulo o vacío, devuelve `/img/products/default.jpg`.
 * - Preserva URLs remotas (`http://`, `https://`, incluso malformadas con barra inicial o sin doble barra) e imágenes embebidas (`data:`).
 * - Limpia el prefijo `public/` si proviene de rutas almacenadas en base de datos.
 * - Si recibe solo un nombre de archivo (ej. `mat001.jpg`), antepone `/img/products/`.
 *
 * @param url - Ruta relativa, nombre de archivo o URL completa de la imagen.
 * @returns Ruta pública normalizada lista para usar en etiquetas `<img>` o componentes `Image`.
 */
export function resolveProductImage(url?: string | null): string {
  if (!url) return "/img/products/default.jpg";
  
  const cleanUrl = url.trim();
  if (!cleanUrl) return "/img/products/default.jpg";
  
  // Preserva URLs remotas e imágenes embebidas sin tratarlas como rutas locales
  const remoteUrlMatch = cleanUrl.match(/^\/?(https?):(.*)$/i);
  if (remoteUrlMatch) {
    const protocol = remoteUrlMatch[1];
    const remainder = remoteUrlMatch[2];
    if (remainder.startsWith("//")) {
      return cleanUrl.startsWith("/") ? cleanUrl.slice(1) : cleanUrl;
    }
    return `${protocol}://${remainder.replace(/^[/:]+/, "")}`;
  }
  if (cleanUrl.startsWith("data:")) {
    return cleanUrl;
  }

  let path = cleanUrl;

  // Manejar el prefijo 'public/' si existe en la base de datos
  if (path.startsWith("public/")) {
    path = path.slice(6); // Elimina 'public' pero deja la barra si la hay, o preparamos para el siguiente paso
  }

  // Asegurar que comience con '/'
  if (!path.startsWith("/")) {
    path = "/" + path;
  }

  // Si después de la barra inicial no empieza con 'img/', asumimos que es solo el nombre del archivo
  // y lo ubicamos en la carpeta de productos predeterminada
  if (!path.startsWith("/img/")) {
    // Ejemplo: de '/mat001.jpg' a '/img/products/mat001.jpg'
    path = "/img/products" + path;
  }

  return path;
}

/**
 * Extrae el nombre base del archivo de imagen sin ruta ni extensión `.jpg`
 * para mostrarlo o editarlo en formularios.
 *
 * @example
 * ```ts
 * getImageBaseName("/img/products/mat001.jpg"); // "mat001"
 * ```
 *
 * @param url - Ruta completa o parcial de la imagen.
 * @returns Nombre base del archivo sin extensión `.jpg`, o cadena vacía si no hay URL.
 */
export function getImageBaseName(url: string | null | undefined): string {
  if (!url) return "";
  
  let name = url;
  
  // Si contiene la ruta completa, tomar solo el final
  if (name.includes("/img/products/")) {
    name = name.split("/img/products/").pop() || "";
  } else if (name.includes("/")) {
    name = name.split("/").pop() || "";
  }
  
  // Quitar la extensión .jpg si existe
  return name.replace(/\.jpg$/, "");
}
