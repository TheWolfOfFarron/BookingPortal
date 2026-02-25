using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MongoDB.Driver;
using System.Security.Claims;

/// <summary>
/// Manages appointment bookings between clients and service providers.
/// Provides endpoints for creating, updating, viewing, and canceling appointments.
/// </summary>
[ApiController]
[Route("api/bookings")]
public class BookingController : ControllerBase
{
    private readonly MongoDbService _db;

    /// <summary>
    /// Initializes a new instance of the BookingController.
    /// </summary>
    /// <param name="db">MongoDB service for database operations</param>
    public BookingController(MongoDbService db) => _db = db;

    /// <summary>
    /// Creates a new appointment booking.
    /// Automatically prevents double-booking through database unique index.
    /// </summary>
    /// <param name="request">Booking details including provider ID and start time</param>
    /// <returns>Success message if booking is created, error if slot is taken</returns>
    /// <response code="200">Booking successfully created</response>
    /// <response code="401">User is not authenticated</response>
    /// <response code="409">Time slot is already booked</response>
    [HttpPost]
    [Authorize]
    public async Task<IActionResult> CreateBooking([FromBody] CreateBookingDto request)
    {
        var clientId = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (string.IsNullOrEmpty(clientId))
            return Unauthorized(new { Message = "Invalid user token." });

        var newBooking = new Booking
        {
            ProviderId = request.ProviderId,
            ClientId = clientId,
            StartTimeUtc = request.StartTimeUtc,
            EndTimeUtc = request.StartTimeUtc.AddMinutes(30)
        };

        try
        {
            await _db.Bookings.InsertOneAsync(newBooking);
            
            return Ok(new { Message = "Success! Your appointment is booked." });
        }
        catch (MongoWriteException ex) when (ex.WriteError.Category == ServerErrorCategory.DuplicateKey)
        {
            return Conflict(new { Message = "Sorry, this time slot was just taken. Please select another." });
        }
    }

    /// <summary>
    /// Reschedules an existing appointment to a new time.
    /// Only the client who created the booking can reschedule it.
    /// </summary>
    /// <param name="id">Booking ID to reschedule</param>
    /// <param name="request">New start time for the appointment</param>
    /// <returns>Success message if rescheduled, error if not authorized or slot taken</returns>
    /// <response code="200">Booking successfully rescheduled</response>
    /// <response code="403">User is not authorized to reschedule this booking</response>
    /// <response code="404">Booking not found</response>
    /// <response code="409">New time slot is already taken</response>
    [HttpPut("{id}")]
    [Authorize]
    public async Task<IActionResult> RescheduleBooking(string id, [FromBody] UpdateBookingDto request)
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);

        var booking = await _db.Bookings.Find(b => b.Id == id).FirstOrDefaultAsync();
        if (booking == null) return NotFound(new { Message = "Booking not found." });

        if (booking.ClientId != userId)
            return Forbid();

        var update = Builders<Booking>.Update
            .Set(b => b.StartTimeUtc, request.NewStartTimeUtc)
            .Set(b => b.EndTimeUtc, request.NewStartTimeUtc.AddMinutes(30));

        try
        {
            await _db.Bookings.UpdateOneAsync(b => b.Id == id, update);
            return Ok(new { Message = "Booking successfully rescheduled." });
        }
        catch (MongoWriteException ex) when (ex.WriteError.Category == ServerErrorCategory.DuplicateKey)
        {
            return Conflict(new { Message = "Sorry, that new time slot is already taken." });
        }
    }

    /// <summary>
    /// Cancels an appointment.
    /// Both the client and provider can cancel their appointments.
    /// </summary>
    /// <param name="id">Booking ID to cancel</param>
    /// <returns>Success message if cancelled, error if not found or not authorized</returns>
    /// <response code="200">Booking successfully cancelled</response>
    /// <response code="403">User is not authorized to cancel this booking</response>
    /// <response code="404">Booking not found</response>
    [HttpDelete("{id}")]
    [Authorize]
    public async Task<IActionResult> CancelBooking(string id)
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);

        var booking = await _db.Bookings.Find(b => b.Id == id).FirstOrDefaultAsync();
        if (booking == null) return NotFound(new { Message = "Booking not found." });

        if (booking.ClientId != userId && booking.ProviderId != userId)
            return Forbid();

        await _db.Bookings.DeleteOneAsync(b => b.Id == id);
        
        return Ok(new { Message = "Booking has been successfully cancelled." });
    }

    /// <summary>
    /// Retrieves all booked time slots for a specific provider within a date range.
    /// Used by clients to check availability when booking appointments.
    /// </summary>
    /// <param name="providerId">Provider's user ID</param>
    /// <param name="startUtc">Start of date range (UTC)</param>
    /// <param name="endUtc">End of date range (UTC)</param>
    /// <returns>List of already-booked time slots</returns>
    /// <response code="200">Returns list of booked slot times</response>
    [HttpGet("provider/{providerId}")]
    [AllowAnonymous]
    public async Task<IActionResult> GetBookedSlots(string providerId, [FromQuery] DateTime startUtc, [FromQuery] DateTime endUtc)
    {
        var filter = Builders<Booking>.Filter.And(
            Builders<Booking>.Filter.Eq(b => b.ProviderId, providerId),
            Builders<Booking>.Filter.Gte(b => b.StartTimeUtc, startUtc),
            Builders<Booking>.Filter.Lt(b => b.StartTimeUtc, endUtc)
        );

        var bookings = await _db.Bookings.Find(filter).ToListAsync();

        var takenSlotsUtc = bookings.Select(b => b.StartTimeUtc).ToList();

        return Ok(takenSlotsUtc);
    }

    /// <summary>
    /// Retrieves all appointments for the authenticated user.
    /// Returns appointments where the user is either the client or provider.
    /// Includes client and provider names resolved from user profiles.
    /// </summary>
    /// <returns>List of appointments with participant names and times</returns>
    /// <response code="200">Returns list of user's appointments</response>
    /// <response code="401">User is not authenticated</response>
    [HttpGet("my-appointments")]
    [Authorize]
    public async Task<IActionResult> GetMyAppointments()
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (string.IsNullOrEmpty(userId))
            return Unauthorized(new { Message = "Invalid user token." });

        var appointments = await _db.Bookings
            .Find(b => b.ProviderId == userId || b.ClientId == userId)
            .SortBy(b => b.StartTimeUtc)
            .ToListAsync();

        
        var userIds = appointments
            .SelectMany(a => new[] { a.ProviderId, a.ClientId })
            .Where(id => !string.IsNullOrEmpty(id))
            .Distinct()
            .ToList();

        var userFilter = Builders<User>.Filter.In(u => u.Id, userIds);
        var users = await _db.Users.Find(userFilter).ToListAsync();
        
        var userDictionary = users
            .Where(u => !string.IsNullOrEmpty(u.Id))
            .ToDictionary(
                u => u.Id!,
                u => string.IsNullOrEmpty(u.Username) ? u.Email ?? "Unknown" : u.Username
            );

        var result = appointments.Select(a => new {
            Id = a.Id,
            ProviderId = a.ProviderId,
            ClientId = a.ClientId,
            ClientName = !string.IsNullOrEmpty(a.ClientId) && userDictionary.ContainsKey(a.ClientId) 
                ? userDictionary[a.ClientId] 
                : "Unknown",
            ProviderName = !string.IsNullOrEmpty(a.ProviderId) && userDictionary.ContainsKey(a.ProviderId) 
                ? userDictionary[a.ProviderId] 
                : "Unknown",
            StartTimeUtc = a.StartTimeUtc,
            EndTimeUtc = a.EndTimeUtc
        });

        return Ok(result);
    }
}

/// <summary>
/// Data transfer object for creating a new booking.
/// </summary>
/// <param name="ProviderId">ID of the service provider</param>
/// <param name="StartTimeUtc">Start time of the appointment in UTC (end time is automatically 30 minutes later)</param>
public record CreateBookingDto(string ProviderId, DateTime StartTimeUtc);

/// <summary>
/// Data transfer object for rescheduling a booking.
/// </summary>
/// <param name="NewStartTimeUtc">New start time for the appointment in UTC</param>
public record UpdateBookingDto(DateTime NewStartTimeUtc);