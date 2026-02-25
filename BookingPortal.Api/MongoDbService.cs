using MongoDB.Bson;
using MongoDB.Bson.Serialization.Attributes;
using MongoDB.Driver;
using Microsoft.Extensions.Configuration;

/// <summary>
/// Provides MongoDB database access and configuration.
/// Automatically creates unique indexes to prevent double-booking.
/// </summary>
public class MongoDbService
{
    private readonly IMongoDatabase _database;
    
    /// <summary>MongoDB client instance</summary>
    public IMongoClient Client { get; }

    /// <summary>
    /// Initializes the MongoDB connection and creates necessary indexes.
    /// Creates a unique index on (ProviderId, StartTimeUtc) to prevent double-booking.
    /// </summary>
    /// <param name="configuration">Application configuration containing MongoDB connection string</param>
    public MongoDbService(IConfiguration configuration)
    {
        // Connect to MongoDB using the connection string in appsettings.json
        Client = new MongoClient(configuration.GetConnectionString("MongoDb"));
        _database = Client.GetDatabase("BookingPortal");

        // The "Tech Flex": Automatically create the Unique Index to prevent double bookings
        var bookings = _database.GetCollection<Booking>("Bookings");
        var indexKeys = Builders<Booking>.IndexKeys
            .Ascending(b => b.ProviderId)
            .Ascending(b => b.StartTimeUtc);
        
        var indexOptions = new CreateIndexOptions { Unique = true };
        bookings.Indexes.CreateOne(new CreateIndexModel<Booking>(indexKeys, indexOptions));
    }

    /// <summary>MongoDB collection for user accounts</summary>
    public IMongoCollection<User> Users => _database.GetCollection<User>("Users");
    
    /// <summary>MongoDB collection for appointment bookings</summary>
    public IMongoCollection<Booking> Bookings => _database.GetCollection<Booking>("Bookings");
}