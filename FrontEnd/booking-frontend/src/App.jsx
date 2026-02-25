import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
// Remove Navbar import if you want it gone entirely
import Login from './components/Login';
import Register from './components/Register';
import ProviderDashboard from './components/ProviderDashboard';
import ClientHome from './components/ClientHome';

/**
 * Main application component that sets up routing and authentication context.
 * 
 * Routes:
 * - / - Redirects to login page
 * - /login - User login
 * - /register - New user registration
 * - /client-dashboard - Client appointment management (booking + viewing)
 * - /provider-dashboard - Provider schedule management
 * 
 * @returns {JSX.Element} Application root with authentication and routing
 */
export default function App() {
    return (
        <AuthProvider>
            <Router>
                {/* Remove the wrapper div here so AppLayout can be fullscreen */}
                <Routes>
                    <Route path="/" element={<Navigate to="/login" replace />} />
                    <Route path="/login" element={<Login />} />
                    <Route path="/register" element={<Register />} />
                    <Route path="/client-dashboard" element={<ClientHome />} />
                    <Route path="/provider-dashboard" element={<ProviderDashboard />} />
                </Routes>
            </Router>
        </AuthProvider>
    );
}