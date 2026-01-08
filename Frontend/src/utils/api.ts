
const API_BASE = '/api'; // Using proxy in vite.config or absolute path if needed. Assuming relative path works with Vite proxy.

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

    const response = await fetch(url, config);

    if (response.status === 401) {
        // Token expired or invalid
        // Optional: clear local storage and redirect
        // localStorage.removeItem('token');
        // localStorage.removeItem('user');
        // window.location.href = '/login'; 
        // For now, let's just let the component handle the error or maybe dispatch an event.
        // But to be helpful, let's log it.
        console.warn("Unauthorized access - 401");
    }

    return response;
};
