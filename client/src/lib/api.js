export class ApiError extends Error {
  constructor(code, message, status = 400) {
    super(message);
    this.code = code;
    this.status = status;
  }
}

export async function api(path, options = {}) {
  const { body, headers = {}, skipAuthRedirect = false, ...rest } = options;
  const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;

  const res = await fetch(path, {
    credentials: 'include',
    headers: isFormData
      ? headers
      : { 'Content-Type': 'application/json', ...headers },
    body: isFormData ? body : body !== undefined ? JSON.stringify(body) : undefined,
    ...rest,
  });

  const json = await res.json().catch(() => ({
    ok: false,
    error: { code: 'INTERNAL', message: "Server javobini o'qib bo'lmadi." },
  }));

  if (res.status === 401 && !skipAuthRedirect) {
    const current = window.location.pathname + window.location.search;
    if (!current.startsWith('/login') && !current.startsWith('/register')) {
      window.location.assign(`/login?next=${encodeURIComponent(current)}`);
    }
  }

  if (!res.ok || !json.ok) {
    const err = json.error || {};
    throw new ApiError(
      err.code || 'INTERNAL',
      err.message || "So'rovda xatolik yuz berdi.",
      res.status
    );
  }

  return json.data;
}
