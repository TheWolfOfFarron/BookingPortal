using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.IdentityModel.Tokens;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;

JwtSecurityTokenHandler.DefaultInboundClaimTypeMap.Clear(); 



var builder = WebApplication.CreateBuilder(args);

// 1. Configure MongoDB Service
builder.Services.AddSingleton<MongoDbService>();

// 2. Configure CORS
builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowReactApp", policy =>
    {
        policy.WithOrigins("http://localhost:3000", "http://localhost:5173") 
              .AllowAnyHeader()
              .AllowAnyMethod();
    });
});

// 3. Configure JWT Authentication
var jwtKey = builder.Configuration["Jwt:Key"];
if (string.IsNullOrEmpty(jwtKey))
    throw new InvalidOperationException("Jwt:Key is not configured in appsettings.json");

builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuerSigningKey = true,
            IssuerSigningKey = new SymmetricSecurityKey(Encoding.ASCII.GetBytes(jwtKey)),
            ValidateIssuer = false, 
            ValidateAudience = false,
            
            // CHANGE THIS LINE: Look for the exact lowercase "role" key in the JSON
            RoleClaimType = "role",
            NameClaimType = "nameid"
        };
    });
builder.Services.AddControllers();

var app = builder.Build();

// 4. Important: The order of these middlewares matters!
app.UseCors("AllowReactApp"); 
app.UseAuthentication(); // Validates the token
app.UseAuthorization();  // Checks the Roles

app.MapControllers();

app.Run();