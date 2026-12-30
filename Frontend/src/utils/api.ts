export const API_URL = (import.meta.env.VITE_API_URL || '').trim().replace(/\/+$/, '');

export const buildApiUrl = (url: string): string => {
    if (!url || /^https?:\/\//i.test(url)) return url;
    const normalizedPath = url.startsWith('/') ? url : `/${url}`;
    if (!API_URL) return normalizedPath;
    if (API_URL.endsWith('/api') && (normalizedPath === '/api' || normalizedPath.startsWith('/api/'))) {
        return `${API_URL}${normalizedPath.slice(4)}`;
    }
    return `${API_URL}${normalizedPath}`;
};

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

    const response = await fetch(buildApiUrl(url), config);

    if (response.status === 401) {
        // Token expired or invalid - clear session and redirect to login
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        window.location.href = '/login';
    }

    return response;
};
