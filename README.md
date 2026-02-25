# BookingPortal - Appointment Booking System

## Overview

**BookingPortal** is a full-stack appointment booking application that connects clients with service providers. Clients can browse available providers, book time slots, reschedule, or cancel appointments. Providers can manage their bookings and see client information in real-time.

### Key Features
- **User Authentication**: JWT-based login/registration with role-based access (Client/Provider)
- **Provider Browsing**: Clients can view all available providers with service details and pricing
- **Slot Selection**: Dynamic 30-minute time slots with real-time availability checking
- **Appointment Management**: Clients can reschedule or cancel their bookings; providers can cancel appointments
- **Responsive UI**: Clean, Tailwind CSS-based interface built with React

---

## Tech Stack

### Backend
- **Framework**: ASP.NET Core 10.0
- **Database**: MongoDB (NoSQL)
- **Authentication**: JWT (JSON Web Tokens) with BCrypt password hashing
- **ORM/Driver**: MongoDB C# Driver

### Frontend
- **Framework**: React 19.2 with Vite 7.3.1
- **Routing**: React Router v7
- **UI Library**: AWS Cloudscape Design System
- **Styling**: Tailwind CSS
- **Date Handling**: date-fns
- **HTTP Client**: Fetch API with Bearer token authentication

### Testing
- **Backend**: xUnit, Moq, Coverlet (code coverage)
- **Frontend**: Vitest, React Testing Library, jsdom

---

## AI Tools Used

This project was built with assistance from **GitHub Copilot** (powered by Claude Haiku 4.5). Copilot was used for:
- Scaffolding API endpoints in C#
- React component structure and hooks
- JWT token generation and validation logic
- MongoDB query building and data filtering


---



### The Problem
When providers viewed their appointments dashboard, the client names appeared as empty strings instead of displaying the actual client names. The API was returning `ClientId` and `ProviderId` as raw MongoDB ObjectIds, but the frontend had no way to resolve these IDs to human-readable names.

### Initial Approach (Hallucination)
During the transition to the AWS Cloudscape Design System, the AI initially prioritized visual aesthetics over structural stability. It suggested a "clean" layout by removing core root containers and global CSS resets to eliminate a dark sidebar, which inadvertently broke the React rendering tree. This led to a "white screen" failure because the enterprise-grade components required a strict parent-child hierarchy to calculate viewport dimensions correctly.

### Solution
**Prompted refinement**: By providing direct feedback on the rendering failure and sharing real-time screenshots, I steered the AI away from shallow CSS fixes toward a stable, full-stack layout. We successfully restructured the app using the AppLayout component as the root, ensuring the UI filled the entire screen while maintaining a minimal, high-contrast white background that adhered to Cloudscape's strict design principles.

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/login` | Login user |
| POST | `/api/auth/register` | Register new user |
| GET | `/api/auth/providers` | List all providers |
| POST | `/api/bookings` | Create booking |
| GET | `/api/bookings/my-appointments` | Get user's appointments |
| PUT | `/api/bookings/{id}` | Reschedule appointment |
| DELETE | `/api/bookings/{id}` | Cancel appointment |
| GET | `/api/bookings/provider/{providerId}` | Get provider's booked slots |

---

## Testing

**Test Coverage:**
- User registration validation
- Login authentication
- Booking creation and authorization
- Appointment cancellation permissions
- Provider slot availability



## Project Structure

```
root/
├── BookingPortal.Api/              # Backend API
│   ├── AuthController.cs           # Auth endpoints
│   ├── BookingController.cs        # Booking endpoints
│   ├── MongoDbService.cs           # MongoDB service layer
│   ├── User.cs                     # User & Booking models
│   └── Program.cs                  # App configuration
│
├── BookingPortal.Api.Tests/        # Backend tests
│   ├── AuthControllerTests.cs      # Auth endpoint tests
│   └── BookingControllerTests.cs   # Booking endpoint tests
│
└── FrontEnd/booking-frontend/      # React Frontend
    └── src/
        ├── components/             # UI components
        │   ├── ClientBooking.jsx   # Booking interface
        │   ├── ClientDashboard.jsx # Client appointments
        │   ├── ProviderDashboard.jsx # Provider schedule
        │   ├── Login.jsx           # Login form
        │   └── Register.jsx        # Registration form
        ├── context/
        │   └── AuthContext.jsx     # Auth state management
        ├── test/                   # Vitest tests
        │   ├── Login.test.jsx
        │   ├── AuthContext.test.jsx
        │   ├── ClientDashboard.test.jsx
        │   └── ProviderDashboard.test.jsx
        └── App.jsx                 # Main app component
```
