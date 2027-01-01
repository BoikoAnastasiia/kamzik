using MongoDB.Bson;
using MongoDB.Driver;
using Kamzik.Api.Progress;
using Testcontainers.MongoDb;

namespace Kamzik.Api.Tests;

/// <summary>Runs against a real MongoDB in Docker.</summary>
public sealed class MongoProgressStoreTests : IAsyncLifetime
{
    private readonly MongoDbContainer _mongo = new MongoDbBuilder("mongo:8").Build();
    private IMongoDatabase _db = null!;
    private MongoProgressStore _store = null!;

    public async Task InitializeAsync()
    {
        await _mongo.StartAsync();
        _db = new MongoClient(_mongo.GetConnectionString()).GetDatabase("test");
        _store = new MongoProgressStore(_db);
    }

    public Task DisposeAsync() => _mongo.DisposeAsync().AsTask();

    [Fact]
    public async Task Reads_progress_saved_before_badges_and_mistakes_were_stored()
    {
        await _store.SaveAsync("old@example.com", 0, new UserProgress { Xp = 40, Earned = ["gerlach-3"] });
        await _db.GetCollection<BsonDocument>("progress").UpdateOneAsync(
            new BsonDocument("_id", "old@example.com"), new BsonDocument("$unset", new BsonDocument { { "progress.earned", "" }, { "progress.mistakes", "" } }));

        var doc = await _store.GetAsync("old@example.com");
        Assert.Equal(40, doc!.Progress.Xp);
        Assert.Empty(doc.Progress.Earned);
        Assert.Empty(doc.Progress.Mistakes);
        Assert.Empty(doc.Progress.Validate());
    }

    [Fact]
    public async Task Round_trips_keys_with_dots_and_dollars()
    {
        var p = new UserProgress
        {
            Xp = 42,
            Words = { ["e-mail, mail. mejl $x"] = new WordStat { Level = 3, Due = 99, LessonId = "b2-3-1", At = 7 } },
            Lessons = { ["a2-1-1"] = new LessonResult { CompletedAt = "2026-12-21", Times = 2, BestAccuracy = 0.76 } },
            ExtraAnswers = { ["a2-1-1:ru-sk-3"] = ["Môj telefón je úplne nový"] },
            Earned = ["gerlach-3"],
            Mistakes = { ["s1-1-1:mc-1"] = new Mistake { Open = true, At = 7 } },
        };
        Assert.IsType<SaveResult.Saved>(await _store.SaveAsync("me@example.com", 0, p));

        var doc = await _store.GetAsync("me@example.com");
        Assert.Equal(1, doc!.Version);
        Assert.Equal(42, doc.Progress.Xp);
        Assert.Equal(3, doc.Progress.Words["e-mail, mail. mejl $x"].Level);
        Assert.Equal(0.76, doc.Progress.Lessons["a2-1-1"].BestAccuracy);
        Assert.Equal("Môj telefón je úplne nový", doc.Progress.ExtraAnswers["a2-1-1:ru-sk-3"][0]);
        Assert.Equal(["gerlach-3"], doc.Progress.Earned);
        Assert.True(doc.Progress.Mistakes["s1-1-1:mc-1"].Open);
        Assert.Equal(7, doc.Progress.Mistakes["s1-1-1:mc-1"].At);
    }

    [Fact]
    public async Task Stale_saves_are_conflicts()
    {
        await _store.SaveAsync("u", 0, new UserProgress { Xp = 1 });

        var again = Assert.IsType<SaveResult.Conflict>(await _store.SaveAsync("u", 0, new UserProgress { Xp = 2 }));
        Assert.Equal(1, again.Current!.Progress.Xp);

        Assert.IsType<SaveResult.Saved>(await _store.SaveAsync("u", 1, new UserProgress { Xp = 3 }));
        var stale = Assert.IsType<SaveResult.Conflict>(await _store.SaveAsync("u", 1, new UserProgress { Xp = 4 }));
        Assert.Equal(2, stale.Current!.Version);
        Assert.Equal(3, (await _store.GetAsync("u"))!.Progress.Xp);
    }

    [Fact]
    public async Task Saving_for_a_missing_user_with_a_version_is_a_conflict()
    {
        var r = Assert.IsType<SaveResult.Conflict>(await _store.SaveAsync("nobody", 5, new UserProgress()));
        Assert.Null(r.Current);
    }
}
