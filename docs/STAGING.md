# Batch 2 · develop Preview

Use the stable [develop alias](https://worldmirror-git-develop-mohammad-rofiq.vercel.app/) for all account operations. The isolated staging project uses Supabase Auth and PostgreSQL. No production data, private photo uploads, legacy imports or remote admin editor. District, reading history, community activity and course progress remain local. Only the authenticated display name and text diary are remote. Refresh or reopen the diary to see changes from another device.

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
