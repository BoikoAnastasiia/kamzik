using System.Collections.Concurrent;

namespace SlovakDuolingo.Api.Progress;

public abstract record SaveResult
{
    public sealed record Saved(int Version) : SaveResult;
    /// <summary>Someone saved first. Current is null if there is nothing stored.</summary>
    public sealed record Conflict(ProgressDocument? Current) : SaveResult;
}

public interface IProgressStore
{
    Task<ProgressDocument?> GetAsync(string userId, CancellationToken ct = default);

    /// <summary>
    /// Saves only if the stored version is still <paramref name="baseVersion"/>
    /// (0 = nothing stored yet). Otherwise returns a conflict with what is stored.
    /// </summary>
    Task<SaveResult> SaveAsync(string userId, int baseVersion, UserProgress progress, CancellationToken ct = default);
}

/// <summary>For tests and for local development without a database. Data is lost on restart.</summary>
public sealed class InMemoryProgressStore : IProgressStore
{
    private readonly ConcurrentDictionary<string, ProgressDocument> _docs = new();

    public Task<ProgressDocument?> GetAsync(string userId, CancellationToken ct = default) =>
        Task.FromResult(_docs.GetValueOrDefault(userId));

    public Task<SaveResult> SaveAsync(string userId, int baseVersion, UserProgress progress, CancellationToken ct = default)
    {
        lock (_docs)
        {
            var current = _docs.GetValueOrDefault(userId);
            if ((current?.Version ?? 0) != baseVersion)
                return Task.FromResult<SaveResult>(new SaveResult.Conflict(current));
            var doc = new ProgressDocument
                { Id = userId, Version = baseVersion + 1, SavedAt = DateTime.UtcNow, Progress = progress };
            _docs[userId] = doc;
            return Task.FromResult<SaveResult>(new SaveResult.Saved(doc.Version));
        }
    }
}
