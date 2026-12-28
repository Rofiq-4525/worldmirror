# WorldMirror · develop Preview

Use the stable [develop alias](https://worldmirror-git-develop-mohammad-rofiq.vercel.app/) for all account operations. The isolated staging project uses Supabase Auth and PostgreSQL. No production data, private photo uploads, legacy imports or remote admin editor. District, news preferences, guest activity and images stay local. Signed-in text diaries, community activity, library and course progress use Supabase. Reload to pick up changes from another device.

## Setup

1. For a fresh, empty staging project, apply the versioned SQL in supabase/migrations once. Never rerun it in the existing project. The auth trigger enrolls newly created accounts. A separate migration would be needed for pre-existing accounts.
2. Set the three WM variables listed in .env.example only on Vercel Preview scoped to develop. Use the alias above without a trailing slash for WM_SITE_URL. Use a publishable key only. Rebuild after configuration. Missing partial configuration or a different branch with these values fails the build. A build without any values stays in demo mode.
3. Keep email confirmation enabled. Set the staging Site URL to the alias. Allow both exact redirects below. Keep Preview protection enabled and grant testers access separately.

- https://worldmirror-git-develop-mohammad-rofiq.vercel.app/auth/callback
- https://worldmirror-git-develop-mohammad-rofiq.vercel.app/auth/callback?flow=reset

4. Before external testers join, configure approved SMTP, check delivery limits, abuse controls and retention. Use synthetic accounts. Open each confirmation or reset link in the same browser that requested it for PKCE. Verify signup, sign-in on a second device, edit conflicts, deletion, recovery and logout. No live email is sent by the automated tests.

## Data boundary and tests

Drizzle describes row types. SQL owns constraints, triggers and policies. Requests use the Supabase Data API under the user's session, with no direct database password or privileged client. Only a confirmed member with a matching live session can access their profile and notes. The private role table intentionally has no client policies. Disabled members receive no rows. Client expected IDs detect session changes. Ownership comes from the server. Version checks prevent stale edits through the app.

Run npm ci, npm run typecheck, npm run build and npm test in a clean demo checkout. The API tests use a stubbed session. Run supabase/tests/ownership.sql only on isolated staging in one transaction. It rolls back its temporary auth users and notes. Verify no residual rows. Test GET /api/wm without cookies on the configured Preview for a null user and private no-store caching. A demo build returns 404.

## Rollback

Reassign only the develop Preview alias to the prior working deployment of 35291ce. Before rebuilding that revision, remove only the three develop Preview variables. Keep staging data and local browser storage intact. Review a forward migration before resuming. Do not drop tables, restore production, or promote staging.

## Batch 4 · Google sign-in on develop

Configure a Google OAuth web client for WorldMirror staging only. Use the standard openid, email and profile scopes. Keep the audience in testing and restrict access to approved test accounts. Never put the client secret in this repository, a Vercel public variable or chat.

1. In [Google Auth Platform](https://console.cloud.google.com/auth/clients), use the authorized JavaScript origin `https://worldmirror-git-develop-mohammad-rofiq.vercel.app`. The authorized redirect URI is `https://mxxraefumvdmgndcpgra.supabase.co/auth/v1/callback`.
2. In the [Supabase Google provider settings](https://supabase.com/dashboard/project/mxxraefumvdmgndcpgra/auth/providers?provider=Google), enter the web client ID and secret, enable Google and save. Keep nonce checks enabled. Check the exact Site URL and allowed app callbacks above.
3. Reopen the account page on the stable develop alias. Test cancellation and a successful return in the same browser, verify the new member profile and sign out. Confirm that email login still works and the diary stays private. Use a designated staging account. No app rebuild is needed when enabling Google.

The form checks provider availability at mount. If disabled or unreachable, the Google button stays disabled and email remains available. A second provider check precedes sign-in. The server creates a PKCE cookie and returns a Supabase authorization URL for the fixed app callback. Google controls consent. Supabase manages identity linking and the existing enrollment trigger creates the profile for a new user. Login returns to Account. The local demo has no external sign-in.

To roll back the app change, revert this commit on develop to the behavior at 120c762. No database migration is involved. Changing provider settings is a separate administrative operation.

## Community, Library and Courses · member_activity

Only the existing develop Preview and isolated staging database use this integration. The hosted migration is recorded as 20261228025516 by the migration tool. The matching CLI-generated script is 20261228025336_member_activity.sql. Compare by name and contents before any future migration. Do not apply either existing migration again.

- On a fresh isolated test database, apply identity_notebook and member_activity in order, then inspect the output of `node scripts/seed-catalog.mjs`. Run the generated SQL once in the test database. It loads 4 sample people, 6 topics, 12 sample posts, 9 books or magazines and 5 courses. It never overwrites an existing ID. Content changes require a separate reviewed migration.
- Guests and local demo users retain the browser-only flow. Existing browser data is not imported or deleted. On the same browser and account, `/?activity=local#/community`, `/?activity=local#/library` and `/?activity=local#/study` open the previous device-only state. Remove the query and reload to resume remote mode. This switch does not affect authentication or the private diary.
- Signed-in members see the shared sample catalog and each other's new text posts, articles, comments, chosen nickname, bio and interests. An unset public name appears as Member. The private account email and display name are never used as public profile data. Profile images stay on this device. Reactions, follows, saved entries, reading position and course activity remain owner-only.
- Progress writes are serialized per member and section with optimistic version checks. Wait until Saving disappears before closing. Retry after a network interruption. Reload on a version conflict to see the server copy. The app does not automatically merge concurrent edits or promise offline delivery. Changes are fetched on first visit to a module in a page session. Reload to refresh. Only the last 25 attempts per course and the best score are retained. Quizzes are practice exercises scored in the browser, not certified assessments.
- Run supabase/tests/activity.sql on isolated staging in a single transaction. It rolls back its synthetic users, comments and test records. Check the final result and counts. The browser suite uses a synthetic transport in an isolated profile and never publishes real posts. Verify device-to-device sync with designated testers before a wider rollout. The pilot loads shared feed pages into memory. Add user moderation and deletion controls before public release.
- Roll back the app by reverting this change on develop to the behavior at 0cbc553. Keep the database tables in place and preserve member data. No destructive down migration is required.
