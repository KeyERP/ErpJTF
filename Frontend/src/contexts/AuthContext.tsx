import { createContext, useContext, useState, useEffect, type ReactNode } from 'react';

interface User {
    id: number;
    email: string;
    name?: string;
    role: 'admin' | 'manager' | 'user' | 'customer' | 'supplier' | 'agent';
    agent_id?: number;
    agent_code?: string;
    assigned_warehouses?: Array<{ id: number; warehouse_code: string; warehouse_name: string; is_primary: boolean }>;
    [key: string]: any;
}

interface AuthContextType {
    user: User | null;
    token: string | null;
    login: (token: string, user: User) => void;
    logout: () => void;
    updateUser: (updatedUser: Partial<User>) => void;
    isAuthenticated: boolean;
    isAdmin: boolean;
    isManager: boolean;
    isCustomer: boolean;
    isSupplier: boolean;
    isAgent: boolean;
    isLoading: boolean;
    hasPermission: (pageId: string, activity?: string) => boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
    const [user, setUser] = useState<User | null>(null);
    const [token, setToken] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(true); // Start loading until session is restored

    useEffect(() => {
        // Restore session from localStorage
        const restoreSession = () => {
            const storedToken = localStorage.getItem('token');
            const storedUser = localStorage.getItem('user');
            if (storedToken && storedUser) {
                setToken(storedToken);
                try {
                    setUser(JSON.parse(storedUser));
                } catch (e) {
                    console.error("Failed to parse user", e);
                    localStorage.removeItem('user');
                }
            } else {
                setToken(null);
                setUser(null);
            }
        };

        restoreSession();
        setIsLoading(false);

        // Synchronize auth state across multiple browser tabs
        const handleStorageChange = (e: StorageEvent) => {
            if (e.key === 'token' || e.key === 'user') {
                restoreSession();
            }
        };

        window.addEventListener('storage', handleStorageChange);
        return () => window.removeEventListener('storage', handleStorageChange);
    }, []);

    const login = (newToken: string, newUser: User) => {
        setToken(newToken);
        setUser(newUser);
        localStorage.setItem('token', newToken);
        localStorage.setItem('user', JSON.stringify(newUser));
    };

    const updateUser = (updatedFields: Partial<User>) => {
        setUser(prev => {
            if (!prev) return prev;
            const next = { ...prev, ...updatedFields };
            localStorage.setItem('user', JSON.stringify(next));
            return next;
        });
    };

    const logout = () => {
        setToken(null);
        setUser(null);
        localStorage.removeItem('token');
        localStorage.removeItem('user');
    };

    const isAdmin = user?.role === 'admin';
    const isManager = user?.role === 'manager' || user?.role === 'admin';
    const isCustomer = user?.role === 'customer';
    const isSupplier = user?.role === 'supplier';
    const isAgent = user?.role === 'agent';

    const hasPermission = (pageId: string, activity: string = 'view'): boolean => {
        if (!user) return false;
        if (user.role === 'admin') return true;

        let perms = user.permissions;
        if (typeof perms === 'string') {
            try {
                perms = JSON.parse(perms);
            } catch (e) {
                perms = null;
            }
        }

        if (perms && typeof perms === 'object' && Object.keys(perms).length > 0) {
            const pagePerms = perms[pageId];
            if (Array.isArray(pagePerms)) {
                return pagePerms.includes(activity);
            }
            return false;
        }

        return true;
    };

    return (
        <AuthContext.Provider value={{
            user,
            token,
            login,
            logout,
            updateUser,
            isAuthenticated: !!token,
            isAdmin,
            isManager,
            isCustomer,
            isSupplier,
            isAgent,
            isLoading,
            hasPermission,
        }}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (context === undefined) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
};
