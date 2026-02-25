using MongoDB.Bson;
using MongoDB.Bson.Serialization.Attributes;

/// <summary>
/// Represents a user in the booking system (either a Client or Provider).
/// </summary>
public class User
{
    /// <summary>MongoDB document ID</summary>
    [BsonId]
    [BsonRepresentation(BsonType.ObjectId)]
    public string? Id { get; set; }
    
    /// <summary>User's email address (used for login)</summary>
    public string? Email { get; set; }
    
    /// <summary>BCrypt hashed password</summary>
    public string? PasswordHash { get; set; }
    
    /// <summary>User role: "Client" or "Provider"</summary>
    public string? Role { get; set; }
    
    /// <summary>Display name for the user</summary>
    public string? Username { get; set; }
    
    /// <summary>Service description (Providers only)</summary>
    public string? Service { get; set; }
    
    /// <summary>Price per appointment (Providers only)</summary>
    public decimal? Price { get; set; }
}

/// <summary>
/// Represents an appointment booking between a client and provider.
/// Has a unique constraint on (ProviderId, StartTimeUtc) to prevent double-booking.
/// </summary>
public class Booking
{
    /// <summary>MongoDB document ID</summary>
    [BsonId]
    [BsonRepresentation(BsonType.ObjectId)]
    public string? Id { get; set; }
    
    /// <summary>ID of the service provider</summary>
    [BsonRepresentation(BsonType.ObjectId)]
    public string? ProviderId { get; set; }
    
    /// <summary>ID of the client who booked the appointment</summary>
    [BsonRepresentation(BsonType.ObjectId)]
    public string? ClientId { get; set; }
    
    /// <summary>Appointment start time in UTC</summary>
    public DateTime StartTimeUtc { get; set; }
    
    /// <summary>Appointment end time in UTC (typically 30 minutes after start)</summary>
    public DateTime EndTimeUtc { get; set; }
}

/// <summary>
/// Outbox pattern event for eventual consistency (future enhancement).
/// Currently not used in the application.
/// </summary>
public class OutboxEvent
{
    /// <summary>MongoDB document ID</summary>
    [BsonId]
    [BsonRepresentation(BsonType.ObjectId)]
    public string? Id { get; set; }
    
    /// <summary>Type of event (e.g., "BookingCreated", "BookingCancelled")</summary>
    public string? EventType { get; set; }
    
    /// <summary>JSON payload containing event data</summary>
    public string? Payload { get; set; }
    
    /// <summary>Whether this event has been processed</summary>
    public bool IsProcessed { get; set; } = false;
    
    /// <summary>Timestamp when the event was created</summary>
    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;
}