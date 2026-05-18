/**
 * Cliente HTTP único. Centraliza:
 *  - base URL (proxy /api → backend em dev via vite.config)
 *  - parse de erro consistente { error, ... } do backend
 *  - validação Zod opcional na resposta (defesa em profundidade)
 */
import type { ZodTypeAny, z } from "zod";

const BASE_URL = "/api";

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

interface RequestOptions<S extends ZodTypeAny | undefined> {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  schema?: S;
  signal?: AbortSignal;
}

export async function request<S extends ZodTypeAny | undefined = undefined>(
  path: string,
  opts: RequestOptions<S> = {},
): Promise<S extends ZodTypeAny ? z.infer<S> : unknown> {
  const res = await fetch(`${BASE_URL}${path}`, {
    method: opts.method ?? "GET",
    headers: opts.body ? { "content-type": "application/json" } : undefined,
    body: opts.body ? JSON.stringify(opts.body) : undefined,
    signal: opts.signal,
  });

  const text = await res.text();
  let data: unknown = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      // Proxy/gateway pode devolver HTML em 5xx; preserva o contrato ApiError.
      throw new ApiError(
        res.status,
        "invalid_json",
        "resposta do servidor não é JSON válido",
        text.slice(0, 200),
      );
    }
  }

  if (!res.ok) {
    const payload = data as { error?: string; reason?: string } | null;
    throw new ApiError(
      res.status,
      payload?.error ?? "unknown_error",
      payload?.reason ?? `request failed with ${res.status}`,
      payload,
    );
  }

  if (opts.schema) {
    const parsed = opts.schema.safeParse(data);
    if (!parsed.success) {
      throw new ApiError(
        res.status,
        "response_validation",
        "resposta do servidor não corresponde ao schema esperado",
        parsed.error.flatten(),
      );
    }
    return parsed.data;
  }

  return data as S extends ZodTypeAny ? z.infer<S> : unknown;
}
