import { useState, useCallback, useEffect } from "react";
import { toast } from "sonner";

interface User {
  id: number;
  email: string;
  username: string;
}

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
}

export function useAuth() {
  const [authState, setAuthState] = useState<AuthState>({
    user: null,
    isAuthenticated: false,
    isLoading: true,
  });

  // Initialize auth state
  const initialize = useCallback(async () => {
    try {
      const response = await fetch("/api/auth/me", {
        credentials: "include",
      });

      if (response.ok) {
        const data = await response.json();
        setAuthState({
          user: data.user,
          isAuthenticated: true,
          isLoading: false,
        });
      } else {
        // Don't log 401 errors as they're expected for unauthenticated users
        setAuthState({
          user: null,
          isAuthenticated: false,
          isLoading: false,
        });
      }
    } catch (error) {
      // Only log actual errors, not authentication failures
      if (error instanceof Error && !error.message.includes('401')) {
        console.error("Auth initialization error:", error);
      }
      setAuthState({
        user: null,
        isAuthenticated: false,
        isLoading: false,
      });
    }
  }, []);

  // Login function
  const login = useCallback(async (email: string, password: string) => {
    setAuthState(prev => ({ ...prev, isLoading: true }));

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email, password }),
        credentials: "include",
      });

      const data = await response.json();

      if (response.ok) {
        setAuthState({
          user: data.user,
          isAuthenticated: true,
          isLoading: false,
        });
        return data.user;
      } else {
        setAuthState(prev => ({ ...prev, isLoading: false }));
        throw new Error(data.message || "Login failed");
      }
    } catch (error) {
      setAuthState(prev => ({ ...prev, isLoading: false }));
      throw error;
    }
  }, []);

  // Register function
  const register = useCallback(async (email: string, username: string, password: string) => {
    setAuthState(prev => ({ ...prev, isLoading: true }));

    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email, username, password }),
        credentials: "include",
      });

      const data = await response.json();

      if (response.ok) {
        setAuthState({
          user: data.user,
          isAuthenticated: true,
          isLoading: false,
        });
        return data.user;
      } else {
        setAuthState(prev => ({ ...prev, isLoading: false }));
        if (data.errors) {
          throw new Error(data.errors.map((e: any) => e.message).join(", "));
        }
        throw new Error(data.message || "Registration failed");
      }
    } catch (error) {
      setAuthState(prev => ({ ...prev, isLoading: false }));
      throw error;
    }
  }, []);

  // Logout function
  const logout = useCallback(async () => {
    try {
      await fetch("/api/auth/logout", {
        method: "POST",
        credentials: "include",
      });
    } catch (error) {
      console.error("Logout error:", error);
    } finally {
      setAuthState({
        user: null,
        isAuthenticated: false,
        isLoading: false,
      });
    }
  }, []);

  return {
    ...authState,
    initialize,
    login,
    register,
    logout,
  };
}
