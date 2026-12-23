using Kamzik.Api.Auth;

namespace Kamzik.Api.Tests;

public class AuthOptionsTests
{
    [Fact]
    public void Only_listed_emails_are_allowed_by_default()
    {
        var o = new AuthOptions { AllowedEmails = ["me@example.com"] };
        Assert.True(o.IsAllowed("ME@example.com "));
        Assert.False(o.IsAllowed("other@example.com"));
        Assert.False(new AuthOptions().IsAllowed("me@example.com"));
    }

    [Fact]
    public void Any_account_is_allowed_on_the_public_site()
    {
        var o = new AuthOptions { AllowAnyAccount = true };
        Assert.True(o.IsAllowed("anyone@example.com"));
    }
}
