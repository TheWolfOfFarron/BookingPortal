using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Configuration;
using MongoDB.Driver;
using Moq;

namespace BookingPortal.Api.Tests.Controllers;

public class AuthControllerTests
{
    private readonly Mock<MongoDbService> _mockDbService;
    private readonly Mock<IConfiguration> _mockConfig;
    private readonly AuthController _controller;

    public AuthControllerTests()
    {
        _mockConfig = new Mock<IConfiguration>();
        _mockConfig.Setup(c => c["Jwt:Key"]).Returns("82a70e840747874233dbd569d5de1417");
        
        var mockMongoClient = new Mock<IMongoClient>();
        var mongoClientSettings = MongoClientSettings.FromConnectionString("mongodb://localhost:27017");
        _mockDbService = new Mock<MongoDbService>(new Mock<IConfiguration>().Object);
        
        _controller = new AuthController(_mockDbService.Object, _mockConfig.Object);
    }

    [Fact]
    public async Task Register_WithValidData_ReturnsOkResult()
    {
        // Arrange
        var registerDto = new RegisterDto(
            Email: "test@example.com",
            Password: "password123",
            Role: "Client",
            Username: "Test User",
            Service: null,
            Price: null
        );

        var mockUserCollection = new Mock<IMongoCollection<User>>();
        mockUserCollection.Setup(x => x.FindAsync(
            It.IsAny<FilterDefinition<User>>(),
            It.IsAny<FindOptions<User, User>>(),
            It.IsAny<CancellationToken>()
        )).ReturnsAsync(Mock.Of<IAsyncCursor<User>>());

        _mockDbService.Setup(x => x.Users).Returns(mockUserCollection.Object);

        // Act
        var result = await _controller.Register(registerDto);

        // Assert
        var okResult = Assert.IsType<OkObjectResult>(result);
        Assert.NotNull(okResult.Value);
    }

    [Fact]
    public async Task Register_WithInvalidRole_ReturnsBadRequest()
    {
        // Arrange
        var registerDto = new RegisterDto(
            Email: "test@example.com",
            Password: "password123",
            Role: "Admin", // Invalid role
            Username: "Test User",
            Service: null,
            Price: null
        );

        // Act
        var result = await _controller.Register(registerDto);

        // Assert
        var badRequestResult = Assert.IsType<BadRequestObjectResult>(result);
        Assert.NotNull(badRequestResult.Value);
    }

    [Fact]
    public async Task Login_WithEmptyEmail_ReturnsBadRequest()
    {
        // Arrange
        var loginDto = new LoginDto(Email: "", Password: "password123");

        // Act
        var result = await _controller.Login(loginDto);

        // Assert
        Assert.IsType<BadRequestObjectResult>(result);
    }

    [Fact]
    public async Task GetProviders_ReturnsListOfProviders()
    {
        // Arrange
        var providers = new List<User>
        {
            new User { Id = "1", Email = "provider1@test.com", Role = "Provider", Username = "Provider 1", Service = "Haircut", Price = 50 },
            new User { Id = "2", Email = "provider2@test.com", Role = "Provider", Username = "Provider 2", Service = "Massage", Price = 80 }
        };

        var mockCursor = new Mock<IAsyncCursor<User>>();
        mockCursor.Setup(_ => _.Current).Returns(providers);
        mockCursor.SetupSequence(_ => _.MoveNext(It.IsAny<CancellationToken>()))
            .Returns(true)
            .Returns(false);
        mockCursor.SetupSequence(_ => _.MoveNextAsync(It.IsAny<CancellationToken>()))
            .ReturnsAsync(true)
            .ReturnsAsync(false);

        var mockUserCollection = new Mock<IMongoCollection<User>>();
        mockUserCollection.Setup(x => x.FindAsync(
            It.IsAny<FilterDefinition<User>>(),
            It.IsAny<FindOptions<User, User>>(),
            It.IsAny<CancellationToken>()
        )).ReturnsAsync(mockCursor.Object);

        _mockDbService.Setup(x => x.Users).Returns(mockUserCollection.Object);

        // Act
        var result = await _controller.GetProviders();

        // Assert
        var okResult = Assert.IsType<OkObjectResult>(result);
        Assert.NotNull(okResult.Value);
    }
}
