
const configuredApiUrl = import.meta.env.VITE_API_URL;
const API_URL = (
  import.meta.env.PROD
    ? configuredApiUrl?.startsWith('/')
      ? configuredApiUrl
      : '/api'
    : configuredApiUrl || 'http://localhost:5000/api'
).replace(/\/+$/, '');

export class ApiError extends Error {
  status: number;
  issues?: { path: string; message: string }[];

  constructor(
    status: number,
    message: string,
    issues?: { path: string; message: string }[]
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.issues = issues;
  }
}

interface RequestOptions extends Omit<RequestInit, 'body'> {
  body?: unknown;
  isFormData?: boolean;
}

async function request<T>(
  path: string,
  options: RequestOptions = {}
): Promise<T> {
  const { body, isFormData, headers, ...rest } = options;

  const requestHeaders = new Headers(headers);

  if (!isFormData && body !== undefined) {
    requestHeaders.set('Content-Type', 'application/json');
  }

  const res = await fetch(`${API_URL}${path}`, {
    ...rest,
    headers: requestHeaders,
    credentials: 'include',
    body:
      body === undefined
        ? undefined
        : isFormData
          ? (body as FormData)
          : JSON.stringify(body),
  });

  const responseText = await res.text();

  let data: unknown = null;

  if (responseText) {
    try {
      data = JSON.parse(responseText);
    } catch {
      data = null;
    }
  }

  if (!res.ok) {
    const errorBody = (data || {}) as {
      error?: string;
      message?: string;
      issues?: { path: string; message: string }[];
    };

    throw new ApiError(
      res.status,
      errorBody.error ||
        errorBody.message ||
        'Something went wrong. Please try again.',
      errorBody.issues
    );
  }

  return data as T;
}

export const api = {
  get: <T>(path: string) =>
    request<T>(path, { method: 'GET' }),

  post: <T>(path: string, body?: unknown) =>
    request<T>(path, { method: 'POST', body }),

  patch: <T>(path: string, body?: unknown) =>
    request<T>(path, { method: 'PATCH', body }),

  delete: <T>(path: string) =>
    request<T>(path, { method: 'DELETE' }),

  postForm: <T>(path: string, formData: FormData) =>
    request<T>(path, {
      method: 'POST',
      body: formData,
      isFormData: true,
    }),
};

export function buildQueryString(
  params: Record<string, string | number | boolean | undefined>
): string {
  const search = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== '' && value !== null) {
      search.set(key, String(value));
    }
  });

  const qs = search.toString();

  return qs ? `?${qs}` : '';
}
