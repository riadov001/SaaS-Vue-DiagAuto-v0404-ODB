import {
  createContext,
  useContext,
  useState,
  useEffect,
  type ReactNode,
} from "react";
import {
  getMe,
  login as apiLogin,
  logout as apiLogout,
  register as apiRegister,
} from "@workspace/api-client-react";
import type { User } from "@workspace/api-client-react";

export type UserRole = "superadmin" | "admin" | "technician" | "customer";

export type AuthUser = Pick<
  User,
  "id" | "email" | "name" | "phone" | "role" | "stripeCustomerId" | "createdAt"
>;

interface AuthContextType {
  user: AuthUser | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<AuthUser>;
  register: (data: {
    email: string;
    password: string;
    name: string;
    phone?: string;
  }) => Promise<void>;
  logout: () => Promise<void>;
  refetch: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const fetchUser = async () => {
    try {
      const data = await getMe();
      setUser(data as AuthUser);
    } catch {
      setUser(null);
    }
  };

  useEffect(() => {
    fetchUser().finally(() => setIsLoading(false));
  }, []);

  const login = async (email: string, password: string): Promise<AuthUser> => {
    const data = await apiLogin({ email, password });
    const loggedInUser = data.user as AuthUser;
    setUser(loggedInUser);
    return loggedInUser;
  };

  const register = async (formData: {
    email: string;
    password: string;
    name: string;
    phone?: string;
  }) => {
    const data = await apiRegister(formData);
    setUser(data.user as AuthUser);
  };

  const logout = async () => {
    await apiLogout();
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{ user, isLoading, login, register, logout, refetch: fetchUser }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}

export function useRequireAuth(allowedRoles?: UserRole[]) {
  const { user, isLoading } = useAuth();
  const isAllowed =
    !isLoading &&
    user !== null &&
    (allowedRoles ? allowedRoles.includes(user.role as UserRole) : true);
  return { user, isLoading, isAllowed };
}
