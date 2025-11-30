# PKCE Authentication for Blazor WebAssembly + .NET 10 API with AWS Cognito

This repo contains a minimal end-to-end setup for Blazor WebAssembly using the OAuth 2.1 authorization code flow with PKCE against **Amazon Cognito**, and a companion .NET 10 Web API that validates Cognito JWTs, enforces a custom API scope, and handles CORS for the Blazor origin. All Cognito configuration is console-driven and aligns with the latest AWS guidance for PKCE ([docs](https://docs.aws.amazon.com/cognito/latest/developerguide/using-pkce-in-authorization-code.html)).

## Projects

- `BlazorPkceClient` – Blazor WASM client (`net10.0`). Uses `Microsoft.AspNetCore.Components.WebAssembly.Authentication` to handle PKCE automatically (S256 challenge, verifier storage, token exchange). Contains a protected `/api-test` page that calls the API.
- `BlazorPkceApi` – Minimal API (`net10.0`). Configured with JWT bearer auth against Cognito (`JwtBearer`), scope-based authorization, and CORS for the Blazor origin. Exposes `/health` (public) and `/weather` (protected).

## Cognito setup (console, current UI)

1) **User Pool**: Create a pool. Sign-in identifier: Email (or Username and email). Keep default password policy. Leave MFA off for quick setup. Leave self-registration off if you prefer manual users. Keep default Cognito email delivery.  
2) **Domain**: App integration → Domain name → choose a prefix (e.g., `blazor-pkce-demo`). Hosted UI base becomes `https://<prefix>.auth.<region>.amazoncognito.com`.  
3) **App Client**: App integration → App clients → Create app client. Name `blazor-wasm-pkce-client`. Choose **Public client** (no secret). Under Hosted UI (OAuth 2.0), select **Authorization code grant** (PKCE enforced automatically per AWS docs, using S256). Callback URL: `https://localhost:5003/authentication/login-callback`. Sign-out URL: `https://localhost:5003/`. Allowed OAuth scopes: `openid`, `email`, `profile` (add the API scope after the next step). Token config: short-lived access/ID tokens (e.g., 5–15 min); enable refresh tokens (e.g., 30 days) with rotation if desired. Note the **Client ID**.  
4) **Resource Server / Scope**: App integration → Resource servers → create identifier `api://blazor-pkce-api`, scope `access` (“Access to the Blazor API”). Edit the app client to include `api://blazor-pkce-api/access` in Allowed scopes.  
5) **Test User**: Users → Create user. Set email/username, temporary password, and mark email verified if you want to skip verification for the walkthrough.

## Configure the solution

Update placeholders with your Cognito values:

- **Blazor client** (`BlazorPkceClient/Program.cs`):  
  - `options.ProviderOptions.Authority = "https://<your-prefix>.auth.<region>.amazoncognito.com"`  
  - `options.ProviderOptions.ClientId = "<your-client-id>"`  
  - Redirect URIs must match the Cognito app client: `https://localhost:5003/authentication/login-callback`, `https://localhost:5003/`  
  - API scope: `api://blazor-pkce-api/access`

- **API** (`BlazorPkceApi/appsettings.json`):  
  - `Jwt:Authority = "https://cognito-idp.<region>.amazonaws.com/<user-pool-id>"`  
  - `Jwt:Audience = "<your-client-id>"` (the Blazor public client)  
  - `Jwt:Scope = "api://blazor-pkce-api/access"`  
  - `Cors:AllowedOrigins` include `https://localhost:5003` (adjust if you change ports)

Ports used here: **API** `https://localhost:5001`, **Blazor** `https://localhost:5003`. Keep HTTPS for both.

## Run locally

In one terminal (API):
```bash
dotnet run --project BlazorPkceApi/BlazorPkceApi.csproj --urls https://localhost:5001
```

In another (Blazor WASM):
```bash
dotnet run --project BlazorPkceClient/BlazorPkceClient.csproj --urls https://localhost:5003
```

Then browse to `https://localhost:5003`, sign in via the Cognito Hosted UI, and hit `/api-test` to call the protected `/weather` endpoint. The Blazor auth handler generates the PKCE verifier/challenge automatically and attaches the access token to calls targeting the API base URL with the required scope.

## Notes and security

- PKCE (S256) is enforced automatically for public clients in Cognito; no client secret is used.  
- Access tokens should remain short-lived; enable refresh tokens with rotation for better replay protection.  
- The API rejects ID tokens via `token_use` check and enforces the custom scope.  
- Keep CORS restricted to your Blazor origin and run both apps over HTTPS (trust dev certs with `dotnet dev-certs https --trust`).  
- For production, move secrets/IDs into environment variables or a secret store and consider API Gateway JWT authorizers in front of the API as an additional guard.  
- If using a custom domain, update both Cognito and client redirect/sign-out URLs accordingly.
