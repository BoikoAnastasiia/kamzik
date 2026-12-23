namespace Kamzik.Api.Auth;

public sealed class AuthOptions
{
    public const string Section = "Auth";

    /// <summary>OAuth client id from Google Cloud Console (a public value).</summary>
    public string GoogleClientId { get; set; } = "";

    /// <summary>Only these Google accounts may sign in. Empty list = nobody (unless AllowAnyAccount).</summary>
    public List<string> AllowedEmails { get; set; } = [];

    /// <summary>The public site: any Google account may sign in and keep its own progress.</summary>
    public bool AllowAnyAccount { get; set; }

    /// <summary>
    /// Development only: a test account to sign in as without Google. It has its own
    /// progress, so even if this were switched on by mistake it shows no real data.
    /// </summary>
    public string DevLoginEmail { get; set; } = "";

    public bool IsAllowed(string email) =>
        AllowAnyAccount ||
        AllowedEmails.Any(e => string.Equals(e.Trim(), email.Trim(), StringComparison.OrdinalIgnoreCase));
}
