using System.Security.Claims;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.Extensions.Options;

namespace SlovakDuolingo.Api.Auth;

public sealed record GoogleLoginRequest(string Credential);
public sealed record MeResponse(string Email, string? Name, string? Picture);
public sealed record AuthConfigResponse(string GoogleClientId, bool DevLogin);

public static class AuthEndpoints
{
    public const string PictureClaim = "picture";

    public static void MapAuthEndpoints(this IEndpointRouteBuilder app, bool devLoginEnabled)
    {
        var auth = app.MapGroup("/api/auth");

        auth.MapGet("/config", (IOptions<AuthOptions> o) =>
            new AuthConfigResponse(o.Value.GoogleClientId, devLoginEnabled));

        auth.MapPost("/google", async (GoogleLoginRequest req, IGoogleTokenValidator google,
            IOptions<AuthOptions> o, HttpContext http) =>
        {
            var user = await google.ValidateAsync(req.Credential);
            if (user is null) return Results.Unauthorized();
            if (!o.Value.IsAllowed(user.Email)) return Results.Forbid();
            await SignInAsync(http, user);
            return Results.Ok(ToMe(user));
        });

        if (devLoginEnabled)
        {
            auth.MapPost("/dev", async (IOptions<AuthOptions> o, HttpContext http) =>
            {
                var user = new GoogleUser(o.Value.DevLoginEmail, "Dev", null);
                await SignInAsync(http, user);
                return Results.Ok(ToMe(user));
            });
        }

        auth.MapPost("/logout", async (HttpContext http) =>
        {
            await http.SignOutAsync(CookieAuthenticationDefaults.AuthenticationScheme);
            return Results.NoContent();
        });

        app.MapGet("/api/me", (ClaimsPrincipal p) => new MeResponse(
                p.FindFirstValue(ClaimTypes.Email)!, p.FindFirstValue(ClaimTypes.Name), p.FindFirstValue(PictureClaim)))
            .RequireAuthorization();
    }

    private static MeResponse ToMe(GoogleUser u) => new(u.Email, u.Name, u.Picture);

    private static Task SignInAsync(HttpContext http, GoogleUser user)
    {
        var claims = new List<Claim> { new(ClaimTypes.Email, user.Email.ToLowerInvariant()) };
        if (user.Name is not null) claims.Add(new(ClaimTypes.Name, user.Name));
        if (user.Picture is not null) claims.Add(new(PictureClaim, user.Picture));
        var identity = new ClaimsIdentity(claims, CookieAuthenticationDefaults.AuthenticationScheme);
        return http.SignInAsync(CookieAuthenticationDefaults.AuthenticationScheme, new ClaimsPrincipal(identity),
            new AuthenticationProperties { IsPersistent = true });
    }

    /// <summary>The signed-in user's id: their lower-case email.</summary>
    public static string UserId(this ClaimsPrincipal p) => p.FindFirstValue(ClaimTypes.Email)!;
}
