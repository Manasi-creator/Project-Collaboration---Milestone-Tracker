import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { User, UserRole } from '../types'; 
import { apiClient } from '../services/apiClient';

interface LoginResponse {
  message: string;
  token: string;
  user: {
    id: number;
    username: string;
    role: string;
  }; 
}

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<boolean>;
  signup: (username: string, email: string, password: string, mobile?: string) => Promise<boolean>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const logout = useCallback(() => {
    setUser(null);
    localStorage.removeItem('authToken');
    localStorage.removeItem('userProfile');
    // Optional: redirect to login
    window.location.href = '/login';
  }, []);

  useEffect(() => {
    const storedUser = localStorage.getItem('userProfile');
    const token = localStorage.getItem('authToken');

    if (token && storedUser) {
      try {
        const parsedUser = JSON.parse(storedUser);
        
        // Update user state
        setUser(parsedUser);

        // Validate the token by calling /users/profile
        apiClient.get('/users/profile')
          .then(() => {
            // Token is valid.
            setIsLoading(false);
          })
          .catch((error) => {
            // Token is invalid/expired (e.g., 401 response). Force log out.
            console.error('Session validation failed. Token is invalid or expired. Logging out.', error);
            // Clear expired token and user data
            localStorage.removeItem('authToken');
            localStorage.removeItem('userProfile');
            setUser(null);
            setIsLoading(false);
          });

      } catch (error) {
        // Handle JSON parsing error if storedUser is corrupted
        console.error('Error parsing stored user data. Logging out.', error);
        localStorage.removeItem('authToken');
        localStorage.removeItem('userProfile');
        setUser(null);
        setIsLoading(false); // Ensure loading stops on error
      }
    } else {
      setIsLoading(false); // Stop loading if no token is found
    }
  }, []);

  const login = async (email: string, password: string): Promise<boolean> => {
    try {
      const response = await apiClient.post<LoginResponse>('/users/login', {
        Email: email,
        Password: password,
      });

      const data = response.data;
      
      localStorage.setItem('authToken', data.token);

      const loggedInUser: User = { 
          id: data.user.id.toString(),
          username: data.user.username,
          email: email,
          role: data.user.role as UserRole,
      };

      setUser(loggedInUser);
      localStorage.setItem('userProfile', JSON.stringify(loggedInUser));
      
      return true;

    } catch (error: any) {
      console.error('API Login Failed:', error);
      // Log more detailed error information
      if (error.response) {
        // Server responded with error status
        console.error('Error Response:', error.response.status, error.response.data);
      } else if (error.request) {
        // Request was made but no response received (network/CORS issue)
        console.error('Network Error - No response received:', error.request);
        console.error('This might be a CORS issue or the backend server is not running');
      } else {
        // Something else happened
        console.error('Error setting up request:', error.message);
      }
      return false;
    }
  };

  const signup = async (username: string, email: string, password: string, mobile?: string): Promise<boolean> => {
    try {
      const response = await apiClient.post<LoginResponse>('/users/register', {
        Username: username,
        Email: email,
        Password: password,
        Mobile: mobile,
      });

      const data = response.data;
      
      // Log the user in immediately after signup
      localStorage.setItem('authToken', data.token);

      const loggedInUser: User = { 
          id: data.user.id.toString(),
          username: data.user.username,
          email: email,
          role: data.user.role as UserRole,
      };

      setUser(loggedInUser);
      localStorage.setItem('userProfile', JSON.stringify(loggedInUser));
      
      return true;

    } catch (error) {
      console.error('API Signup Failed:', error);
      return false;
    }
  };

  return (
    <AuthContext.Provider value={{ user, isLoading, login, signup, logout }}>
      {/* Only render children when loading is complete */}
      {!isLoading && children}
      {isLoading && <div>Loading session...</div>}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}