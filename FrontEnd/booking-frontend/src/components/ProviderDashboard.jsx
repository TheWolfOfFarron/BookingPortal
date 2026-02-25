import React, { useState, useEffect, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { format } from 'date-fns';

// Cloudscape Imports
import Table from "@cloudscape-design/components/table";
import Box from "@cloudscape-design/components/box";
import SpaceBetween from "@cloudscape-design/components/space-between";
import Button from "@cloudscape-design/components/button";
import Header from "@cloudscape-design/components/header";
import Alert from "@cloudscape-design/components/alert";
import AppLayout from "@cloudscape-design/components/app-layout";
import ContentLayout from "@cloudscape-design/components/content-layout";

/**
 * ProviderDashboard component displays the schedule for a logged-in provider.
 * Features:
 * - View all appointments with client names and times
 * - Cancel appointments if needed
 * - See chronologically sorted upcoming appointments
 * - Logout functionality
 * 
 * @returns {JSX.Element} Provider schedule dashboard with appointment management
 */
export default function ProviderDashboard() {
    const { token, logout } = useContext(AuthContext);
    const navigate = useNavigate();
    const [appointments, setAppointments] = useState([]);
    const [message, setMessage] = useState(null);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        const fetchAppointments = async () => {
            try {
                const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/bookings/my-appointments`, {
                    headers: { 'Authorization': `Bearer ${token}` }
                });
                if (response.ok) {
                    setAppointments(await response.json());
                }
            } catch (error) {
                setMessage({ type: 'error', text: "Failed to load appointments." });
            } finally {
                setIsLoading(false);
            }
        };
        fetchAppointments();
    }, [token]);

    if (isLoading) {
        return (
            <div className="loading-overlay">
                <div className="loading-spinner"></div>
                <p style={{ color: '#545b64', fontSize: '16px' }}>Loading your appointments...</p>
            </div>
        );
    }

    const handleDelete = async (id) => {
        if (!window.confirm("Cancel this appointment?")) return;
        
        try {
            const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/bookings/${id}`, {
                method: 'DELETE',
                headers: { 'Authorization': `Bearer ${token}` }
            });

            if (response.ok) {
                setMessage({ type: 'success', text: "Appointment cancelled successfully." });
                setAppointments(prev => prev.filter(app => app.id !== id));
            } else {
                setMessage({ type: 'error', text: "Failed to cancel appointment." });
            }
        } catch (error) {
            setMessage({ type: 'error', text: "Network error occurred." });
        }
    };

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    return (
        <AppLayout
            navigationHide={true}
            toolsHide={true}
            contentType="dashboard"
            content={
                <ContentLayout
                    header={
                        <Header 
                            variant="h1" 
                            description="Manage your client appointments and schedule."
                        >
                            Provider Dashboard
                        </Header>
                    }
                >
                    <div style={{ maxWidth: "1000px", margin: "0 auto" }}>
                        <SpaceBetween size="l">
                            {message && (
                                <Alert
                                    type={message.type}
                                    statusIconAriaLabel={message.type}
                                    dismissible
                                    onDismiss={() => setMessage(null)}
                                >
                                    {message.text}
                                </Alert>
                            )}

                            <Table
                                loading={isLoading}
                                loadingText="Loading appointments..."
                                columnDefinitions={[
                                    {
                                        id: "client",
                                        header: "Client Name",
                                        cell: item => <strong>{item.clientName}</strong>,
                                        sortingField: "clientName"
                                    },
                                    {
                                        id: "date",
                                        header: "Date",
                                        cell: item => format(new Date(item.startTimeUtc), 'PPP'),
                                    },
                                    {
                                        id: "time",
                                        header: "Time",
                                        cell: item => format(new Date(item.startTimeUtc), 'p'),
                                    },
                                    {
                                        id: "actions",
                                        header: "Actions",
                                        cell: item => (
                                            <Button 
                                                onClick={() => handleDelete(item.id)}
                                                iconName="remove"
                                            >
                                                Delete
                                            </Button>
                                        )
                                    }
                                ]}
                                items={appointments}
                                trackBy="id"
                                empty={
                                    <Box margin={{ vertical: "xs" }} textAlign="center" color="inherit">
                                        <SpaceBetween size="m">
                                            <b>No upcoming appointments</b>
                                        </SpaceBetween>
                                    </Box>
                                }
                                header={
                                    <Header counter={`(${appointments.length})`}>
                                        Provider Schedule
                                    </Header>
                                }
                            />

                            <Box textAlign="center" margin={{ top: "xxl" }}>
                                <Button variant="primary" onClick={handleLogout}>
                                    Sign out of session
                                </Button>
                            </Box>
                        </SpaceBetween>
                    </div>
                </ContentLayout>
            }
        />
    );
}