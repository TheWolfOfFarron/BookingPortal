import React, { useState } from 'react';
import { useNavigate, Link as RouterLink } from 'react-router-dom';

// Cloudscape Imports
import Form from "@cloudscape-design/components/form";
import SpaceBetween from "@cloudscape-design/components/space-between";
import Button from "@cloudscape-design/components/button";
import Container from "@cloudscape-design/components/container";
import Header from "@cloudscape-design/components/header";
import FormField from "@cloudscape-design/components/form-field";
import Input from "@cloudscape-design/components/input";
import Alert from "@cloudscape-design/components/alert";
import Box from "@cloudscape-design/components/box";
import Select from "@cloudscape-design/components/select";

/**
 * Registration component for creating new user accounts.
 * Supports both Client and Provider registration with role-specific fields.
 * Providers must include service description and pricing information.
 * 
 * @returns {JSX.Element} Registration form with role selection and validation
 */
export default function Register() {
    const [roleOption, setRoleOption] = useState({ label: "Client", value: "Client" });
    const [username, setUsername] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [service, setService] = useState('');
    const [price, setPrice] = useState('');
    
    const [message, setMessage] = useState(null);
    const [isLoading, setIsLoading] = useState(false);
    
    const navigate = useNavigate();

    const handleRegister = async (e) => {
        e.preventDefault();
        setMessage(null);

        if (password !== confirmPassword) {
            setMessage({ type: 'error', text: "Passwords do not match." });
            return;
        }

        setIsLoading(true);
        const role = roleOption.value;

        try {
            const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/auth/register`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ 
                    email, password, role, username,
                    service: role === 'Provider' ? service : null,
                    price: role === 'Provider' ? parseFloat(price) : null
                })
            });

            const data = await response.json();

            if (response.ok) {
                setMessage({ type: 'success', text: data.message || "Registration successful!" });
                setTimeout(() => navigate('/login'), 2000);
            } else {
                setMessage({ type: 'error', text: data.message || 'Registration failed' });
                setIsLoading(false);
            }
        } catch (err) {
            setMessage({ type: 'error', text: 'Failed to connect to the server.' });
            setIsLoading(false);
        }
    };

    if (isLoading && message?.type === 'success') {
        return (
            <div className="loading-overlay">
                <div className="loading-spinner"></div>
                <p style={{ color: '#545b64', fontSize: '16px' }}>Account created! Redirecting to login...</p>
            </div>
        );
    }

    return (
        <Box margin={{ top: "xxl" }} padding={{ horizontal: "l" }}>
            <div style={{ maxWidth: '600px', margin: '0 auto' }}>
                <form onSubmit={handleRegister}>
                    <Form
                        actions={
                            <SpaceBetween direction="horizontal" size="xs">
                                <Button variant="primary" loading={isLoading} formAction="submit">
                                    Create Account
                                </Button>
                            </SpaceBetween>
                        }
                    >
                        <Container header={<Header variant="h2">Register</Header>}>
                            <SpaceBetween direction="vertical" size="l">
                                
                                {message && (
                                    <Alert type={message.type} statusIconAriaLabel={message.type}>
                                        {message.text}
                                    </Alert>
                                )}

                                <FormField label="I am a:">
                                    <Select
                                        selectedOption={roleOption}
                                        onChange={({ detail }) => setRoleOption(detail.selectedOption)}
                                        options={[
                                            { label: "Client (Looking to book)", value: "Client" },
                                            { label: "Provider (Offering services)", value: "Provider" }
                                        ]}
                                    />
                                </FormField>

                                <FormField label="Username / Full Name">
                                    <Input value={username} onChange={({ detail }) => setUsername(detail.value)} />
                                </FormField>

                                {roleOption.value === 'Provider' && (
                                    <Container header={<Header variant="h3">Provider Details</Header>}>
                                        <SpaceBetween direction="vertical" size="m">
                                            <FormField label="What do you do? (Service)">
                                                <Input value={service} onChange={({ detail }) => setService(detail.value)} placeholder="e.g. Haircut" />
                                            </FormField>
                                            <FormField label="Price per session ($)">
                                                <Input type="number" value={price} onChange={({ detail }) => setPrice(detail.value)} placeholder="50.00" />
                                            </FormField>
                                        </SpaceBetween>
                                    </Container>
                                )}

                                <FormField label="Email address">
                                    <Input type="email" value={email} onChange={({ detail }) => setEmail(detail.value)} />
                                </FormField>

                                <FormField label="Password">
                                    <Input type="password" value={password} onChange={({ detail }) => setPassword(detail.value)} />
                                </FormField>

                                <FormField label="Confirm Password">
                                    <Input type="password" value={confirmPassword} onChange={({ detail }) => setConfirmPassword(detail.value)} />
                                </FormField>

                                <Box textAlign="center" color="text-body-secondary" fontSize="body-s">
                                    Already have an account? <RouterLink to="/login" style={{ color: '#0972d3', textDecoration: 'none', fontWeight: 'bold' }}>Log in here</RouterLink>
                                </Box>

                            </SpaceBetween>
                        </Container>
                    </Form>
                </form>
            </div>
        </Box>
    );
}