import type { ApiError } from "@gameshelf/contracts";

export class EditorApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public fields: Record<string, string> = {},
  ) {
    super(message);
  }
}

export async function editorApi<T>(
  path: string,
  options: RequestInit = {},
  token?: string,
): Promise<T> {
  const headers = new Headers(options.headers);
  if (typeof options.body === "string" && !headers.has("Content-Type")) headers.set("Content-Type", "application/json");
  if (token) headers.set("Authorization", `Bearer ${token}`);
  let response: Response;
  try {
    response = await fetch(`/api/${path}`, {
      ...options,
      headers,
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    });
  } catch {
    throw new EditorApiError(
      0,
      "Не удалось связаться с сервером. Проверьте соединение и попробуйте ещё раз.",
    );
  }
  if (!response.ok) {
    const payload = (await response
      .json()
      .catch(() => null)) as ApiError | null;
    throw new EditorApiError(
      response.status,
      payload?.error?.message ||
        "Не удалось выполнить запрос. Попробуйте ещё раз.",
      payload?.error?.fields,
    );
  }
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}

export const resourceLabels = {
  games: "Игры",
  reviews: "Обзоры",
  collections: "Подборки",
} as const;
export type Resource = keyof typeof resourceLabels;
export function isResource(value: string): value is Resource {
  return Object.hasOwn(resourceLabels, value);
}
