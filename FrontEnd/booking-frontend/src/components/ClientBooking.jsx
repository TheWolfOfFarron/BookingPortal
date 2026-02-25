import React, { useState, useEffect, useContext, useMemo } from 'react';
import { AuthContext } from '../context/AuthContext';
import { format, addMinutes, startOfDay, endOfDay } from 'date-fns';
import { Container, Header, FormField, Select, DatePicker, Grid, Button, SpaceBetween, Box, Alert, StatusIndicator } from "@cloudscape-design/components";

/**
 * ClientBooking component allows clients to book appointments with providers.
 * Features:
 * - Browse available providers with service details and pricing
 * - Select appointment date and time slot
 * - Real-time availability checking to prevent double-booking
 * - 30-minute appointment slots from 9 AM to 5 PM
 * 
 * @returns {JSX.Element} Booking interface with provider selection and time slot picker
 */
export default function ClientBooking() {
    const { token } = useContext(AuthContext);
    const [providers, setProviders] = useState([]);
    const [selectedProviderOption, setSelectedProviderOption] = useState(null);
    const [selectedDate, setSelectedDate] = useState(format(new Date(), "yyyy-MM-dd"));
    const [bookedSlots, setBookedSlots] = useState([]);
    const [message, setMessage] = useState(null);
    const [isLoading, setIsLoading] = useState(false);
    const [isInitialLoading, setIsInitialLoading] = useState(true);
    const [selectedSlot, setSelectedSlot] = useState(null);

    useEffect(() => {
        const fetchProviders = async () => {
            try {
                const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/auth/providers`, {
                    headers: { 'Authorization': `Bearer ${token}` }
                });
                if (response.ok) {
                    const data = await response.json();
                    setProviders(data.map(p => ({
                        label: p.name, value: p.id, description: `${p.service} - $${p.price}`
                    })));
                } else {
                    setMessage({ type: 'error', text: 'Failed to load providers.' });
                }
            } catch (error) {
                setMessage({ type: 'error', text: 'Network error occurred.' });
            } finally {
                setIsInitialLoading(false);
            }
        };
        fetchProviders();
    }, [token]);

    useEffect(() => {
        if (!selectedProviderOption) return;
        const fetchAvailability = async () => {
            try {
                const startUtc = startOfDay(new Date(selectedDate)).toISOString();
                const endUtc = endOfDay(new Date(selectedDate)).toISOString();
                const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/bookings/provider/${selectedProviderOption.value}?startUtc=${startUtc}&endUtc=${endUtc}`);
                if (response.ok) {
                    setBookedSlots(await response.json());
                    setSelectedSlot(null);
                } else {
                    setMessage({ type: 'error', text: 'Failed to load availability.' });
                }
            } catch (error) {
                setMessage({ type: 'error', text: 'Network error occurred.' });
            }
        };
        fetchAvailability();
    }, [selectedDate, selectedProviderOption]);

    const availableSlots = useMemo(() => {
        let slots = [];
        let currentTime = new Date(selectedDate + "T09:00:00");
        const endTime = new Date(selectedDate + "T17:00:00");
        const bookedTimestamps = bookedSlots.map(d => new Date(d).getTime());
        while (currentTime < endTime) {
            if (!bookedTimestamps.includes(currentTime.getTime())) slots.push(new Date(currentTime));
            currentTime = addMinutes(currentTime, 30);
        }
        return slots;
    }, [selectedDate, bookedSlots]);

    const handleConfirmBooking = async () => {
        if (!selectedSlot) return;
        
        setIsLoading(true);
        setMessage(null);
        
        try {
            const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/bookings`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                body: JSON.stringify({ ProviderId: selectedProviderOption.value, StartTimeUtc: selectedSlot.toISOString() })
            });
            
            const data = await response.json();
            
            if (response.ok) {
                setMessage({ type: 'success', text: data.message || "Booked successfully!" });
                setBookedSlots(prev => [...prev, selectedSlot.toISOString()]);
                setSelectedSlot(null);
            } else {
                setMessage({ type: 'error', text: data.message || 'Failed to book appointment.' });
            }
        } catch (error) {
            setMessage({ type: 'error', text: 'Network error occurred.' });
        } finally {
            setIsLoading(false);
        }
    };

    if (isInitialLoading) {
        return (
            <Box margin={{ top: "m" }} textAlign="center">
                <SpaceBetween size="m">
                    <div className="loading-spinner" style={{ margin: '0 auto' }}></div>
                    <p>Loading providers...</p>
                </SpaceBetween>
            </Box>
        );
    }

    return (
        <Box margin={{ top: "m" }}>
            <SpaceBetween size="l">
                {message && <Alert type={message.type} dismissible onDismiss={() => setMessage(null)}>{message.text}</Alert>}
                <Container header={<Header variant="h2">Select Professional & Date</Header>}>
                    <Grid gridDefinition={[{ colspan: 6 }, { colspan: 6 }]}>
                        <FormField label="Professional"><Select selectedOption={selectedProviderOption} onChange={({ detail }) => setSelectedProviderOption(detail.selectedOption)} options={providers} /></FormField>
                        <FormField label="Date"><DatePicker onChange={({ detail }) => setSelectedDate(detail.value)} value={selectedDate} /></FormField>
                    </Grid>
                </Container>
                {selectedProviderOption && (
                    <Container header={<Header variant="h2">Available Slots</Header>}>
                        {availableSlots.length === 0 ? <StatusIndicator type="warning">No slots available.</StatusIndicator> : (
                            <SpaceBetween size="m">
                                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))', gap: '10px' }}>
                                    {availableSlots.map((slot, i) => (
                                        <Button key={i} variant={selectedSlot?.getTime() === slot.getTime() ? "primary" : "normal"} onClick={() => setSelectedSlot(slot)}>{format(slot, 'h:mm a')}</Button>
                                    ))}
                                </div>
                                <Box float="right"><Button variant="primary" disabled={!selectedSlot} loading={isLoading} onClick={handleConfirmBooking}>Confirm Booking</Button></Box>
                            </SpaceBetween>
                        )}
                    </Container>
                )}
            </SpaceBetween>
        </Box>
    );
}