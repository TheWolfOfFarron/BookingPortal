using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using Microsoft.IdentityModel.Tokens;
using MongoDB.Driver;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using BCrypt.Net;

/// <summary>
/// Handles user authentication and registration operations.
/// Provides endpoints for login, user registration, and retrieving provider lists.
/// </summary>
[ApiController]
[Route("api/auth")]
public class AuthController : ControllerBase
{
    private readonly MongoDbService _db;
    private readonly IConfiguration _config;

    /// <summary>
    /// Initializes a new instance of the AuthController.
    /// </summary>
    /// <param name="db">MongoDB service for database operations</param>
    /// <param name="config">Application configuration for JWT settings</param>
    public AuthController(MongoDbService db, IConfiguration config)
    {
        _db = db;
        _config = config;
    }

    /// <summary>
    /// Authenticates a user and returns a JWT token.
    /// </summary>
    /// <param name="request">Login credentials containing email and password</param>
    /// <returns>JWT token and user role on success, error message on failure</returns>
    /// <response code="200">Returns the JWT token and user role</response>
    /// <response code="400">If email or password is missing</response>
    /// <response code="401">If credentials are invalid</response>
    /// <response code="500">If JWT key is not configured or user data is incomplete</response>
    [HttpPost("login")]
    public async Task<IActionResult> Login([FromBody] LoginDto request)
    {
        if (string.IsNullOrEmpty(request?.Email) || string.IsNullOrEmpty(request?.Password))
            return BadRequest(new { Message = "Email and password are required." });

        var jwtKey = _config["Jwt:Key"];
        if (string.IsNullOrEmpty(jwtKey))
            return StatusCode(500, new { Message = "JWT key not configured." });

        var user = await _db.Users.Find(Builders<User>.Filter.Eq(u => u.Email, request.Email)).FirstOrDefaultAsync();

        if (user == null || string.IsNullOrEmpty(user.PasswordHash) || !BCrypt.Net.BCrypt.Verify(request.Password, user.PasswordHash))
            return Unauthorized(new { Message = "Invalid credentials." });

        if (string.IsNullOrEmpty(user.Id) || string.IsNullOrEmpty(user.Role))
            return StatusCode(500, new { Message = "User data is incomplete." });

        // Generate JWT Token
        var tokenHandler = new JwtSecurityTokenHandler();
        var key = Encoding.ASCII.GetBytes(jwtKey);
        var tokenDescriptor = new SecurityTokenDescriptor
        {
            Subject = new ClaimsIdentity(new[]
            {
                new Claim(ClaimTypes.NameIdentifier, user.Id),
                new Claim(ClaimTypes.Role, user.Role)
            }),
            Expires = DateTime.UtcNow.AddHours(2),
            SigningCredentials = new SigningCredentials(new SymmetricSecurityKey(key), SecurityAlgorithms.HmacSha256Signature)
        };

        var token = tokenHandler.CreateToken(tokenDescriptor);
        return Ok(new { Token = tokenHandler.WriteToken(token), Role = user?.Role });
    }

    /// <summary>
    /// Registers a new user account (Client or Provider).
    /// </summary>
    /// <param name="request">Registration details including email, password, role, and optional provider information</param>
    /// <returns>Success message if registration completes, error message if validation fails</returns>
    /// <response code="200">Returns success message on successful registration</response>
    /// <response code="400">If role is invalid (must be Client or Provider)</response>
    /// <response code="409">If an account with the email already exists</response>
    [HttpPost("register")]
    public async Task<IActionResult> Register([FromBody] RegisterDto request)
    {
        var existingUser = await _db.Users.Find(u => u.Email == request.Email).FirstOrDefaultAsync();
        if (existingUser != null)
        {
            return Conflict(new { Message = "An account with this email already exists." });
        }

        if (request.Role != "Client" && request.Role != "Provider")
        {
            return BadRequest(new { Message = "Invalid role specified." });
        }

         var passwordHash = BCrypt.Net.BCrypt.HashPassword(request.Password);


        var newUser = new User
        {
            Email = request.Email,
            PasswordHash = passwordHash,
            Role = request.Role,
            Username = request.Username,
            Service = request.Service,
            Price = request.Price
        };

        await _db.Users.InsertOneAsync(newUser);

        return Ok(new { Message = "Registration successful! You can now log in." });
    }

    /// <summary>
    /// Retrieves a list of all registered service providers.
    /// </summary>
    /// <returns>List of providers with their ID, name, service description, and pricing</returns>
    /// <response code="200">Returns the list of providers</response>
    /// <response code="401">If user is not authenticated</response>
    [HttpGet("providers")]
    [Authorize]
    public async Task<IActionResult> GetProviders()
    {
        var providers = await _db.Users
            .Find(u => u.Role == "Provider")
            .ToListAsync();

        var result = providers.Select(p => new {
            Id = p.Id,
            Name = string.IsNullOrEmpty(p.Username) ? p.Email : p.Username,
            Service = p.Service ?? "Standard Appointment",
            Price = p.Price ?? 0m
        });

        return Ok(result);
    }
}

/// <summary>
/// Data transfer object for user registration.
/// </summary>
/// <param name="Email">User's email address (used for login)</param>
/// <param name="Password">Plain text password (will be hashed before storage)</param>
/// <param name="Role">User role - must be either "Client" or "Provider"</param>
/// <param name="Username">Optional display name for the user</param>
/// <param name="Service">Required for Providers - description of service offered</param>
/// <param name="Price">Required for Providers - price per appointment</param>
public record RegisterDto(string Email, string Password, string Role, string? Username, string? Service, decimal? Price);

/// <summary>
/// Data transfer object for user login.
/// </summary>
/// <param name="Email">User's email address</param>
/// <param name="Password">User's password</param>
public record LoginDto(string Email, string Password);