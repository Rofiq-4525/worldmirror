# WorldMirror · Production

## প্রবেশাধিকার

- https://worldmirror-gold.vercel.app সবার জন্য খোলা। অতিথিরা নমুনা ও প্রকাশ্য লেখা পড়তে পারবেন। পোস্ট, লাইক, মন্তব্য বা সেভ করতে গেলে একই পেজে Google লগইনের প্রস্তাব পাবেন।
- Vercel Production-এ main এবং Supabase প্রকল্প gaqhrzbngxuurcrdngam ব্যবহার করো। Preview-তে develop এবং mxxraefumvdmgndcpgra আগের মতো থাকবে। দুই পরিবেশে WM_SITE_URL, WM_SUPABASE_URL ও WM_SUPABASE_PUBLISHABLE_KEY আলাদাভাবে সংরক্ষণ করো। চাবি, বাস্তব পরিচয়, কুকি ও ব্যাকআপ রিপোজিটরিতে রেখো না।
- Google Web client-এ মূল ঠিকানা ও https://gaqhrzbngxuurcrdngam.supabase.co/auth/v1/callback রাখো। Supabase Site URL মূল ঠিকানা। অনুমোদিত ফেরার ঠিকানা https://worldmirror-gold.vercel.app/auth/callback। শুধু Google provider চালু রাখো। ব্যবহারকারীর প্রথম লগইনের জন্য নতুন অ্যাকাউন্ট তৈরি সক্রিয় থাকা দরকার।
- প্রথমবার যাচাইকৃত Google পরিচয়ে লগইন করলে সাধারণ সদস্য তৈরি হয়। wm_private.pilot_invites এখন পরিচয়ের হ্যাশ ও সক্রিয়তার অবস্থা রাখে। স্থগিত সদস্য আবার লগইন করলেও নিজে থেকে সক্রিয় হবেন না।
- অতিথিরা published=true লেখা, তার প্রকাশ্য মন্তব্য এবং প্রকাশ্য প্রোফাইল কার্ডের নির্বাচিত অংশ পড়তে পারেন। পুরোনো সদস্যদের লেখা স্বয়ংক্রিয়ভাবে প্রকাশ হয় না। নোট, অগ্রগতি ও ইমেইল ব্যক্তিগত।

## ইনস্টল ও যাচাই

Production-এর প্রাথমিক migration 20261228072916_worldmirror_initial_pilot। একবারেই supabase/migrations/202612280001_identity_notebook.sql, supabase/migrations/20261228025336_member_activity.sql এবং supabase/production/20261228072549_pilot_access.sql এই ক্রমে প্রয়োগ হয়েছে। চালু প্রকল্পে এগুলো আবার চালিয়ো না। Production-এর বিশেষ নিয়ম staging-এ চালিয়ো না। পরের পরিবর্তনের জন্য নতুন versioned migration ও ইতিহাস মিলিয়ে নাও।

নতুন খালি ডেটাবেসে আগে একই তিনটি ফাইল এক transaction-এ চালাও। node scripts/seed-catalog.mjs দিয়ে তৈরি SQL-এ শুধু পর্যালোচিত ৩৬টি নমুনা থাকে। এগুলো wm_catalog-এ থাকে। বাস্তব সদস্যের টেবিল অথবা আমন্ত্রণ তালিকায় এই SQL লেখে না।

১. বিচ্ছিন্ন খালি স্থানীয় PostgreSQL-এ supabase/tests/pilot-fixture.sql দিয়ে কৃত্রিম Auth টেবিল তৈরি করো। এরপর উপরের তিনটি SQL, নমুনা ও supabase/tests/pilot.sql ক্রমানুসারে চালাও। হোস্ট করা ডেটাবেসে fixture ব্যবহার কোরো না। পরীক্ষার transaction শেষে কৃত্রিম রেকর্ড থাকবে না।
২. npm run typecheck, npm run build, npm run pretest, node --test tests/*.test.mjs ও প্রাসঙ্গিক ব্রাউজার পরীক্ষাগুলো চালাও। নতুন main প্রকাশের আগে Preview ও পুরোনো লাইভ সংস্করণের পরিচয় মিলিয়ে নাও।
৩. মালিক ও সাধারণ সদস্যের আলাদা ক্ষমতা এবং অতিথির লেখার নিষেধাজ্ঞা যাচাই করো। প্রকাশের পর মূল সাইটের Account থেকে একই ব্রাউজারে Google দিয়ে ঢোকো। Account-এ ফিরে প্রোফাইল, Reload ও Sign out যাচাই করো। কোনো callback code, ব্যক্তিগত নোট বা টোকেন রেকর্ড কোরো না।

## জরুরি ব্যবস্থা ও পুনরুদ্ধার

- সদস্য স্থগিত করলে পুরোনো সেশনেও ব্যক্তিগত ডেটা বন্ধ হয়। প্রয়োজনে সংশ্লিষ্ট সেশন প্রত্যাহার করো। সব নতুন লগইন থামাতে Google provider বন্ধ করো। আগে লোড হওয়া লেখা বা স্থানীয় ছবি এতে মুছবে না।
- আগের ওয়েব সংস্করণ dpl_2EKQb7meXdeEGdiSrjU9mbKPnwZH, commit 718ef0d78ea3d829f11d637173d9353ea387dd01। প্রয়োজনে অনুমতি নিয়ে ফিরিয়ে দাও। আলাদাভাবে নতুন migration-এর anon SELECT অধিকার প্রত্যাহার এবং management migration থেকে সংশ্লিষ্ট নিবন্ধন ও নিয়ন্ত্রণ ফাংশনের আগের সংজ্ঞা ফিরিয়ে নতুন migration তৈরি করো। সদস্য তালিকা পর্যালোচনা করো। টেবিল বা তথ্য মুছবে না।
- স্থানীয় মহড়ায় খালি ডেটাবেসে কাঠামো ও নমুনা ফিরিয়ে কৃত্রিম পরিচয় দিয়ে পড়া ও লেখা পরীক্ষা করা হয়েছে। এটি ব্যক্তিগত ডেটার ব্যাকআপ নয়। প্রকৃত ব্যবহারকারী বাড়ানোর আগে এনক্রিপ্টেড ব্যাকআপের স্থান, সময়সূচি, সংরক্ষণকাল ও দায়িত্বপ্রাপ্ত ব্যক্তি নির্ধারণ করো। আলাদা পরিবেশে Auth, সদস্য, ব্যক্তিগত ডেটা ও মিডিয়া মিলিয়ে পুনরুদ্ধার পরীক্ষা করো। অনুমতি ছাড়া সরাসরি Production restore কোরো না।
- গোপনীয়তার নোটিশ, যোগাযোগ, অ্যাকাউন্ট মুছে দেওয়ার প্রক্রিয়া এবং পোস্ট পর্যালোচনার দায়িত্ব নির্ধারণ করো।

## সদস্য নিয়ন্ত্রণ ও সাত দিনের কপি

মালিকের Account → Manage members থেকে সদস্যের প্রবেশ স্থগিত বা পুনরায় চালু করা যায়। অ্যাপে আমন্ত্রণ বা ২০ জনের সীমা নেই। Google OAuth Audience-এ বাইরের ব্যবহারকারীদের প্রবেশও যাচাই করো।

- Management পরীক্ষার পর supabase/production/20261228220544_open_google_membership.sql এবং বিচ্ছিন্ন পরীক্ষার পরিবেশে supabase/tests/open-membership.sql চালাও। Production-এ শুধু নতুন migration প্রয়োগ করো।
- Pause করলে পরবর্তী অনুরোধ থেকেই সদস্যের ডেটা বন্ধ হয়। আগে দেখা তথ্য ও স্থানীয় ছবি মুছে যায় না। Resume করলে আগের সেশনও আবার কাজ করতে পারে। নতুন সদস্যের আগে গোপনীয়তা, সহায়তা ও তথ্য মুছে দেওয়ার প্রক্রিয়া নিশ্চিত করো।
- Production-এ একবারই supabase/production/20261228074356_pilot_management.sql ও supabase/operations/activate-pilot.sql এক transaction-এ চালানো হয়েছে। একমাত্র যাচাইকৃত মালিকের পরিচয় মিলিয়ে নিয়েই এই ধাপ চালাতে হয়। অন্য পরিবেশে স্বয়ংক্রিয়ভাবে মালিক নির্ধারণ কোরো না। স্থানীয় কৃত্রিম ডেটাবেসে management migration-এর পর supabase/tests/management.sql চালাও। সেখানে activation script ব্যবহার কোরো না।
- প্রতিদিন ২০:০০ UTC অর্থাৎ বাংলাদেশে রাত ২টায় worldmirror-daily-copy কাজটি চলে। wm_private.daily_copies-এ আজসহ সাত দিনের অ্যাপ রেকর্ড থাকে। Auth, পাসওয়ার্ড, সেশন, ডিভাইসের ছবি ও Cloudinary ফাইল এতে নেই। নমুনা থাকে Git-এ। অ্যাপ শুধু সর্বশেষ কপির সময় দেখায়। তথ্য মুছলে পুরোনো কপিতে সাত দিন পর্যন্ত থাকতে পারে। কপি একই প্রকল্পের জায়গা ব্যবহার করে। স্থান ও cron.job_run_details পর্যবেক্ষণ করো।
- পুনরুদ্ধারে আলাদা সুরক্ষিত ডেটাবেসে একই schema বসিয়ে দিনভিত্তিক payload পরীক্ষা করো। management.sql-এ jsonb_populate_recordset দিয়ে নোট যাচাইয়ের উদাহরণ আছে। Auth পরিচয় ও সদস্যের সম্পর্ক মিলিয়ে নাও। অনুমতি ফেরানোর আগে বর্তমান বাতিলের তালিকা মিলিয়ে নাও। মালিকের অনুমতি ছাড়া লাইভ রেকর্ডে লিখবে না।

## Editorial desk

Apply the editorial migration once after open_google_membership. Test supabase/tests/editorial.sql only on the isolated fixture after the opening migrations. The old NOLOGIN submission path is retired by the staff migration. Public clients can read released documents through wm_publications. wm_editor_desk checks the existing owner identity on every operation. Staff roles and reporting lines are independent of public members. New delegates require separate restricted functions and grants. No delegate is enabled yet.

Each edit or publication increments the version and appends an event. The UI displays the ten most recent events per item. The existing daily member copy does not include editorial tables. Preserve these separately before any restore. To roll back, revert the web commit, revoke execute on both new public RPCs from anon and authenticated and on wm_editor.submit from wm_azim_ahmed with an approved follow-up migration. Keep the private tables and event history.

## Staff access

Apply the staff migration once after editorial. Requires pgcrypto in extensions. In the local fixture run the historical editorial test before the staff migration, then staff.sql afterwards. Never run fixture SQL on hosted data. No second owner or default credential is created. Owner access uses the existing verified Google identity and database owner check. Staff use a separate eight-hour HttpOnly session. Five failed logins lock an ID for fifteen minutes. Saving permissions, changing a password or dismissing an ID invalidates all its sessions. Dismiss preserves posts, history and previously downloaded copies. IDs are permanent and should not be recycled between people.

For an incident, dismiss affected accounts first. Roll back the web deployment if needed. Keep the old submission function disabled and preserve private files, accounts and revisions. To disable staff access completely, revoke execution of wm_staff_login and wm_staff_desk from anon in an approved follow-up migration. The existing member backup does not include staff or editorial tables. File quota counts all retained attachments including historical revisions. Unlinked uploads expire on a later upload after 24 hours. Image and PDF signatures are checked, PDFs download as attachments. No antivirus service is included.
