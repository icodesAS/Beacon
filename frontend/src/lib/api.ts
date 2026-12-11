export interface ApiErrorPayload {
  status: number;
  code: string;
  message: string;
  fieldErrors: Record<string, string>;
}

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly fieldErrors: Record<string, string>;

  constructor(payload: ApiErrorPayload) {
    super(payload.message);
    this.name = "ApiError";
    this.status = payload.status;
    this.code = payload.code;
    this.fieldErrors = payload.fieldErrors ?? {};
  }
}

interface ApiFetchOptions extends RequestInit {
  redirectOn401?: boolean;
}

let unauthorizedHandler: (() => void) | null = null;

export function setUnauthorizedHandler(handler: (() => void) | null) {
  unauthorizedHandler = handler;
}

function handleUnauthorized(status: number, redirectOn401: boolean) {
  if (
    status === 401 &&
    redirectOn401 &&
    typeof window !== "undefined" &&
    !window.location.pathname.startsWith("/login") &&
    !window.location.pathname.startsWith("/register")
  ) {
    if (unauthorizedHandler) {
      unauthorizedHandler();
    } else {
      window.location.replace("/login");
    }
  }
}

async function throwApiError(
  response: Response,
  redirectOn401: boolean
): Promise<never> {
  let data: unknown = null;
  const contentType = response.headers.get("content-type") ?? "";
  if (contentType.includes("application/json")) {
    data = await response.json();
  }

  handleUnauthorized(response.status, redirectOn401);

  const payload = (data ?? {}) as Partial<ApiErrorPayload>;
  throw new ApiError({
    status: payload.status ?? response.status,
    code: payload.code ?? "SERVER_ERROR",
    message: payload.message ?? "Request failed. Please try again.",
    fieldErrors: payload.fieldErrors ?? {},
  });
}

export async function apiFetch<T>(
  path: string,
  options: ApiFetchOptions = {}
): Promise<T> {
  const { redirectOn401 = true, headers, ...rest } = options;

  const response = await fetch(path, {
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...headers,
    },
    ...rest,
  });

  if (response.status === 204) {
    return undefined as T;
  }

  if (!response.ok) {
    return throwApiError(response, redirectOn401);
  }

  const contentType = response.headers.get("content-type") ?? "";
  if (contentType.includes("application/json")) {
    return (await response.json()) as T;
  }

  return undefined as T;
}

export async function apiDownload(
  path: string,
  fallbackFilename: string,
  redirectOn401 = true
): Promise<void> {
  const response = await fetch(path, {
    credentials: "include",
    method: "GET",
  });

  if (!response.ok) {
    return throwApiError(response, redirectOn401);
  }

  const disposition = response.headers.get("content-disposition") ?? "";
  const match = /filename="([^"]+)"/.exec(disposition);
  const filename = match?.[1] ?? fallbackFilename;

  const blob = await response.blob();
  const objectUrl = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = objectUrl;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(objectUrl);
}
