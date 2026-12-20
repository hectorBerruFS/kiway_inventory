/**
 * @fileoverview Funciones `fetcher` tipadas para utilizar con la librería SWR.
 * Centralizan las peticiones HTTP sin caché (`no-store`) y estandarizan el manejo de errores de la API.
 */

/**
 * Ejecuta una petición `GET` sin caché (`cache: "no-store"`) y devuelve la respuesta parseada como JSON.
 *
 * @remarks
 * Si la respuesta HTTP no es exitosa (`!response.ok`), intenta extraer el campo `error` del cuerpo JSON
 * devuelto por la API; si no existe, lanza un `Error` genérico con el código de estado HTTP.
 *
 * @typeParam T - Tipo de dato esperado en la respuesta JSON.
 * @param url - Endpoint o URL relativa/absoluta a consultar.
 * @returns Promesa que resuelve con los datos tipados como `T`.
 * @throws {Error} Si la respuesta HTTP tiene un código de error (`4xx` o `5xx`).
 */

export async function swrFetcher<T = unknown>(url: string): Promise<T> {
  const response = await fetch(url, { cache: "no-store" });

  if (!response.ok) {
    const errorBody: unknown = await response.json().catch(() => null);
    const apiMessage =
      typeof errorBody === "object" &&
      errorBody !== null &&
      "error" in errorBody &&
      typeof errorBody.error === "string"
        ? errorBody.error
        : null;

    throw new Error(apiMessage ?? `Error al cargar los datos (HTTP ${response.status})`);
  }

  return response.json();
}

/**
 * Ejecuta una petición mediante `swrFetcher` garantizando que el resultado recibido sea un arreglo (`Array`).
 *
 * @typeParam T - Tipo de cada elemento dentro del arreglo esperado.
 * @param url - Endpoint o URL a consultar.
 * @returns Promesa que resuelve en un arreglo tipado `T[]`.
 * @throws {Error} Si la petición HTTP falla o si la respuesta JSON no es un arreglo válido.
 */

export async function swrArrayFetcher<T>(url: string): Promise<T[]> {
  const data: unknown = await swrFetcher<unknown>(url);

  if (!Array.isArray(data)) {
    throw new Error("La API devolvió una respuesta con formato inválido");
  }

  return data as T[];
}
