import React, { useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { 
    Tabs, 
    Box, 
    SpaceBetween, 
    Button, 
    Header, 
    AppLayout,
    ContentLayout 
} from "@cloudscape-design/components";
import ClientBooking from './ClientBooking';
import ClientDashboard from './ClientDashboard';

/**
 * ClientHome component serves as the main dashboard for clients.
 * Provides a tabbed interface for:
 * - Book Appointment: Create new bookings with providers
 * - Your Schedule: View and manage existing appointments
 * 
 * Includes logout functionality and uses AWS Cloudscape AppLayout for consistent UI.
 * 
 * @returns {JSX.Element} Tabbed client dashboard with booking and schedule views
 */
export default function ClientHome() {
    const { logout } = useContext(AuthContext);
    const navigate = useNavigate();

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
                            description="Manage your sessions and bookings in one place."
                        >
                            Client Dashboard
                        </Header>
                    }
                >
                    {/* Centering container */}
                    <div style={{ maxWidth: "1000px", margin: "0 auto" }}>
                        <SpaceBetween size="l">
                            <Tabs
                                tabs={[
                                    { 
                                        label: "Book New Appointment", 
                                        id: "booking", 
                                        content: <ClientBooking /> 
                                    },
                                    { 
                                        label: "My Appointments", 
                                        id: "history", 
                                        content: <ClientDashboard /> 
                                    }
                                ]}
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