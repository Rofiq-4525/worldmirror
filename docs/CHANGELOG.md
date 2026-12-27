# পরিবর্তনের ইতিহাস

## ২০২৬-১২-২৭ | Phase 1 | স্থানীয়, অপ্রকাশিত

- AGENTS.md-এ Production-oriented MVP, হস্তান্তর, ডেমো বিচ্ছিন্নতা, অনুমোদন ও পরিবর্তন নথিভুক্তির নির্দেশনা যোগ।
- অ্যাপ পরিবর্তনের আগে প্রকল্পের বাইরে ২১ ফাইলের ব্যাকআপ ও SHA-256 মিলিয়ে দেখা। আগের AGENTS.md আলাদা রাখা হয়েছে।
- core/engine.js-এ জেলা, নিবন্ধন ও লগইন, নোটের submit handler #app-এর ফর্মে সীমিত। countryPicker অক্ষুণ্ণ।
- app.js-এর সঙ্গে হুবহু মেলা অব্যবহৃত core/layout.html সরানো। engine.js-এ একই রুট আগে return করায় অকার্যকর sectionTitles শাখা সরানো।
- app.js-এ ২০ সেকেন্ডের timeout, HTTP ও JSON ত্রুটিতে উৎসের নাম, প্রয়োজনীয় key ও নির্দিষ্ট index-এর প্রাথমিক যাচাই, অনুপস্থিত media reference শনাক্তকরণ এবং ঐচ্ছিক ডেটার ব্যর্থতা পৃথক করা।
- engine.js-এ নির্ভরশীল রুটের বার্তা, অনুপস্থিত বইয়ের লিংক সাময়িক বাদ ও মানচিত্র ব্যর্থ হলে পুনরায় নির্বাচনের সুযোগ।
- docs-এ PROJECT_OVERVIEW, ARCHITECTURE, ROADMAP, KNOWN_ISSUES ও CHANGELOG যোগ। index.html, CSS, font, JSON ও দূরবর্তী সেবা অপরিবর্তিত।

### স্থানীয় যাচাই

মূল ফোল্ডার থেকে অস্থায়ী loopback HTTP server ও পৃথক Edge profile। ৩৯০ ও ১৩৬৬ পিক্সেলে পাঁচ ট্যাব ও গ্লোব। Library-তে Back ও Reload। Asia, BD, বই, পাঠ, কুইজ রুট, সংবাদ ফিল্টার ও Quick Updates। নমুনা অ্যাকাউন্ট নিবন্ধন, logout, login, জেলা submit, নোট save ও reload।

সার্ভারের পরীক্ষামূলক response-এ অসম্পূর্ণ news এবং ভাঙা community, library, courses, regions ও maps দিয়ে ত্রুটির আচরণ দেখা হয়েছে। মূল JSON বদলায়নি। মানচিত্রে পুনরায় বাংলাদেশ নির্বাচন করলে আট বিভাগ এসেছে। স্বাভাবিক পরীক্ষায় অপ্রত্যাশিত JavaScript exception বা network loading failure ধরা পড়েনি। সীমাবদ্ধতা KNOWN_ISSUES.md-এ।

## ২০২৬-১২-২৭ | Phase 2A | স্থানীয় Version Control প্রস্তুতি

- Phase 1-এর ২৫টি ফাইল আলাদা Phase1-Stable-20261227-032221 snapshot-এ সংরক্ষণ ও SHA-256 যাচাই।
- GitHub Desktop-এর Git ও PATH পরীক্ষা। বর্তমান ফোল্ডারে Git ইতিহাস পাওয়া যায়নি।
- নতুন .gitignore পৃথক অস্থায়ী Git repository-তে পরীক্ষা। docs/VERSION_CONTROL.md-এ সমন্বয়, branch, version, release ও rollback পরিকল্পনা যোগ।
- অ্যাপ, GitHub ও Vercel অপরিবর্তিত। commit, tag, push বা deploy করা হয়নি।

## ২০২৬-১২-২৭ | Migration Phase 1A | স্থানীয়

- Assessment0-20261227-050139-এর ২৯টি ফাইল পুনরায় যাচাই। GitHub ও Vercel source শনাক্ত করা যায়নি।
- core/engine.js-এ BUG-01 পশ্চিমবঙ্গ জেলা Save ও পুরোনো west লিংক, BUG-02 malformed region recovery ও অজানা এলাকার শিরোনাম, BUG-03 স্থানীয় ছবি রেখে অনুপলব্ধ upload-এর স্পষ্ট বার্তা। live upload চালু হয়নি।
- app.js-এ JSON পুনরায় যাচাই ও startup Retry। engine.js-এ অনুপস্থিত ঐচ্ছিক উৎস নতুন করে পড়ে বর্তমান route-এ ফিচার চালু এবং দেরিতে আসা ফলের সুরক্ষা।
- tests/phase1a.cjs যোগ। Edge-এ দুই মাপের navigation, তিন ফর্ম, অ্যাকাউন্ট, নোট, ছবি, ভুল URL, Retry, খবর ও মানচিত্র পরীক্ষায় PASS। Phase 0-এর তুলনায় ছবি ও ঘূর্ণমান গ্লোবের এলাকায় পার্থক্য। পরিচিত favicon 404 রয়ে গেছে।
- docs/PHASE_1A.md-এ BUG-04/05 পরিকল্পনা, নথির অসংগতি, প্রমাণ ও rollback। MIGRATION_PLAN.md-এ যাচাইকৃত ফল। পুরোনো নথি ও ব্যবহারকারীর ডেটা অক্ষুণ্ণ।

## ২০২৬-১২-২৭ | Phase 1B | স্থানীয়

- Phase 1A-এর ৩১টি source file সংরক্ষণ, SHA-256 মিলিয়ে পরিবর্তনের আগে 1A PASS।
- core/storage.js ও core/engine.js-এ versioned scope, session generation, tab পরিবর্তন, preference, Notebook, follow, Community, reading, course ও quiz attempt পৃথকীকরণ। পুরোনো key অক্ষুণ্ণ।
- core/registry.js ও core/identity.js-এ স্থায়ী UUID, catalog revision, legacy URL ও progress resolver। app.js-এ catalog binding এবং engine.js-এ unavailable fallback।
- core/migration.js-এ explicit export review, dry run, staged import, duplicate, resume ও rollback। কোনো বাস্তব import হয়নি।
- tests/browser.cjs-এ অভিন্ন browser helper ও font/image readiness। tests/phase1a.cjs অভিযোজিত, tests/phase1b.cjs যোগ। দুই স্যুট আলাদা চূড়ান্ত run-এ PASS।
- docs/PHASE_1B.md ও MIGRATION_PLAN.md-এ ফলাফল, সীমা ও rollback। Next.js, cloud, Git ও মূল dataset অপরিবর্তিত।

## Phase 2A · ২০২৬-১২-২৭

Next.js App Router ও TypeScript-এ startup স্থানান্তর। engine ও আটটি JSON অপরিবর্তিত। legacy/vanilla-তে আগের entry point সংরক্ষিত। এখন production export-এর ওপর regression tests চলে।

## Phase 2B · ২০২৬-১২-২৭

হেডার, নিচের ট্যাব, মেনু, দেশ নির্বাচন ও লোডিং React-এ স্থানান্তর। core/tokens.css-এ সাধারণ স্টাইলের মান রাখা হয়েছে। সরাসরি হ্যাশ লিংক থেকে ডায়ালগ বন্ধ করার সময় Next.js-এর history state সংরক্ষণ করা হয়। ডেটা ও স্টোরেজ ফরম্যাট অপরিবর্তিত। আগের সংস্করণে ফিরতে develop-এ এই কমিট revert করে preview যাচাই করো।

## Phase 2C · ২০২৬-১২-২৭

Home, Atlas, এলাকার পেজ, স্থান বাছাই ও গ্লোবের নিয়ন্ত্রণ React-এ স্থানান্তর। ক্যানভাস রেন্ডারার আলাদা মডিউলে রাখা হয়েছে। tests/phase2c.cjs-এ কৃত্রিম অবস্থান, গ্লোব ঘোরানো, মানচিত্র, সরাসরি লিংক, Back ও Reload পরীক্ষা যোগ করা হয়েছে। PROJECT_ARCHITECTURE.md এবং MIGRATION_PLAN.md এখন docs/ ফোল্ডারে।

## Phase 2D · ২০২৬-১২-২৭

World News-এর ফিড, খবরের বিস্তারিত, দেশ ও বিষয় নির্বাচন, Follow এবং Quick Updates এখন src/features/news-এ। tests/phase2d.cjs-এ ফিল্টার, Back, স্থায়ী লিংক ও রিলোড পরীক্ষা যুক্ত হয়েছে।

## Phase 2E · ২০২৬-১২-২৭

Community, Profile, Post ও Article React এবং TypeScript-এ নেওয়া হয়েছে। tests/phase2e.cjs-এ প্রোফাইল ছবি, কভার, Follow, Like, Save, মন্তব্য, শেয়ার, নিবন্ধ, Back এবং অ্যাকাউন্ট পরিবর্তনের পরীক্ষা রয়েছে।

## Phase 2F · ২০২৬-১২-২৭

Library, E-books, Magazines ও Reader React এবং TypeScript-এ সরানো হয়েছে। tests/phase2f.cjs-এ বাংলা সার্চ, লেখক, ক্যাটাগরি, পুরোনো লিংক, পৃষ্ঠা পরিবর্তন, সেভ ও বই শেষ করার পরীক্ষা আছে।

## Phase 2G · ২০২৬-১২-২৭

Courses, Lessons ও Quiz এখন React ও TypeScript-এ চলে। আগের ডেটা ও সেভের ফরম্যাট বজায় আছে। tests/phase2g.cjs সার্চ, বুকমার্ক, অগ্রগতি, Library লিংক, পুনরায় কুইজ দেওয়া এবং সেরা স্কোর পরীক্ষা করে।

## Phase 2H · ২০২৬-১২-২৭

Notebook-এর তালিকা, নোট লেখা, সম্পাদনা, ছবি যোগ ও মুছে ফেলা React ও TypeScript-এ নেওয়া হয়েছে। সংরক্ষিত নোটের ফরম্যাট একই আছে। মুছতে ব্যর্থ হলে নোটটি রেখে ত্রুটি দেখানো হয়। tests/phase2h.cjs-এ স্থান, তারিখের ক্রম, সরাসরি লিংক, বাতিল, মুছে ফেলা এবং দ্বিতীয় অ্যাকাউন্ট থেকে নোটের গোপনীয়তা পরীক্ষা করা হয়।

## Phase 2I · ২০২৬-১২-২৭

Account ও My District ফর্ম React এবং TypeScript-এ নেওয়া হয়েছে। সাইন ইন করার পর Notebook-এর আগের লিংকে ফেরা যায়। জেলা সংরক্ষণ বা সাইন আউট ব্যর্থ হলে আবার চেষ্টা করা যায়। tests/phase2i.cjs-এ একই ইমেইল দিয়ে দ্বিতীয় নিবন্ধন, ভুল পাসওয়ার্ড, সফল লগইন, আগের রাউটে ফেরা ও সংরক্ষিত জেলা পরীক্ষা করা হয়।

## Batch 1 · ২০২৬-১২-২৮

- স্থান অনুসন্ধান, ফলাফল, পেজের ত্রুটি ও পুনরায় চেষ্টা, মহাদেশের গ্যালারি, দেশের পরিচিতি, মুদ্রা, নেতৃত্ব, স্থানীয় যোগাযোগ ও অ্যাডমিন ফর্ম React ও TypeScript-এ নেওয়া হয়েছে।
- নেভিগেশনের পর সার্চের ফলাফল ফিরিয়ে আনা হয়। মানচিত্রের অ্যানিমেশন আগের কার্ডের কপি ব্যবহার করে। একই পেজে React-এর উপাদান অন্য জায়গায় সরাতে হয় না।
- যোগাযোগের নাম ও এলাকার লেখা সাধারণ টেক্সট হিসেবে দেখানো হয়। পরীক্ষায় কৃত্রিম যোগাযোগ ব্যবহার করা হয়েছে।
- ডেটা ফাইল, অ্যাকাউন্ট, সেভের ফরম্যাট ও ব্যাকএন্ড কনফিগারেশন অপরিবর্তিত।

## Phase 1 পুনঃযাচাই · ২০২৬-১২-২৮

- IndexedDB-তে নোট সংরক্ষণ ও মুছে ফেলার সময় একই নোটের অন্য ট্যাবের পরিবর্তন যাচাই। অন্য ফিচারের পুরোনো localStorage কপি থেকে লেখার আগে মান যাচাই।
- কনটেন্ট ও লেসনের স্থায়ী ID, v1 পাঠের সামঞ্জস্য, ডেটা সম্পর্ক এবং মানচিত্র যাচাই।
- আলাদা ফাইলে মালিকানাভিত্তিক স্থানান্তর ও প্রত্যাবর্তনের মহড়া। বিস্তারিত MIGRATION_PLAN.md-এ।

## ২০২৬-১২-২৮ | Batch 2 | develop Preview

- Next.js server runtime, Supabase Auth, PostgreSQL RLS, Zod ও Drizzle row types যোগ হয়েছে।
- ব্যক্তিগত টেক্সট নোটের মালিকানা, একাধিক সেশনের পরিবর্তন এবং পুরোনো সংস্করণ দিয়ে সম্পাদনা যাচাই করা হয়।
- ডেমো ডেটা স্বয়ংক্রিয়ভাবে পাঠানো হয় না। ইমেইলের সরাসরি পরীক্ষা ও আগের সংস্করণে ফেরার ধাপ [Staging নির্দেশিকায়](STAGING.md) আছে।
