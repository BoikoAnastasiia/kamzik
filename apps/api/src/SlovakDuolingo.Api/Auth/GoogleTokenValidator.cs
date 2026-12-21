using Google.Apis.Auth;
using Microsoft.Extensions.Options;

namespace SlovakDuolingo.Api.Auth;

public sealed record GoogleUser(string Email, string? Name, string? Picture);

/// <summary>Checks the ID token that Google's sign-in button gives the browser.</summary>
public interface IGoogleTokenValidator
{
    /// <returns>The user, or null if the token is not valid.</returns>
    Task<GoogleUser?> ValidateAsync(string idToken);
}

public sealed class GoogleTokenValidator(IOptions<AuthOptions> options, ILogger<GoogleTokenValidator> log)
    : IGoogleTokenValidator
{
    public async Task<GoogleUser?> ValidateAsync(string idToken)
    {
        var clientId = options.Value.GoogleClientId;
        if (string.IsNullOrWhiteSpace(clientId)) return null;
        try
        {
            // Checks Google's signature, expiry, issuer and that the token was made for our client id.
            var payload = await GoogleJsonWebSignature.ValidateAsync(
                idToken, new GoogleJsonWebSignature.ValidationSettings { Audience = [clientId] });
            if (!payload.EmailVerified || string.IsNullOrEmpty(payload.Email)) return null;
            return new GoogleUser(payload.Email, payload.Name, payload.Picture);
        }
        catch (InvalidJwtException e)
        {
            log.LogInformation("Rejected Google token: {Reason}", e.Message);
            return null;
        }
    }
}
