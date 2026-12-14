import { createContext, useContext, useState } from 'react';
import { loginRequest, registerRequest, signupVerifyOtp } from '../api/auth';

const TOKEN_KEY = 'evently_token';
const USER_KEY = 'evently_user';

const AuthContext = createContext(null);

function readStoredUser() {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY));
  const [user, setUser] = useState(() => readStoredUser());

  const login = async (credentials) => {
    const data = await loginRequest(credentials);
    localStorage.setItem(TOKEN_KEY, data.access_token);
    localStorage.setItem(USER_KEY, JSON.stringify(data.user));
    setToken(data.access_token);
    setUser(data.user);
    return data.user;
  };

  const register = async (payload) => {
    return registerRequest(payload);
  };

  const completeOtpSignup = async (payload) => {
    const data = await signupVerifyOtp(payload);
    localStorage.setItem(TOKEN_KEY, data.access_token);
    localStorage.setItem(USER_KEY, JSON.stringify(data.user));
    setToken(data.access_token);
    setUser(data.user);
    return data.user;
  };

  const loginAsDemo = async () => {
    const demoCredentials = {
      email: 'demo@evently.com',
      password: 'DemoUser123!',
    };
    try {
      return await login(demoCredentials);
    } catch {
      try {
        await register({
          name: 'Demo User',
          ...demoCredentials,
        });
      } catch {
        // Ignore 409 if demo account was already created
      }
      return login(demoCredentials);
    }
  };

  const logout = () => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        token,
        user,
        isAuthenticated: Boolean(token && user),
        login,
        register,
        completeOtpSignup,
        loginAsDemo,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
