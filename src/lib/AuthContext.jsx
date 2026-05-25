import React, { createContext, useContext, useEffect, useState } from "react";
import { base44 } from "@/api/base44Client"; // Importe o client que atualizamos

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoadingAuth, setIsLoadingAuth] = useState(true); // Começa true para checar a sessão

  // Verifica se o usuário já está logado ao abrir o app
  useEffect(() => {
    const checkSession = async () => {
      try {
        const profile = await base44.auth.me();
        if (profile) {
          setUser(profile);
          setIsAuthenticated(true);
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
    const profile = await base44.auth.login(email, password);
    
    if (profile) {
      setUser(profile);
      setIsAuthenticated(true);
      setIsLoadingAuth(false);
      return { success: true };
    }
    
    setIsLoadingAuth(false);
    return { success: false, error: "E-mail ou senha incorretos." };
  };

  const logout = async () => {
    await base44.auth.logout();
    setUser(null);
    setIsAuthenticated(false);
  };

  const register = async (name, email, password) => {
    setIsLoadingAuth(true);
    const result = await base44.auth.register(name, email, password);
    
    if (result.success) {
      // Opcional: já fazer o login automático do usuário aqui
      await login(email, password); 
    } else {
      setIsLoadingAuth(false);
    }
    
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
        register // <--- Não esqueça de exportar aqui!
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);