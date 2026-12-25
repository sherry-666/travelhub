# Sign-in, My China Trip and My Footprint: setup

Sign-in uses Auth.js (next-auth v5) with Google and Facebook, and stores accounts and saved data in the
same MongoDB database as the site (`travelhub`). Nothing here changes the site's own data collections.

Until the variables below are set, sign-in stays off and the site works as before: hearts and
footprints are saved in the visitor's browser only, and the sign-in buttons are hidden.

## 1. Railway variables (service `web`)

| Variable | Value |
| --- | --- |
| `AUTH_SECRET` | A long random string, e.g. the output of `openssl rand -base64 32` |
| `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET` | From the Google OAuth client (step 2) |
| `AUTH_FACEBOOK_ID`, `AUTH_FACEBOOK_SECRET` | From the Meta app (step 3) |
| `AUTH_URL` | Optional. Only if sign-in sends people to the wrong host, e.g. behind a custom domain: `https://your-domain` |
| `MONGODB_URI` | Already set |

Either provider can be left out; only the providers with both an ID and a secret appear.
Never commit these values. After changing them, redeploy the service.

Callback URLs, for the site's current host `go-china.up.railway.app`
(add the same paths again for any custom domain, and `http://localhost:3000` for local testing):

- Google: `https://go-china.up.railway.app/api/auth/callback/google`
- Facebook: `https://go-china.up.railway.app/api/auth/callback/facebook`

## 2. Google

1. Google Cloud console → create or pick a project.
2. APIs & Services → OAuth consent screen: app name "Go China", support email, the site's domain,
   the privacy policy link (`https://go-china.up.railway.app/en/privacy`). Scopes: `openid`, `email`,
   `profile` only. Publish the app (testing mode only lets listed test users sign in).
3. APIs & Services → Credentials → Create credentials → OAuth client ID → Web application.
   - Authorized JavaScript origins: `https://go-china.up.railway.app`
   - Authorized redirect URIs: `https://go-china.up.railway.app/api/auth/callback/google`
4. Copy the client ID and secret into `AUTH_GOOGLE_ID` and `AUTH_GOOGLE_SECRET`.

## 3. Facebook (Meta)

1. developers.facebook.com → My Apps → Create app → use case "Authenticate and request data from
   users with Facebook Login".
2. Facebook Login → Settings → Valid OAuth Redirect URIs:
   `https://go-china.up.railway.app/api/auth/callback/facebook`
3. App settings → Basic: add the privacy policy URL (`/en/privacy`), a data deletion
   instructions URL (the account page, `/en/account`, where people delete their account), the app
   domain and an icon.
4. Permissions: `public_profile` and `email` only. Switch the app to Live.
5. Copy the App ID and App Secret into `AUTH_FACEBOOK_ID` and `AUTH_FACEBOOK_SECRET`.
6. Add Facebook to the privacy policy (`src/app/[lang]/privacy/text.tsx`): it only names Google.

If someone first signs in with Google and later with Facebook using the same email, Auth.js does not
link the two automatically; the account page shows a message asking them to use the first one.

## 4. Database

New collections in `travelhub`, all private to each user:

- `users`, `accounts`, `sessions`: written by the Auth.js MongoDB adapter.
- `favorites`: `{ userId, targetType, targetId, cityId, videoId, creatorId, poiId, timestampSec, createdAt }`.
  `targetType` is `city`, `place`, `video`, `creator` or `moment` (a moment's `targetId` is `<videoId>@<seconds>`).
- `user_footprints`: `{ userId, cityId, status: want|been|none, isFavourite, visitedAt, note, stampUnlockedAt, createdAt, updatedAt }`.

Indexes (unique per user and target, unique per user and city, session expiry) are created by the
site on first use. To create them ahead of time:

```
MONGODB_URI="mongodb+srv://..." node scripts/init-user-indexes.mjs
```

## 5. How the data is protected

Visitors read what is stored, and for how long, in the privacy policy (`src/app/[lang]/privacy/text.tsx`).
Update it whenever something here changes.

- Every read and write goes through `/api/me/*`, which takes the user only from the server-side
  session cookie. No request can name a user id.
- Saved targets and city ids are checked against the site's data before they are stored.
- Those routes answer with `Cache-Control: private, no-store`; the public pages stay static and the
  private state is loaded in the browser, so no personal data enters the page cache.
- The account page (`/[lang]/account`) deletes the user, their sign-in links, sessions, saved items and
  footprints.
- The share poster shows only cities marked "Been there" and, if the person turns it on, their name.
  It never includes email, notes or visit dates, and nothing is posted automatically.
