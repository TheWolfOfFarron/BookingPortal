import React, { createContext, useState, useEffect } from 'react';

/**
 * Authentication context for managing user login state across the application.
 * Provides token, role, and authentication methods to all child components.
 */
export const AuthContext = createContext();

/**
 * AuthProvider component that wraps the application and provides authentication state.
 * Persists authentication data to localStorage for session persistence.
 * 
 * @param {Object} props
 * @param {React.ReactNode} props.children - Child components to wrap
 * @returns {JSX.Element} Context provider with authentication state
 */
export const AuthProvider = ({ children }) => {
    const [token, setToken] = useState(localStorage.getItem('jwtToken') || null);
    const [role, setRole] = useState(localStorage.getItem('userRole') || null);

    /**
     * Logs in a user by storing their JWT token and role.
     * Persists to localStorage for session persistence.
     * 
     * @param {string} newToken - JWT authentication token
     * @param {string} newRole - User role ('Client' or 'Provider')
     */
    const login = (newToken, newRole) => {
        setToken(newToken);
        setRole(newRole);
        localStorage.setItem('jwtToken', newToken);
        localStorage.setItem('userRole', newRole);
    };

    /**
     * Logs out the current user by clearing authentication state and localStorage.
     */
    const logout = () => {
        setToken(null);
        setRole(null);
        localStorage.removeItem('jwtToken');
        localStorage.removeItem('userRole');
    };

    return (
        <AuthContext.Provider value={{ token, role, login, logout, isAuthenticated: !!token }}>
            {children}
        </AuthContext.Provider>
    );
};