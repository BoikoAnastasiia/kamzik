using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using SlovakDuolingo.Api.Auth;

namespace SlovakDuolingo.Api.Tests;

/// <summary>Runs the real API in memory, with a fake Google check and an in-memory store.</summary>
public sealed class ApiFactory : WebApplicationFactory<Program>
{
    public const string AllowedEmail = "me@example.com";

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment("Testing");
        builder.UseSetting("Auth:GoogleClientId", "test-client");
        builder.UseSetting("Auth:AllowedEmails:0", AllowedEmail);
        builder.UseSetting("Auth:DevLoginEmail", "dev@localhost"); // must still be off outside Development
        builder.ConfigureServices(s =>
            s.Replace(ServiceDescriptor.Singleton<IGoogleTokenValidator, FakeGoogle>()));
    }

    public HttpClient NewClient() =>
        CreateClient(new WebApplicationFactoryClientOptions { BaseAddress = new Uri("https://localhost") });

    /// <summary>Accepts tokens "valid:&lt;email&gt;".</summary>
    private sealed class FakeGoogle : IGoogleTokenValidator
    {
        public Task<GoogleUser?> ValidateAsync(string idToken) => Task.FromResult(
            idToken.StartsWith("valid:") ? new GoogleUser(idToken[6..], "Test", null) : null);
    }
}
