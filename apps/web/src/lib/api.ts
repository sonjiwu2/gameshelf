import "server-only";

export class ApiRequestError extends Error {
  constructor(public readonly status: number) {
    super("Не удалось загрузить данные");
  }
}

export async function apiGet<T>(path: string): Promise<T> {
  const base = (process.env.API_BASE_URL ?? "http://127.0.0.1:3001").replace(/\/$/, "");
  let response: Response;
  try {
    response = await fetch(`${base}/api/${path}`, {
      cache: "no-store",
      signal: AbortSignal.timeout(6000),
    });
  } catch {
    throw new ApiRequestError(503);
  }
  if (!response.ok) throw new ApiRequestError(response.status);
  try {
    return await response.json() as T;
  } catch {
    throw new ApiRequestError(502);
  }
}
