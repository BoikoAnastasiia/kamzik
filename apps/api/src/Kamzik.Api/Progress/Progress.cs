namespace Kamzik.Api.Progress;

// The learner's progress. Same shape as the store in apps/web/src/store.ts.

public sealed class UserProgress
{
    public int Xp { get; init; }
    public int DailyGoal { get; init; } = 30;
    public DayXp TodayXp { get; init; } = new();
    public Streak Streak { get; init; } = new();
    public Dictionary<string, LessonResult> Lessons { get; init; } = [];
    public Dictionary<string, WordStat> Words { get; init; } = [];
    /// <summary>"Мой ответ тоже верный": extra accepted answers per exercise id.</summary>
    public Dictionary<string, List<string>> ExtraAnswers { get; init; } = [];
    /// <summary>Badges earned at least once (achievement ids); never removed.</summary>
    public List<string> Earned { get; init; } = [];
    /// <summary>"Работа над ошибками": exercises missed on the first try, by id.</summary>
    public Dictionary<string, Mistake> Mistakes { get; init; } = [];
    /// <summary>When the client last changed it (ms since 1970).</summary>
    public long UpdatedAt { get; init; }

    public const int MaxWords = 50_000, MaxLessons = 1_000, MaxExtra = 5_000, MaxAnswerLength = 500, MaxEarned = 200, MaxMistakes = 20_000;

    /// <summary>Basic sanity checks, so a broken client can't store garbage.</summary>
    public IEnumerable<string> Validate()
    {
        if (Xp < 0) yield return "xp must not be negative";
        if (DailyGoal is < 1 or > 1000) yield return "dailyGoal must be 1–1000";
        if (TodayXp is null || Streak is null || Lessons is null || Words is null || ExtraAnswers is null || Earned is null || Mistakes is null)
        {
            yield return "missing fields";
            yield break;
        }
        if (Lessons.Count > MaxLessons) yield return "too many lessons";
        if (Words.Count > MaxWords) yield return "too many words";
        if (ExtraAnswers.Count > MaxExtra) yield return "too many extra answers";
        if (ExtraAnswers.Values.Any(a => a is null || a.Count > 50 || a.Any(s => s is null || s.Length > MaxAnswerLength)))
            yield return "extra answer too long";
        if (Earned.Count > MaxEarned || Earned.Any(id => id is null || id.Length > 50)) yield return "bad badges";
        if (Mistakes.Count > MaxMistakes || Mistakes.Any(m => m.Value is null || m.Key.Length > 200)) yield return "bad mistakes";
        if (Words.Values.Any(w => w is null || w.Level is < 0 or > 20)) yield return "bad word level";
        if (Lessons.Values.Any(l => l is null || l.Times < 0 || l.BestAccuracy is < 0 or > 1))
            yield return "bad lesson result";
    }
}

public sealed class DayXp
{
    public string Day { get; init; } = "";
    public int Xp { get; init; }
}

public sealed class Streak
{
    public int Count { get; init; }
    public string? LastDay { get; init; }
}

public sealed class LessonResult
{
    public string CompletedAt { get; init; } = "";
    public int Times { get; init; }
    public double BestAccuracy { get; init; }
}

public sealed class WordStat
{
    public int Level { get; init; }
    public long Due { get; init; }
    public string LessonId { get; init; } = "";
    /// <summary>When it was last practised (ms), used to merge two devices.</summary>
    public long At { get; init; }
}

public sealed class Mistake
{
    /// <summary>False once it was answered right on a first try.</summary>
    public bool Open { get; init; }
    /// <summary>When it was answered (ms), used to merge two devices.</summary>
    public long At { get; init; }
}

/// <summary>What the database keeps per user.</summary>
public sealed class ProgressDocument
{
    /// <summary>The user's lower-case email.</summary>
    public string Id { get; init; } = "";
    /// <summary>Goes up by one on every save; used to detect two devices saving at once.</summary>
    public int Version { get; init; }
    public DateTime SavedAt { get; init; }
    public UserProgress Progress { get; init; } = new();
}
