// Always same-origin. Next.js rewrites /api/v1/* to the Express backend
// (see next.config.ts). Do not call *.vercel.app from the browser; those
// edges are unreachable from some networks and hang login forever.
const API_URL = "";

const DEFAULT_TIMEOUT_MS = 20_000;

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
    this.name = "ApiError";
  }
}

type RequestOptions = {
  method?: string;
  body?: unknown;
  token?: string | null;
  headers?: Record<string, string>;
  timeoutMs?: number;
};

function buildHeaders(options: RequestOptions): Record<string, string> {
  const headers: Record<string, string> = {
    Accept: "application/json",
    ...(options.headers || {}),
  };
  if (options.body !== undefined) headers["Content-Type"] = "application/json";
  if (options.token) headers.Authorization = `Bearer ${options.token}`;
  return headers;
}

async function parseJsonPayload(response: Response) {
  const text = await response.text();
  let payload: { data?: unknown; error?: { message?: string }; meta?: unknown } = {};
  if (text) {
    try {
      payload = JSON.parse(text);
    } catch {
      throw new ApiError(response.status, "The server returned an unexpected response.");
    }
  }
  return payload;
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      method: options.method || "GET",
      headers: buildHeaders(options),
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      signal: AbortSignal.timeout(options.timeoutMs ?? DEFAULT_TIMEOUT_MS),
    });
  } catch (error) {
    if (error instanceof DOMException && (error.name === "TimeoutError" || error.name === "AbortError")) {
      throw new ApiError(408, "The server took too long to respond. Try again.");
    }
    throw error;
  }

  const payload = await parseJsonPayload(response);
  if (!response.ok) {
    throw new ApiError(response.status, payload.error?.message || "That request failed.");
  }

  return payload.data as T;
}

export async function apiRequestWithMeta<T, M = unknown>(
  path: string,
  options: RequestOptions = {},
): Promise<{ data: T; meta?: M }> {
  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      method: options.method || "GET",
      headers: buildHeaders(options),
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      signal: AbortSignal.timeout(options.timeoutMs ?? DEFAULT_TIMEOUT_MS),
    });
  } catch (error) {
    if (error instanceof DOMException && (error.name === "TimeoutError" || error.name === "AbortError")) {
      throw new ApiError(408, "The server took too long to respond. Try again.");
    }
    throw error;
  }

  const payload = await parseJsonPayload(response);
  if (!response.ok) {
    throw new ApiError(response.status, payload.error?.message || "That request failed.");
  }
  return { data: payload.data as T, meta: payload.meta as M | undefined };
}

export { API_URL };
