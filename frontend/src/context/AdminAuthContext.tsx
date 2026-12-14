import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { useLocation } from 'react-router-dom';
import { adminMe } from '../api/admin';
import type { AdminProfile } from '../types';

interface AdminAuthContextValue {
  admin: AdminProfile | null;
  loading: boolean;
  setAdmin: (admin: AdminProfile | null) => void;
  refresh: () => Promise<void>;
}

const AdminAuthContext = createContext<AdminAuthContextValue | undefined>(
  undefined
);

export function AdminAuthProvider({
  children,
}: {
  children: ReactNode;
}) {
  const location = useLocation();
  const isAdminRoute = location.pathname.startsWith('/admin');
  const [admin, setAdmin] = useState<AdminProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);

    try {
      const res = await adminMe();
      setAdmin(res.admin);
    } catch (error) {
      setAdmin(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isAdminRoute) {
      void refresh();
    }
  }, [isAdminRoute, refresh]);

  return (
    <AdminAuthContext.Provider
      value={{
        admin,
        loading,
        setAdmin,
        refresh,
      }}
    >
      {children}
    </AdminAuthContext.Provider>
  );
}

export function useAdminAuth() {
  const ctx = useContext(AdminAuthContext);

  if (!ctx) {
    throw new Error(
      'useAdminAuth must be used within an AdminAuthProvider'
    );
  }

  return ctx;
}
