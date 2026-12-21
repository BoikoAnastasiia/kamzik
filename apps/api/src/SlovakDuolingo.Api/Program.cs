using Microsoft.AspNetCore.Authentication.Cookies;
using MongoDB.Driver;
using SlovakDuolingo.Api.Auth;
using SlovakDuolingo.Api.Progress;

var builder = WebApplication.CreateBuilder(args);

builder.Services.Configure<AuthOptions>(builder.Configuration.GetSection(AuthOptions.Section));
builder.Services.AddSingleton<IGoogleTokenValidator, GoogleTokenValidator>();

// Progress store: MongoDB when a connection string is set, otherwise (development only) in memory.
var mongo = builder.Configuration.GetSection(MongoOptions.Section).Get<MongoOptions>() ?? new();
if (!string.IsNullOrWhiteSpace(mongo.ConnectionString))
{
    builder.Services.AddSingleton<IMongoClient>(new MongoClient(mongo.ConnectionString));
    builder.Services.AddSingleton(sp => sp.GetRequiredService<IMongoClient>().GetDatabase(mongo.Database));
    builder.Services.AddSingleton<IProgressStore, MongoProgressStore>();
}
else if (builder.Environment.IsDevelopment() || builder.Environment.IsEnvironment("Testing"))
{
    builder.Services.AddSingleton<IProgressStore, InMemoryProgressStore>();
}
else
{
    throw new InvalidOperationException("Mongo:ConnectionString is not set.");
}

builder.Services
    .AddAuthentication(CookieAuthenticationDefaults.AuthenticationScheme)
    .AddCookie(o =>
    {
        o.Cookie.Name = "sk_auth";
        o.Cookie.HttpOnly = true;                          // JavaScript can't read it
        o.Cookie.SecurePolicy = CookieSecurePolicy.Always; // HTTPS only (localhost counts as secure)
        o.Cookie.SameSite = SameSiteMode.Strict;           // never sent from other sites, so no CSRF
        o.ExpireTimeSpan = TimeSpan.FromDays(30);
        o.SlidingExpiration = true;
        // An API answers 401/403 instead of redirecting to a login page.
        o.Events.OnRedirectToLogin = ctx => { ctx.Response.StatusCode = 401; return Task.CompletedTask; };
        o.Events.OnRedirectToAccessDenied = ctx => { ctx.Response.StatusCode = 403; return Task.CompletedTask; };
    });
builder.Services.AddAuthorization();
builder.Services.AddProblemDetails();
builder.WebHost.ConfigureKestrel(k => k.Limits.MaxRequestBodySize = 2 * 1024 * 1024);

var app = builder.Build();

app.UseExceptionHandler();
app.UseDefaultFiles();  // the built React app can be served from wwwroot (Phase 4)
app.UseStaticFiles();
app.UseAuthentication();
app.UseAuthorization();

var devLogin = app.Environment.IsDevelopment() && !string.IsNullOrWhiteSpace(app.Configuration["Auth:DevLoginEmail"]);
app.MapGet("/api/health", () => Results.Ok(new { ok = true }));
app.MapAuthEndpoints(devLogin);
app.MapProgressEndpoints();

app.Run();

public partial class Program;
