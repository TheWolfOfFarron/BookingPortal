import React, { useState, useContext } from 'react';
import { useNavigate, Link as RouterLink } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';


import Form from "@cloudscape-design/components/form";
import SpaceBetween from "@cloudscape-design/components/space-between";
import Button from "@cloudscape-design/components/button";
import Container from "@cloudscape-design/components/container";
import Header from "@cloudscape-design/components/header";
import FormField from "@cloudscape-design/components/form-field";
import Input from "@cloudscape-design/components/input";
import Box from "@cloudscape-design/components/box";

/**
 * Login component that handles user authentication.
 * Validates credentials and redirects users to their respective dashboards.
 * 
 * @returns {JSX.Element} Login form with email and password fields
 */
export default function Login() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    
    const { login } = useContext(AuthContext);
    const navigate = useNavigate();

    const handleLogin = async (e) => {
        e.preventDefault();
        setError('');
        setIsLoading(true);

        try {
            const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/auth/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password })
            });

            if (!response.ok) {
                const data = await response.json();
                setError(data.message || 'Login failed');
                setIsLoading(false);
                return;
            }

            const data = await response.json();
            login(data.token, data.role);
            
            // Show loading state while navigating
            await new Promise(resolve => setTimeout(resolve, 500));
            navigate(data.role === 'Provider' ? '/provider-dashboard' : '/client-dashboard');
        } catch (err) {
            setError('Failed to connect to the server.');
            setIsLoading(false);
        }
    };

    if (isLoading) {
        return (
            <div className="loading-overlay">
                <div className="loading-spinner"></div>
                <p style={{ color: '#545b64', fontSize: '16px' }}>Signing you in...</p>
            </div>
        );
    }

    return (
        <Box margin={{ top: "xxl" }} padding={{ horizontal: "l" }}>
            <div style={{ maxWidth: '500px', margin: '0 auto' }}>
                <form onSubmit={handleLogin}>
                    <Form
                        actions={
                            <SpaceBetween direction="horizontal" size="xs">
                                <Button variant="primary" loading={isLoading} formAction="submit">
                                    Login
                                </Button>
                            </SpaceBetween>
                        }
                        errorText={error}
                    >
                        <Container
                            header={<Header variant="h2">Sign In to BookingPortal</Header>}
                        >
                            <SpaceBetween direction="vertical" size="l">
                                <FormField label="Email address">
                                    <Input 
                                        value={email} 
                                        onChange={({ detail }) => setEmail(detail.value)} 
                                        placeholder="email@example.com"
                                        type="email"
                                    />
                                </FormField>
                                <FormField label="Password">
                                    <Input 
                                        value={password} 
                                        onChange={({ detail }) => setPassword(detail.value)} 
                                        placeholder="••••••••"
                                        type="password"
                                    />
                                </FormField>
                                
                                <Box textAlign="center" color="text-body-secondary" fontSize="body-s">
                                    Don't have an account? <RouterLink to="/register" style={{ color: '#0972d3', textDecoration: 'none', fontWeight: 'bold' }}>Register here</RouterLink>
                                </Box>
                            </SpaceBetween>
                        </Container>
                    </Form>
                </form>
            </div>
        </Box>
    );
}