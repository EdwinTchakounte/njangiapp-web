/** Erreurs de l'API au format RFC 9457 (application/problem+json), avec un `code` stable traduit côté client. */

export interface ProblemDetails {
  type?: string;
  title?: string;
  status?: number;
  code?: string;
  detail?: string;
  request_id?: string;
  errors?: unknown[];
}

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly detail: string;
  readonly requestId: string | null;
  readonly errors: unknown[] | undefined;
  /** Champs d'extension du problème (ex. `maximum` d'une offre, `lot` d'un tour, `available` d'une caisse). */
  readonly data: Record<string, unknown>;

  constructor(status: number, code: string, detail: string, extra: { requestId?: string | null; errors?: unknown[]; data?: Record<string, unknown> } = {}) {
    super(detail || code);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.detail = detail;
    this.requestId = extra.requestId ?? null;
    this.errors = extra.errors;
    this.data = extra.data ?? {};
  }
}

/** Code réservé aux pannes réseau (aucune réponse du serveur). */
export const NETWORK_ERROR = "network_error";

/**
 * Lit une réponse en erreur. Accepte aussi l'ancien format {detail: {code, message}} (ZAYRA DRIVE), au cas où une
 * route le renverrait encore, et retombe sur `http_<statut>` si le corps est illisible.
 */
export async function parseProblem(response: Response): Promise<ApiError> {
  let body: unknown = null;
  try {
    body = await response.json();
  } catch {
    body = null;
  }
  const requestId = response.headers.get("X-Request-ID");
  if (body && typeof body === "object") {
    const p = body as ProblemDetails & { detail?: unknown; message?: string };
    if (p.detail && typeof p.detail === "object") {
      const d = p.detail as { code?: string; message?: string };
      return new ApiError(response.status, d.code ?? `http_${response.status}`, d.message ?? "", { requestId });
    }
    return new ApiError(response.status, p.code ?? `http_${response.status}`, (p.detail as string | undefined) ?? p.title ?? p.message ?? "", {
      requestId: p.request_id ?? requestId,
      errors: p.errors,
      data: body as Record<string, unknown>,
    });
  }
  return new ApiError(response.status, `http_${response.status}`, response.statusText, { requestId });
}
