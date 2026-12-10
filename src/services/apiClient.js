const API_BASE_URL = (
    import.meta.env.VITE_API_URL || "http://localhost:3000/api/v1"
).replace(/\/+$/, "");

// Access Token almacenado ÚNICAMENTE en memoria (nunca en localStorage ni sessionStorage)
let inMemoryAccessToken = null;
let refreshPromise = null;
let initialRestorePromise = null;
let authFailureHandler = null;
let tokenChangeHandler = null;

export function getApiBaseUrl() {
    return API_BASE_URL;
}

export function getAccessToken() {
    return inMemoryAccessToken;
}

export function setAccessToken(token) {
    inMemoryAccessToken = token || null;
    if (tokenChangeHandler) {
        tokenChangeHandler(inMemoryAccessToken);
    }
}

export function clearAccessToken() {
    inMemoryAccessToken = null;
    initialRestorePromise = null;
    if (tokenChangeHandler) {
        tokenChangeHandler(null);
    }
}

export function registerAuthHandlers({ onTokenChange, onAuthFailure }) {
    tokenChangeHandler = onTokenChange || null;
    authFailureHandler = onAuthFailure || null;
}

function buildUrl(path) {
    if (/^https?:\/\//i.test(path)) return path;
    const normalizedPath = path.startsWith("/") ? path : `/${path}`;
    return `${API_BASE_URL}${normalizedPath}`;
}

async function parseResponseBody(response) {
    if (response.status === 204) return null;
    const contentType = response.headers.get("content-type") || "";
    if (!contentType.includes("application/json")) return null;
    try {
        return await response.json();
    } catch {
        return null;
    }
}

function buildHttpError(response, body) {
    const message =
        body?.error?.message ||
        body?.message ||
        `Error HTTP ${response.status}`;
    const error = new Error(message);
    error.status = response.status;
    error.code = body?.error?.code || "HTTP_ERROR";
    return error;
}

/**
 * Ejecuta POST /api/v1/auth/refresh usando una promesa compartida
 * para evitar múltiples rotaciones concurrentes ante respuestas 401 simultáneas.
 */
export async function refreshAccessToken() {
    if (refreshPromise) {
        return refreshPromise;
    }

    refreshPromise = (async () => {
        const response = await fetch(buildUrl("/auth/refresh"), {
            method: "POST",
            credentials: "include",
            headers: {
                Accept: "application/json",
            },
        });

        const body = await parseResponseBody(response);
        if (!response.ok || !body?.data?.accessToken) {
            clearAccessToken();
            throw buildHttpError(response, body);
        }

        setAccessToken(body.data.accessToken);
        return body.data;
    })().finally(() => {
        refreshPromise = null;
    });

    return refreshPromise;
}

/**
 * Restaura sesión silenciosamente al iniciar la app compartiendo la promesa
 * para que React StrictMode no dispare dos rotaciones simultáneas del refresh token.
 */
export async function restoreSessionOnce() {
    if (initialRestorePromise) {
        return initialRestorePromise;
    }

    initialRestorePromise = refreshAccessToken().catch(() => null);
    return initialRestorePromise;
}

export async function apiRequest(path, options = {}) {
    const {
        method = "GET",
        body,
        headers = {},
        skipAuthRefresh = false,
        _retried = false,
    } = options;

    const requestHeaders = {
        Accept: "application/json",
        ...headers,
    };

    const token = getAccessToken();
    if (token && !requestHeaders.Authorization) {
        requestHeaders.Authorization = `Bearer ${token}`;
    }

    let serializedBody = body;
    if (body !== undefined && body !== null && !(body instanceof FormData)) {
        requestHeaders["Content-Type"] = "application/json";
        serializedBody = typeof body === "string" ? body : JSON.stringify(body);
    }

    const response = await fetch(buildUrl(path), {
        method,
        credentials: "include",
        headers: requestHeaders,
        ...(serializedBody !== undefined ? { body: serializedBody } : {}),
    });

    if (response.status === 401 && !skipAuthRefresh && !_retried) {
        try {
            await refreshAccessToken();
            return apiRequest(path, {
                ...options,
                _retried: true,
            });
        } catch (refreshError) {
            clearAccessToken();
            if (authFailureHandler) {
                authFailureHandler();
            }
            throw refreshError;
        }
    }

    const responseBody = await parseResponseBody(response);

    if (!response.ok) {
        throw buildHttpError(response, responseBody);
    }

    return responseBody ?? { data: null };
}

export const apiClient = {
    get: (path, options) => apiRequest(path, { ...options, method: "GET" }),
    post: (path, body, options) => apiRequest(path, { ...options, method: "POST", body }),
    put: (path, body, options) => apiRequest(path, { ...options, method: "PUT", body }),
    patch: (path, body, options) => apiRequest(path, { ...options, method: "PATCH", body }),
    delete: (path, options) => apiRequest(path, { ...options, method: "DELETE" }),
};
