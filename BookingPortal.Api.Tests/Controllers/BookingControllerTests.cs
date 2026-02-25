using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using MongoDB.Driver;
using Moq;
using System.Security.Claims;

namespace BookingPortal.Api.Tests.Controllers;

public class BookingControllerTests
{
    private readonly Mock<MongoDbService> _mockDbService;
    private readonly BookingController _controller;

    public BookingControllerTests()
    {
        _mockDbService = new Mock<MongoDbService>(new Mock<Microsoft.Extensions.Configuration.IConfiguration>().Object);
        _controller = new BookingController(_mockDbService.Object);

        // Setup user claims
        var user = new ClaimsPrincipal(new ClaimsIdentity(new Claim[]
        {
            new Claim(ClaimTypes.NameIdentifier, "user123"),
            new Claim(ClaimTypes.Role, "Client")
        }, "mock"));

        _controller.ControllerContext = new ControllerContext()
        {
            HttpContext = new DefaultHttpContext() { User = user }
        };
    }

    [Fact]
    public async Task CreateBooking_WithValidData_ReturnsOkResult()
    {
        // Arrange
        var createBookingDto = new CreateBookingDto(
            ProviderId: "provider123",
            StartTimeUtc: DateTime.UtcNow.AddDays(1)
        );

        var mockBookingCollection = new Mock<IMongoCollection<Booking>>();
        mockBookingCollection.Setup(x => x.InsertOneAsync(
            It.IsAny<Booking>(),
            It.IsAny<InsertOneOptions>(),
            It.IsAny<CancellationToken>()
        )).Returns(Task.CompletedTask);

        _mockDbService.Setup(x => x.Bookings).Returns(mockBookingCollection.Object);

        // Act
        var result = await _controller.CreateBooking(createBookingDto);

        // Assert
        var okResult = Assert.IsType<OkObjectResult>(result);
        Assert.NotNull(okResult.Value);
    }

    [Fact]
    public async Task GetBookedSlots_ReturnsListOfTimeslots()
    {
        // Arrange
        var providerId = "provider123";
        var startUtc = DateTime.UtcNow;
        var endUtc = DateTime.UtcNow.AddDays(1);

        var bookings = new List<Booking>
        {
            new Booking { Id = "1", ProviderId = providerId, ClientId = "client1", StartTimeUtc = DateTime.UtcNow.AddHours(1), EndTimeUtc = DateTime.UtcNow.AddHours(1.5) },
            new Booking { Id = "2", ProviderId = providerId, ClientId = "client2", StartTimeUtc = DateTime.UtcNow.AddHours(3), EndTimeUtc = DateTime.UtcNow.AddHours(3.5) }
        };

        var mockCursor = new Mock<IAsyncCursor<Booking>>();
        mockCursor.Setup(_ => _.Current).Returns(bookings);
        mockCursor.SetupSequence(_ => _.MoveNext(It.IsAny<CancellationToken>()))
            .Returns(true)
            .Returns(false);
        mockCursor.SetupSequence(_ => _.MoveNextAsync(It.IsAny<CancellationToken>()))
            .ReturnsAsync(true)
            .ReturnsAsync(false);

        var mockBookingCollection = new Mock<IMongoCollection<Booking>>();
        mockBookingCollection.Setup(x => x.FindAsync(
            It.IsAny<FilterDefinition<Booking>>(),
            It.IsAny<FindOptions<Booking, Booking>>(),
            It.IsAny<CancellationToken>()
        )).ReturnsAsync(mockCursor.Object);

        _mockDbService.Setup(x => x.Bookings).Returns(mockBookingCollection.Object);

        // Act
        var result = await _controller.GetBookedSlots(providerId, startUtc, endUtc);

        // Assert
        var okResult = Assert.IsType<OkObjectResult>(result);
        var slots = Assert.IsAssignableFrom<IEnumerable<DateTime>>(okResult.Value);
        Assert.Equal(2, slots.Count());
    }

    [Fact]
    public async Task CancelBooking_ByOwner_ReturnsOkResult()
    {
        // Arrange
        var bookingId = "booking123";
        var existingBooking = new Booking
        {
            Id = bookingId,
            ProviderId = "provider123",
            ClientId = "user123", // Same as the authenticated user
            StartTimeUtc = DateTime.UtcNow.AddDays(1),
            EndTimeUtc = DateTime.UtcNow.AddDays(1).AddMinutes(30)
        };

        var mockCursor = new Mock<IAsyncCursor<Booking>>();
        mockCursor.Setup(_ => _.Current).Returns(new[] { existingBooking });
        mockCursor.SetupSequence(_ => _.MoveNext(It.IsAny<CancellationToken>()))
            .Returns(true)
            .Returns(false);
        mockCursor.SetupSequence(_ => _.MoveNextAsync(It.IsAny<CancellationToken>()))
            .ReturnsAsync(true)
            .ReturnsAsync(false);

        var mockBookingCollection = new Mock<IMongoCollection<Booking>>();
        mockBookingCollection.Setup(x => x.FindAsync(
            It.IsAny<FilterDefinition<Booking>>(),
            It.IsAny<FindOptions<Booking, Booking>>(),
            It.IsAny<CancellationToken>()
        )).ReturnsAsync(mockCursor.Object);

        mockBookingCollection.Setup(x => x.DeleteOneAsync(
            It.IsAny<FilterDefinition<Booking>>(),
            It.IsAny<CancellationToken>()
        )).ReturnsAsync(new DeleteResult.Acknowledged(1));

        _mockDbService.Setup(x => x.Bookings).Returns(mockBookingCollection.Object);

        // Act
        var result = await _controller.CancelBooking(bookingId);

        // Assert
        var okResult = Assert.IsType<OkObjectResult>(result);
        Assert.NotNull(okResult.Value);
    }

    [Fact]
    public async Task CancelBooking_NotOwner_ReturnsForbid()
    {
        // Arrange
        var bookingId = "booking123";
        var existingBooking = new Booking
        {
            Id = bookingId,
            ProviderId = "provider123",
            ClientId = "different-user", // Different from authenticated user
            StartTimeUtc = DateTime.UtcNow.AddDays(1),
            EndTimeUtc = DateTime.UtcNow.AddDays(1).AddMinutes(30)
        };

        var mockCursor = new Mock<IAsyncCursor<Booking>>();
        mockCursor.Setup(_ => _.Current).Returns(new[] { existingBooking });
        mockCursor.SetupSequence(_ => _.MoveNext(It.IsAny<CancellationToken>()))
            .Returns(true)
            .Returns(false);
        mockCursor.SetupSequence(_ => _.MoveNextAsync(It.IsAny<CancellationToken>()))
            .ReturnsAsync(true)
            .ReturnsAsync(false);

        var mockBookingCollection = new Mock<IMongoCollection<Booking>>();
        mockBookingCollection.Setup(x => x.FindAsync(
            It.IsAny<FilterDefinition<Booking>>(),
            It.IsAny<FindOptions<Booking, Booking>>(),
            It.IsAny<CancellationToken>()
        )).ReturnsAsync(mockCursor.Object);

        _mockDbService.Setup(x => x.Bookings).Returns(mockBookingCollection.Object);

        // Act
        var result = await _controller.CancelBooking(bookingId);

        // Assert
        Assert.IsType<ForbidResult>(result);
    }
}
