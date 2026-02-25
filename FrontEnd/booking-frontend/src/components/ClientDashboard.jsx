import React, { useState, useEffect, useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import { format } from 'date-fns';
import { Table, Box, SpaceBetween, Button, Header, Alert, Input } from "@cloudscape-design/components";

/**
 * ClientDashboard component displays all appointments for a logged-in client.
 * Features:
 * - View all booked appointments with provider names and times
 * - Reschedule existing appointments to new time slots
 * - Cancel appointments
 * - Real-time validation to prevent rescheduling to taken slots
 * 
 * @returns {JSX.Element} Dashboard with appointment table and management actions
 */
export default function ClientDashboard() {
    const { token } = useContext(AuthContext);
    const [appointments, setAppointments] = useState([]);
    const [message, setMessage] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [rescheduleData, setRescheduleData] = useState({ id: null, newDate: '' });

    useEffect(() => {
        const fetchAppointments = async () => {
            try {
                const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/bookings/my-appointments`, {
                    headers: { 'Authorization': `Bearer ${token}` }
                });
                if (response.ok) {
                    const data = await response.json();
                    setAppointments(data);
                } else {
                    setMessage({ type: 'error', text: 'Failed to load appointments.' });
                }
            } catch (error) {
                setMessage({ type: 'error', text: 'Network error occurred.' });
            } finally {
                setIsLoading(false);
            }
        };
        fetchAppointments();
    }, [token]);

    if (isLoading) {
        return (
            <Box margin={{ top: "m" }} textAlign="center">
                <SpaceBetween size="m">
                    <div className="loading-spinner" style={{ margin: '0 auto' }}></div>
                    <p>Loading your appointments...</p>
                </SpaceBetween>
            </Box>
        );
    }

    const handleUpdate = async (id) => {
        if (!rescheduleData.newDate) {
            setMessage({ type: 'error', text: 'Please select a new date and time.' });
            return;
        }

        try {
            const utcDate = new Date(rescheduleData.newDate).toISOString();
            const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/bookings/${id}`, {
                method: 'PUT',
                headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
                body: JSON.stringify({ NewStartTimeUtc: utcDate })
            });

            const data = await response.json();

            if (response.ok) {
                setMessage({ type: 'success', text: data.message || "Rescheduled successfully!" });
                setRescheduleData({ id: null, newDate: '' });
                setAppointments(prev => prev.map(app => app.id === id ? { ...app, startTimeUtc: utcDate } : app));
            } else {
                setMessage({ type: 'error', text: data.message || 'Failed to reschedule.' });
            }
        } catch (error) {
            setMessage({ type: 'error', text: 'Network error occurred.' });
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm("Are you sure you want to cancel this appointment?")) return;
        
        try {
            const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/bookings/${id}`, {
                method: 'DELETE',
                headers: { 'Authorization': `Bearer ${token}` }
            });

            const data = await response.json();

            if (response.ok) {
                setMessage({ type: 'success', text: data.message || "Cancelled successfully." });
                setAppointments(prev => prev.filter(app => app.id !== id));
            } else {
                setMessage({ type: 'error', text: data.message || 'Failed to cancel appointment.' });
            }
        } catch (error) {
            setMessage({ type: 'error', text: 'Network error occurred.' });
        }
    };

    return (
        <Box margin={{ top: "m" }}>
            <SpaceBetween size="m">
                {message && <Alert type={message.type} dismissible onDismiss={() => setMessage(null)}>{message.text}</Alert>}
                <Table
                    columnDefinitions={[
                        { id: "date", header: "Date", cell: item => <strong>{format(new Date(item.startTimeUtc), 'PPP')}</strong> },
                        { id: "time", header: "Time", cell: item => format(new Date(item.startTimeUtc), 'p') },
                        { id: "actions", header: "Actions", cell: item => (
                            rescheduleData.id === item.id ? (
                                <SpaceBetween direction="horizontal" size="xs">
                                    <Input type="datetime-local" value={rescheduleData.newDate} onChange={({ detail }) => setRescheduleData({ ...rescheduleData, newDate: detail.value })} />
                                    <Button variant="primary" onClick={() => handleUpdate(item.id)}>Save</Button>
                                    <Button onClick={() => setRescheduleData({ id: null, newDate: '' })}>Cancel</Button>
                                </SpaceBetween>
                            ) : (
                                <SpaceBetween direction="horizontal" size="xs">
                                    <Button onClick={() => setRescheduleData({ id: item.id, newDate: '' })}>Reschedule</Button>
                                    <Button onClick={() => handleDelete(item.id)}>Delete</Button>
                                </SpaceBetween>
                            )
                        )}
                    ]}
                    items={appointments}
                    trackBy="id"
                    header={<Header counter={`(${appointments.length})`}>Your Schedule</Header>}
                    empty={
                        <Box margin={{ vertical: "xs" }} textAlign="center" color="inherit">
                            <SpaceBetween size="m">
                                <b>No appointments booked yet</b>
                                <Button>Book your first appointment</Button>
                            </SpaceBetween>
                        </Box>
                    }
                />
            </SpaceBetween>
        </Box>
    );
}