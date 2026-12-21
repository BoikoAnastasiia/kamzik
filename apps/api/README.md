# Slovak Duolingo API (C# / ASP.NET Core)

Saves learning progress for signed-in users. Google sign-in, MongoDB Atlas.

## Run locally

```bash
npm run api        # API on http://localhost:5085
npm run dev        # React app on http://localhost:5173 (sends /api to the API)
npm run test:api   # C# tests (MongoDB tests need Docker running)
```

With no settings, the API keeps data **in memory** (lost on restart), and the
sign-in sheet offers "Войти как тестовый пользователь" (dev@localhost). This
only exists in Development.

## Endpoints

| Method | Path | |
|---|---|---|
| GET | `/api/health` | always 200 |
| GET | `/api/auth/config` | Google client id for the sign-in button |
| POST | `/api/auth/google` | `{credential}` from Google → session cookie |
| POST | `/api/auth/logout` | |
| GET | `/api/me` | the signed-in user |
| GET | `/api/progress` | `{version, progress}` |
| PUT | `/api/progress` | `{baseVersion, progress}` → 200, or 409 with what is stored (the app merges and retries) |

## Settings

Secrets never go in the repo. Locally they live in .NET user-secrets
(outside the repo); on Azure they will be App Service settings.

| Setting | What |
|---|---|
| `Mongo:ConnectionString` | from MongoDB Atlas (contains a password: secret) |
| `Auth:GoogleClientId` | from Google Cloud (public, but keep it in settings) |
| `Auth:AllowedEmails:0` | your Gmail address; nobody else can sign in |

### 1. MongoDB Atlas (free)

1. Sign in at https://cloud.mongodb.com and create a cluster: **M0 Free**,
   provider **Azure**, a region near you.
2. **Database Access** → Add user → password auth → "Autogenerate password"
   → role "Read and write to any database".
3. **Network Access** → Add IP → "Add current IP address".
4. **Connect** → Drivers → copy the connection string and put the password in it.
5. In your own terminal (so the password never passes through chat):

```bash
dotnet user-secrets set "Mongo:ConnectionString" "mongodb+srv://..." --project apps/api/src/SlovakDuolingo.Api
```

### 2. Google sign-in (free)

1. https://console.cloud.google.com → create a project, e.g. "slovak-duolingo".
2. **Google Auth Platform** → Get started: app name, your email; Audience
   **External**. While it is in "Testing", add your Gmail under **Test users**.
3. **Clients** → Create client → **Web application**. Authorized JavaScript
   origins: `http://localhost` and `http://localhost:5173`. No redirect URI needed.
4. Copy the **Client ID**, then:

```bash
dotnet user-secrets set "Auth:GoogleClientId" "1234-abc.apps.googleusercontent.com" --project apps/api/src/SlovakDuolingo.Api
```

```bash
dotnet user-secrets set "Auth:AllowedEmails:0" "you@gmail.com" --project apps/api/src/SlovakDuolingo.Api
```

Restart `npm run api`. The sign-in sheet now shows Google's button.
