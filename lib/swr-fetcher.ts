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

export async function swrArrayFetcher<T>(url: string): Promise<T[]> {
  const data: unknown = await swrFetcher<unknown>(url);

  if (!Array.isArray(data)) {
    throw new Error("La API devolvió una respuesta con formato inválido");
  }

  return data as T[];
}
