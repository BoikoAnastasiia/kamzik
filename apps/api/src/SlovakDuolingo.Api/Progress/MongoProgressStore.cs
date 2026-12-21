using MongoDB.Bson.Serialization;
using MongoDB.Bson.Serialization.Conventions;
using MongoDB.Bson.Serialization.Options;
using MongoDB.Bson.Serialization.Serializers;
using MongoDB.Driver;

namespace SlovakDuolingo.Api.Progress;

public sealed class MongoOptions
{
    public const string Section = "Mongo";
    public string ConnectionString { get; set; } = "";
    public string Database { get; set; } = "slovak-duolingo";
}

public sealed class MongoProgressStore : IProgressStore
{
    private readonly IMongoCollection<ProgressDocument> _col;

    static MongoProgressStore()
    {
        ConventionRegistry.Register("app",
            new ConventionPack { new CamelCaseElementNameConvention(), new IgnoreExtraElementsConvention(true) },
            t => t.Namespace?.StartsWith("SlovakDuolingo") == true);

        // Words and exercise ids are used as keys. Store dictionaries as [{k, v}] arrays
        // so any key (with dots, $ or spaces) is safe in MongoDB.
        BsonClassMap.RegisterClassMap<UserProgress>(cm =>
        {
            cm.AutoMap();
            cm.GetMemberMap(p => p.Lessons).SetSerializer(KeyValueArray<LessonResult>());
            cm.GetMemberMap(p => p.Words).SetSerializer(KeyValueArray<WordStat>());
            cm.GetMemberMap(p => p.ExtraAnswers).SetSerializer(KeyValueArray<List<string>>());
        });
    }

    private static IBsonSerializer KeyValueArray<T>() =>
        new DictionaryInterfaceImplementerSerializer<Dictionary<string, T>>(
            DictionaryRepresentation.ArrayOfDocuments, new StringSerializer(), BsonSerializer.LookupSerializer<T>());

    public MongoProgressStore(IMongoDatabase db) => _col = db.GetCollection<ProgressDocument>("progress");

    public async Task<ProgressDocument?> GetAsync(string userId, CancellationToken ct = default) =>
        await _col.Find(d => d.Id == userId).FirstOrDefaultAsync(ct);

    public async Task<SaveResult> SaveAsync(string userId, int baseVersion, UserProgress progress, CancellationToken ct = default)
    {
        var doc = new ProgressDocument
            { Id = userId, Version = baseVersion + 1, SavedAt = DateTime.UtcNow, Progress = progress };

        if (baseVersion == 0)
        {
            try
            {
                await _col.InsertOneAsync(doc, cancellationToken: ct);
                return new SaveResult.Saved(doc.Version);
            }
            catch (MongoWriteException e) when (e.WriteError.Category == ServerErrorCategory.DuplicateKey)
            {
                return new SaveResult.Conflict(await GetAsync(userId, ct));
            }
        }

        // Replace only if nobody saved since this client read version baseVersion.
        var r = await _col.ReplaceOneAsync(d => d.Id == userId && d.Version == baseVersion, doc, cancellationToken: ct);
        return r.MatchedCount == 1
            ? new SaveResult.Saved(doc.Version)
            : new SaveResult.Conflict(await GetAsync(userId, ct));
    }
}
