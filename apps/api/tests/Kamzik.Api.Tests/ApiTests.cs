using System.Net;
using System.Net.Http.Json;
using Kamzik.Api.Auth;
using Kamzik.Api.Progress;

namespace Kamzik.Api.Tests;

public sealed class ApiTests(ApiFactory factory) : IClassFixture<ApiFactory>
{
    private async Task<HttpClient> SignedIn(string email = ApiFactory.AllowedEmail)
    {
        var c = factory.NewClient();
        var r = await c.PostAsJsonAsync("/api/auth/google", new GoogleLoginRequest("valid:" + email));
        Assert.Equal(HttpStatusCode.OK, r.StatusCode);
        return c;
    }

    private static UserProgress SomeProgress(int xp = 10) => new()
    {
        Xp = xp,
        Words = { ["e-mail, mail. mejl $x"] = new WordStat { Level = 2, Due = 1, LessonId = "a2-1-1", At = 5 } },
        ExtraAnswers = { ["a2-1-1:ru-sk-3"] = ["Môj telefón je úplne nový"] },
        Earned = ["gerlach-3"],
        Mistakes = { ["s1-1-1:mc-1"] = new Mistake { Open = true, At = 5 } },
    };

    [Fact]
    public async Task Health_is_public() =>
        Assert.Equal(HttpStatusCode.OK, (await factory.NewClient().GetAsync("/api/health")).StatusCode);

    [Fact]
    public async Task Me_needs_login() =>
        Assert.Equal(HttpStatusCode.Unauthorized, (await factory.NewClient().GetAsync("/api/me")).StatusCode);

    [Fact]
    public async Task Google_login_sets_a_safe_cookie_and_me_works()
    {
        var c = factory.NewClient();
        var r = await c.PostAsJsonAsync("/api/auth/google", new GoogleLoginRequest("valid:Me@Example.com"));
        Assert.Equal(HttpStatusCode.OK, r.StatusCode);

        var cookie = Assert.Single(r.Headers.GetValues("Set-Cookie")).ToLowerInvariant();
        Assert.Contains("sk_auth=", cookie);
        Assert.Contains("httponly", cookie);
        Assert.Contains("secure", cookie);
        Assert.Contains("samesite=strict", cookie);

        var me = await c.GetFromJsonAsync<MeResponse>("/api/me");
        Assert.Equal("me@example.com", me!.Email);
    }

    [Fact]
    public async Task Email_not_on_the_allowlist_is_refused()
    {
        var c = factory.NewClient();
        var r = await c.PostAsJsonAsync("/api/auth/google", new GoogleLoginRequest("valid:stranger@example.com"));
        Assert.Equal(HttpStatusCode.Forbidden, r.StatusCode);
        Assert.False(r.Headers.Contains("Set-Cookie"));
    }

    [Fact]
    public async Task Bad_token_is_refused()
    {
        var r = await factory.NewClient().PostAsJsonAsync("/api/auth/google", new GoogleLoginRequest("forged"));
        Assert.Equal(HttpStatusCode.Unauthorized, r.StatusCode);
    }

    [Fact]
    public async Task Dev_login_exists_only_in_development()
    {
        var r = await factory.NewClient().PostAsync("/api/auth/dev", null);
        Assert.Equal(HttpStatusCode.NotFound, r.StatusCode);
    }

    [Fact]
    public async Task Logout_ends_the_session()
    {
        var c = await SignedIn();
        await c.PostAsync("/api/auth/logout", null);
        Assert.Equal(HttpStatusCode.Unauthorized, (await c.GetAsync("/api/me")).StatusCode);
    }

    [Fact]
    public async Task Progress_needs_login() =>
        Assert.Equal(HttpStatusCode.Unauthorized, (await factory.NewClient().GetAsync("/api/progress")).StatusCode);

    [Fact]
    public async Task Progress_saves_with_versions_and_reports_conflicts()
    {
        var c = await SignedIn("me@example.com");

        var empty = await c.GetFromJsonAsync<ProgressResponse>("/api/progress");
        Assert.Equal(0, empty!.Version);
        Assert.Null(empty.Progress);

        var first = await c.PutAsJsonAsync("/api/progress", new SaveProgressRequest(0, SomeProgress(10)));
        Assert.Equal(1, (await first.Content.ReadFromJsonAsync<ProgressResponse>())!.Version);

        // A second device that still thinks nothing is stored gets the current data back.
        var stale = await c.PutAsJsonAsync("/api/progress", new SaveProgressRequest(0, SomeProgress(99)));
        Assert.Equal(HttpStatusCode.Conflict, stale.StatusCode);
        var current = await stale.Content.ReadFromJsonAsync<ProgressResponse>();
        Assert.Equal(1, current!.Version);
        Assert.Equal(10, current.Progress!.Xp);

        var second = await c.PutAsJsonAsync("/api/progress", new SaveProgressRequest(1, SomeProgress(20)));
        Assert.Equal(HttpStatusCode.OK, second.StatusCode);

        var saved = await c.GetFromJsonAsync<ProgressResponse>("/api/progress");
        Assert.Equal(2, saved!.Version);
        Assert.Equal(20, saved.Progress!.Xp);
        Assert.Equal(["Môj telefón je úplne nový"], saved.Progress.ExtraAnswers["a2-1-1:ru-sk-3"]);
        Assert.Equal(["gerlach-3"], saved.Progress.Earned);
        Assert.True(saved.Progress.Mistakes["s1-1-1:mc-1"].Open);
    }

    [Fact]
    public async Task Invalid_progress_is_rejected()
    {
        var c = await SignedIn();
        var r = await c.PutAsJsonAsync("/api/progress", new SaveProgressRequest(0, new UserProgress { Xp = -5 }));
        Assert.Equal(HttpStatusCode.BadRequest, r.StatusCode);
    }
}
