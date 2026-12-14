
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';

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
    let active = true;

    async function checkAuthentication() {
      try {
        const res = await adminMe();

        if (active) {
          setAdmin(res.admin);
        }
      } catch {
        if (active) {
          setAdmin(null);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    checkAuthentication();

    return () => {
      active = false;
    };
  }, []);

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
