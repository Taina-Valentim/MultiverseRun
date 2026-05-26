import React, { createContext, useContext, useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoadingAuth, setIsLoadingAuth] = useState(true);

  useEffect(() => {
    const checkSession = async () => {
      try {
        const profile = await base44.auth.me();
        if (profile) {
          setUser(profile);
          setIsAuthenticated(true);
        } else {
          setUser(null);
          setIsAuthenticated(false);
        }
      } catch (error) {
        console.error("Erro ao checar sessão:", error);
      } finally {
        setIsLoadingAuth(false);
      }
    };

    checkSession();
  }, []);

  const login = async (email, password) => {
    setIsLoadingAuth(true);
    const result = await base44.auth.login(email, password);
    
    if (result.success) {
      setUser(result.profile);
      setIsAuthenticated(true);
      setIsLoadingAuth(false);
      return { success: true };
    }
    
    setIsLoadingAuth(false);
    return { success: false, error: result.error || "Erro de autenticação." };
  };

  const logout = async () => {
    setIsLoadingAuth(true);
    await base44.auth.logout();
    setUser(null);
    setIsAuthenticated(false);
    setIsLoadingAuth(false);
  };

  const register = async (name, email, password) => {
    setIsLoadingAuth(true);
    const result = await base44.auth.register(name, email, password);
    
    if (result.success) {
      // Faz o auto-login após criar a conta
      const loginResult = await base44.auth.login(email, password);
      if (loginResult.success) {
        setUser(loginResult.profile);
        setIsAuthenticated(true);
      }
    }
    
    setIsLoadingAuth(false);
    return result;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated,
        isLoadingAuth,
        login,
        logout,
        register
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);