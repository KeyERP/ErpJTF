
const defaultApiBaseUrl = import.meta.env.PROD ? 'https://erpjt.duckdns.org' : '';
const configuredApiBaseUrl = (
    import.meta.env.VITE_API_URL?.trim() || defaultApiBaseUrl
).replace(/\/+$/, '');

export const apiUrl = (url: string) => {
    if (!configuredApiBaseUrl || /^(?:[a-z][a-z\d+.-]*:)?\/\//i.test(url)) {
        return url;
    }

    const path = url.startsWith('/') ? url : `/${url}`;
    const baseUrl = configuredApiBaseUrl.endsWith('/api')
        ? configuredApiBaseUrl.slice(0, -4)
        : configuredApiBaseUrl;

    return `${baseUrl}${path}`;
};

export const apiFetch = (url: string, options?: RequestInit) => fetch(apiUrl(url), options);

export const authenticatedFetch = async (url: string, options: RequestInit = {}) => {
    const token = localStorage.getItem('token');

    const headers = {
        'Content-Type': 'application/json',
        ...options.headers,
    } as HeadersInit;

    if (token) {
        (headers as any)['Authorization'] = `Bearer ${token}`;
    }

    const config = {
        ...options,
        headers,
    };

    const response = await apiFetch(url, config);

    if (response.status === 401) {
        // Token expired or invalid - clear session and redirect to login
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        window.location.href = '/login';
    }

    return response;
};
