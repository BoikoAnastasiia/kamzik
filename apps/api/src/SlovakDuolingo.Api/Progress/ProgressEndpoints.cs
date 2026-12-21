using System.Security.Claims;
using SlovakDuolingo.Api.Auth;

namespace SlovakDuolingo.Api.Progress;

public sealed record ProgressResponse(int Version, UserProgress? Progress);
public sealed record SaveProgressRequest(int BaseVersion, UserProgress Progress);

public static class ProgressEndpoints
{
    public static void MapProgressEndpoints(this IEndpointRouteBuilder app)
    {
        var g = app.MapGroup("/api/progress").RequireAuthorization();

        g.MapGet("", async (ClaimsPrincipal user, IProgressStore store, CancellationToken ct) =>
        {
            var doc = await store.GetAsync(user.UserId(), ct);
            return new ProgressResponse(doc?.Version ?? 0, doc?.Progress);
        });

        // 200 {version} when saved; 409 {version, progress} with what is stored when another
        // device saved first: the client merges and tries again.
        g.MapPut("", async (SaveProgressRequest req, ClaimsPrincipal user, IProgressStore store, CancellationToken ct) =>
        {
            if (req.Progress is null) return Results.ValidationProblem(new Dictionary<string, string[]>
                { ["progress"] = ["required"] });
            var errors = req.Progress.Validate().ToArray();
            if (errors.Length > 0)
                return Results.ValidationProblem(new Dictionary<string, string[]> { ["progress"] = errors });

            return await store.SaveAsync(user.UserId(), req.BaseVersion, req.Progress, ct) switch
            {
                SaveResult.Saved s => Results.Ok(new ProgressResponse(s.Version, null)),
                SaveResult.Conflict c => Results.Conflict(new ProgressResponse(c.Current?.Version ?? 0, c.Current?.Progress)),
                _ => throw new InvalidOperationException(),
            };
        });
    }
}
