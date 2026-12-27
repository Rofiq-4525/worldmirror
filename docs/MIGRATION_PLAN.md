# WorldMirror · ধাপে ধাপে মাইগ্রেশন

Softorik · ২৭ ডিসেম্বর ২০২৬ · পরিকল্পনা ১.০

**অবস্থা** — ২৭ ডিসেম্বর ২০২৬। নিচে স্থানীয় Phase 1B পর্যন্ত যাচাইকৃত ফল দেওয়া হয়েছে। প্রতিটি ধাপ শেষে সংশ্লিষ্ট commit বা snapshot, পরীক্ষার ফল ও বাকি ঝুঁকি লিখে ঘরে টিক দাও। [কাঠামো](PROJECT_ARCHITECTURE.md) ও [কাজের নিয়ম](../AGENTS.md) পাশাপাশি পড়ো।

## ০ · কোন সংস্করণ থেকে শুরু হবে

পর্যালোচনার কপি `WorldMirror-LiveServer-Fix.zip`। এই কপির SHA-256 নিচে দেওয়া হলো।

`5c41e6181d5c62658f1a1b5c22eacdac25c5f82572d22a46679da9c9a0489157`

- [x] বর্তমান কপি, ZIP ও Git অবস্থা তুলনা নথিভুক্ত। স্থানীয় .git নেই। remote তুলনা বাকি।
- [x] Assessment0-20261227-050139-এর ২৯টি ফাইল যাচাইকৃত। বর্তমান স্থানীয় কপি অস্থায়ী রেফারেন্স।
- [ ] স্থানীয় HTTP সার্ভারে নতুন browser profile দিয়ে চালাও। মোবাইল ও ডেস্কটপে নিচের গ্রহণযোগ্যতা তালিকা অনুসারে ভিডিও বা screenshot, console ও network ফল রাখো। ব্যক্তিগত ডেটা বাদ দাও।

**এই কপির পর্যবেক্ষণ** — app.js সাতটি JSON পড়ে, template বসিয়ে পাঁচটি DOM ID পরীক্ষা করে start চালায়। maps.json আলাদাভাবে লোড হয়। আটটি JSON পড়া গেছে। media.json-এ ৮৭২টি key আছে। URL-গুলোর প্রাপ্যতা আলাদাভাবে যাচাই করতে হবে। এই ZIP-এ core/layout.html নেই। অন্য কপিতে থাকলে ব্যবহার খুঁজে দেখো।

**পরবর্তী ধাপে যাওয়ার শর্ত** — উৎস সংরক্ষিত, চালানোর পদ্ধতি পুনরাবৃত্তিযোগ্য এবং আগের ত্রুটি ও কাঙ্ক্ষিত আচরণ পৃথক তালিকায় আছে।

## ১ · পুরোনো অ্যাপের গুরুত্বপূর্ণ ত্রুটি যাচাই

- [x] দুই মাপে পাঁচটি DOM ID ও সক্রিয় ট্যাব যাচাই। শুধু হেডার দেখানোর সমস্যা পুনরুৎপাদিত হয়নি।
- [x] My District, Sign in, registration ও Notebook submit tests/phase1a.cjs দিয়ে পরীক্ষা।
- [x] অনুপস্থিত uploadPhoto নির্ভরতা সরানো হয়েছে। স্থানীয় ছবি ও simulated unavailable branch পরীক্ষিত। live upload বন্ধ।
- [x] ঐচ্ছিক JSON ত্রুটিতে feature Retry এবং আবশ্যিক regions ব্যর্থতায় Reload Retry পরীক্ষিত।

**ফেরার পথ** — প্রতিটি সংশোধন আলাদা রাখো। নতুন ত্রুটি হলে শুধু সংশ্লিষ্ট পরিবর্তন ফিরিয়ে পুরোনো test আবার চালাও।

## ২ · আলাদা Next.js ভিত্তি

- [x] মূল demo চালু রেখে আলাদা কাজের কপিতে Next.js, React, TypeScript strict, CSS Modules এবং test scripts তৈরি করো। runtime ও package manager সংস্করণ এবং lockfile রাখো।
- [ ] development, staging, production-এর config আলাদা করো। উদাহরণ ফাইলে শুধু variable-এর নাম রাখো। Preview যেন বাস্তব ডেটাবেসে লিখতে না পারে তা পরীক্ষা করো।
- [x] পুরোনো ফন্ট ও লাইসেন্স, রং, দূরত্ব, হেডার, ট্যাববার ও responsive layout হুবহু মিলিয়ে নাও। প্রথমে কৃত্রিম বা বিদ্যমান read-only JSON ব্যবহার করো।
- [x] মূল লিংকে globe খুলবে। বর্তমান #/world-news, #/community, #/study সহ প্রকৃত hash route তালিকা তৈরি করো। পরীক্ষিত mapping দিয়ে পুরোনো লিংক, Back ও Reload সচল রাখো।

**শর্ত** — build সফল ও দুই মাপের visual comparison অনুমোদিত। নতুন অংশ ব্যর্থ হলে সংরক্ষিত demo-তে ফেরা যায়।

## ৩ · তথ্য স্থানান্তরের মহড়া

| বর্তমান উৎস | গন্তব্য ও পরীক্ষা |
|---|---|
| countries.json, regions.json | স্থায়ী ID, parent ও ভাষা সংরক্ষণ। প্রতিটি স্তরে গণনা, duplicate ও orphan যাচাই |
| maps.json | gzip খুলে key ও coordinate পরীক্ষা। PostGIS geometry যাচাই এবং পরিচিত সীমানার সঙ্গে দৃশ্য মিলিয়ে দেখা |
| media.json | প্রতিটি key থেকে আসল URL মিলিয়ে দেখা। হারানো @media: reference ও ব্যর্থ URL আলাদা তালিকায় |
| news.json, community.json | খবর, category, demo profile ও post-এর সম্পর্ক ঠিক রাখা। demo-কে আলাদা test seed হিসেবে চিহ্নিত করা |
| library.json, courses.json | বই, কোর্স, lesson ও quiz-এর উৎস ID এবং সম্পর্ক মিলিয়ে দেখা |
| IndexedDB ও localStorage | jomindarBook, wm.country, wm.news.follow, wm.community.v1, wm.read.v1 ও wm.courses.v1-এর ধরন ও মালিকানা যাচাই |

- [ ] staging database-এ Drizzle migration ও PostGIS চালিয়ে প্রথমে dry run করো। উৎস key থেকে গন্তব্য ID-এর mapping রাখো। একই import দুবার চালিয়ে duplicate তৈরি হয় কি না দেখো।
- [ ] প্রতিটি dataset-এর source count, imported count, skipped, rejected ও কারণ লিখো। ভাঙা সম্পর্ক বা অজানা ঘাটতি থাকলে সেই অংশ প্রকাশ বন্ধ রাখো।
- [ ] পুরোনো ডিভাইসের তথ্য ব্যবহারকারীর সম্মতিতে সঠিক অ্যাকাউন্টে স্থানান্তর করো। ভিন্ন origin-এ সরাসরি browser storage পাওয়া যাবে ধরে নিও না। প্রয়োজন হলে পুরোনো origin থেকে export এবং যাচাইকৃত import দাও। দ্বন্দ্বে আগের নোট overwrite কোরো না।

**ফেরার পথ** — ব্যর্থ transaction rollback করো। আলাদা test database পুনর্গঠন করে আবার চলো। মূল JSON ও স্থানীয় ডেটা অক্ষত থাকবে।

## ৪ · পরিচয় ও ফিচার স্থানান্তর

প্রথমে পরিচয় ও অনুমতি যাচাই করো। এরপর একবারে একটি মডিউল বদলাও। পরীক্ষায় উত্তীর্ণ হওয়ার আগে পুরোনো পথ সরাবে না।

| যাচাই | গ্রহণযোগ্য ফল |
|---|---|
| পরিচয় | নিবন্ধন, verification, login, reset ও logout কাজ করে। দ্বিতীয় account অন্যের নোট পড়তে বা বদলাতে পারে না |
| Home ও Explorer | মাঝের লোগোতে Home, globe ঘোরানো, এশিয়া → বাংলাদেশ → অঞ্চল, মানচিত্র ও দেশ বদল কাজ করে |
| হেডার ও ভাষা | BD, menu, Notebook, country picker, account দৃশ্যমান। বাটন ইংরেজি, স্থানের নাম ডিফল্ট বাংলা ও ‘আমার অবস্থান’ বাংলায় |
| World News | Positive/Negative, Country/Topic, ছবি থেকে বিস্তারিত, Quick Updates, Short Info, Morning/Evening Brief ও Highlights ঠিক থাকে |
| Community | profile, cover, bio, interests, post, reaction ও comment। অনুমতি ছাড়া অন্যের লেখা বদলানো যায় না |
| Library | ই-বুক খুলে পড়া ও সর্বশেষ অবস্থানে ফেরা যায় |
| Courses | enrollment, lesson, quiz ও progress reload-এর পরও সঠিক |
| Notebook | তৈরি, সম্পাদনা, সংরক্ষণ ও পুনরায় খোলা। account বদলালে আগের নোট দেখা যায় না |

- [ ] প্রতিটি মডিউলের unit, integration ও Playwright ফল লিখে রাখো। স্থির test data, নির্দিষ্ট viewport ও একই ফন্টে তুলনা করো। screenshot-এর জন্য ঘূর্ণন স্থির রাখলেও globe interaction আলাদা পরীক্ষা করো।
- [ ] feature flag বন্ধ করে আগের পথ যাচাই করো। একই রেকর্ড দুই ব্যবস্থায় অসামঞ্জস্যপূর্ণভাবে লেখা বন্ধ রাখো।

## ৫ · PWA, নিরাপত্তা ও পুনরুদ্ধার

- [ ] manifest, icon, installation, service worker update, offline fallback ও পুরোনো cache পরিষ্কার পরীক্ষা করো। Offline লেখা সংরক্ষিত না হলে সফল বার্তা দেবে না।
- [ ] সরাসরি API ও database policy পরীক্ষায় Guest, মালিক, দ্বিতীয় account, Moderator ও Admin যাচাই করো। 2FA, rate limit, upload validation ও গোপন তথ্য ফাঁসের পরীক্ষা করো।
- [ ] কোড, schema, ডেটা, Auth configuration ও আসল media-এর স্বতন্ত্র backup নাও। গোপন মান নিরাপদ ভাণ্ডারে রাখো। খালি বিচ্ছিন্ন পরিবেশে restore করে login, sample note, media, map ও quiz যাচাই করো।
- [ ] শেষ উপলব্ধ ডেটার সময় এবং সেবা ফেরাতে সময় লিখো। ২৪ ঘণ্টার তথ্যক্ষতি ও ৪–৮ ঘণ্টার পুনরুদ্ধার লক্ষ্য পূরণ না হলে ঘাটতি জানাও।

## ৬ · নিয়ন্ত্রিত প্রকাশ ও হস্তান্তর

- [ ] GitHub Actions-এ lint, typecheck, unit, integration, build, browser ও visual test চালাও। staging-এ mobile, desktop, accessibility ও performance ফল পর্যালোচনা করো। অনুমতি ছাড়া production-এ load test নয়।
- [ ] বাস্তব ব্যবহারকারীর আগে privacy notice, feedback, account deletion, সহায়তার দায়িত্ব ও জরুরি বন্ধের পথ ঠিক করো। staging-এ কৃত্রিম তথ্য রাখো। অনুমোদিত production pilot-এ সীমিত প্রবেশ দাও।
- [ ] প্রস্তাবিত দল ১০ → ৫০ → ২০০ জন। প্রতিটি ধাপে মূল কাজ সম্পন্নের হার, ব্যর্থতা ও মন্তব্য পর্যালোচনা করো। অনুমতিভঙ্গ, ডেটা হারানো বা login ব্যর্থতার গুরুতর সমস্যা থাকলে সম্প্রসারণ বন্ধ করো।
- [ ] আগে schema-তে নতুন ক্ষেত্র যোগ করো, তথ্য পূরণ ও যাচাই করো, তারপর নতুন কোড চালাও। আগের সংস্করণ ফেরানোর সময় পার হওয়ার পরই পুরোনো ক্ষেত্র অপসারণ বিবেচনা করো।
- [ ] জরুরি অবস্থায় ফিচার বন্ধ, ক্ষতিকর লেখা স্থগিত ও আগের সামঞ্জস্যপূর্ণ release ফেরাও। নতুন ডেটা থাকলে সরাসরি পুরোনো backup চাপিয়ে দিও না। আলাদা restore করে পার্থক্য মিলিয়ে অনুমোদনের পর ফিরিয়ে আনো।
- [ ] হস্তান্তরে setup নির্দেশনা, environment variable তালিকা, schema, role matrix, test report, known issues, restore মহড়ার ফল, release history ও অ্যাক্সেসের দায়িত্ব দাও। নতুন ডেভেলপার পরিষ্কার কপি থেকে স্থানীয়ভাবে অ্যাপ চালিয়ে দেখাবেন।

### প্রতিটি ধাপের রেকর্ড

| ধাপ ও তারিখ | সংস্করণ | পরীক্ষার প্রমাণ | সমস্যা ও দায়িত্ব | ফেরার পথ | অনুমোদন |
|---|---|---|---|---|---|
| ০ · ২৭ ডিসেম্বর ২০২৬ | Assessment0-20261227-050139 | ২৯টি SHA-256 মিলেছে, ১৭টি screenshot | remote SHA ও পূর্ণ visual approval বাকি | source snapshot | অস্থায়ী স্থানীয় রেফারেন্স |
| ১এ · ২৭ ডিসেম্বর ২০২৬ | স্থানীয়, commit হয়নি | [ফল ও পরিকল্পনা](PHASE_1A.md), tests/phase1a.cjs PASS | BUG-04/05 পরিকল্পনা, বাস্তবায়ন বাকি | Phase 0 source | স্থানীয় সংশোধন অনুমোদিত, release নয় |
| ১বি · ২৭ ডিসেম্বর ২০২৬ | স্থানীয় v2 storage, wm-catalog-v1 | [রিপোর্ট](PHASE_1B.md), 1A ও 1B PASS | বাস্তব import, remote ও visual অনুমোদন বাকি | Phase1A-Source-20261227-070537 | স্থানীয় কাজ অনুমোদিত, release নয় |

- [x] BUG-01 নির্বাচিত পশ্চিমবঙ্গ জেলার পেজ, পুরোনো #/west ও Reload পরীক্ষা।
- [x] BUG-02 বিকৃত URL থেকে Home-এ ফেরা ও সঠিক encoded ID পরীক্ষা।
- [x] BUG-04 ও BUG-05 বাস্তবায়নের পরিকল্পনা এবং legacy Firebase নথির পর্যালোচনা। ব্যবহারকারীর ডেটা পরিবর্তন হয়নি।
- [ ] নির্দিষ্ট GitHub উৎস ও Vercel live SHA মিলিয়ে দেখা। পূর্ণ গ্রহণযোগ্যতা অনুমোদন বাকি।

### ১বি · পরিচয় ও ডেটা পৃথকীকরণ

- [x] ৩১ ফাইলের Phase 1A snapshot ও SHA-256 এবং পরিবর্তনের আগের পরীক্ষার ফল যাচাই।
- [x] Guest, device, demo ও ভবিষ্যৎ auth scope। দুই demo account ও একাধিক tab দিয়ে পরীক্ষা।
- [x] স্থায়ী ID mapping, পুরোনো লিংক ও progress রূপান্তর, reorder, insertion ও deleted book পরীক্ষা।
- [x] synthetic dry run, duplicate, অজানা মালিক, invalid reference, partial resume ও rollback পরীক্ষা।
- [x] দুই মাপে ছবি ও font লোডের পর screenshot তুলনা। পর্যবেক্ষণ docs/PHASE_1B.md-এ।
- [ ] বাস্তব ডেটা import ও server ownership যাচাই আলাদা অনুমোদনসাপেক্ষ। সেই সময় ধাপ ২ শুরু হয়নি।

## Phase 2A · ২৭ ডিসেম্বর ২০২৬

মূল commit fccbe31। Next.js static export, strict TypeScript, CSS Modules ও পরীক্ষার ব্যবস্থা চালু। README.md-তে legacy route তালিকা আছে। স্থানীয় ছবিতে Chromium-এ পাঁচ ট্যাবের ৩৯০×৮৫০ ও ১৩৬৬×৮৫০ স্ক্রিনশট মিলে গেছে। ব্রাউজারের দুই suite পাস করেছে। সরাসরি Cloudinary পরীক্ষায় নেটওয়ার্ক ব্যর্থতা ছিল। বাস্তব ফোন, অনলাইন মিডিয়া ও মালিকের visual approval বাকি। পরিবেশের নাম ও configuration guard আছে। পরবর্তী ধাপে আলাদা database ও server-side authorization প্রয়োজন।

## Phase 2B ও 2C · ২৭ ডিসেম্বর ২০২৬

Phase 2B-তে হেডার, মেনু, দেশ নির্বাচন ও ট্যাব React-এ এসেছে। Phase 2C-তে Home, Atlas, এলাকার পেজ, স্থান বাছাইয়ের কার্ড ও গ্লোবের নিয়ন্ত্রণ src/features/explorer-এ রাখা হয়েছে। ভূগোলের তথ্য ও স্থান পছন্দের ফরম্যাট একই আছে। ক্যানভাসে আঁকা ও মানচিত্রের অ্যানিমেশন core/explorer/globe.js-এ থাকে। দেশ পরিচিতি, স্থানীয় যোগাযোগ ও সার্চের কিছু অংশ এখনও পুরোনো ইঞ্জিনে আছে।

পরীক্ষা করতে [README](../README.md) অনুসরণ করো। Phase 2C ফেরাতে develop-এ এই ধাপের commit revert করে নতুন Preview যাচাই করো। ব্যক্তিগত তথ্য মুছতে হবে না।

## Phase 2D · ২০২৬-১২-২৭

World News এখন React ও TypeScript-এ চলে। core/engine.js হ্যাশ রাউটিং, নির্বাচিত দেশ, ডায়ালগের ব্রাউজার ইতিহাস ও ব্যবহারকারীভিত্তিক স্টোরেজ সংযোগ দেয়। খবরের আইডি ও স্টোরেজ ফরম্যাট একই। পরীক্ষার জন্য npm run build-এর পরে npm test চালাও। আগের সংস্করণে ফিরতে develop-এ Phase 2D কমিট revert করে Preview যাচাই করো। কোনো ব্যবহারকারীর তথ্য মোছার প্রয়োজন নেই।

## Phase 2E · ২০২৬-১২-২৭

Community ফিচারের কোড src/features/community/ ফোল্ডারে। রাউটিং, ব্রাউজারের ইতিহাস ও ব্যবহারকারীভিত্তিক সংরক্ষণ আগের ইঞ্জিনে থাকে। ডায়ালগ বন্ধ হলে বা অ্যাকাউন্ট বদলালে অসমাপ্ত ছবি প্রক্রিয়াকরণের ফল সেভ হয় না। পুরোনো লিংক ও ডেটার ফরম্যাট একই। বাস্তব ব্যবহারকারীর মধ্যে প্রকাশ, ক্লাউডে ছবি আপলোড ও সার্ভারের অনুমতি যাচাই এই ধাপে চালু হয়নি।

পরীক্ষার জন্য npm run build এবং npm test চালাও। আগের সংস্করণে ফেরার জন্য develop-এ Phase 2E কমিট revert করে Preview যাচাই করো। ব্যবহারকারীর তথ্য মোছার প্রয়োজন নেই।

## Phase 2F · ২০২৬-১২-২৭

src/features/library/ ফোল্ডারে Shelf, Cover, Reader ও পাঠের অগ্রগতি পরিচালনার কোড আছে। core/engine.js আগের রাউটার ও অ্যাকাউন্টভিত্তিক স্টোরেজের সঙ্গে সংযোগ দেয়। আগের বইয়ের আইডি, সংস্করণের আইডি ও সংখ্যাভিত্তিক লিংক ব্যবহার করা যায়। বই ও ম্যাগাজিনের নমুনা এবং ডেটা ফরম্যাট অপরিবর্তিত। সার্চ বক্স ও প্রচ্ছদের যে স্টাইল Courses-ও ব্যবহার করে, তা core/base.css-এ আছে।

যাচাই করতে npm run build-এর পর npm test চালাও। আগের অবস্থায় ফিরতে develop-এ Phase 2F কমিট revert করে Preview পরীক্ষা করো। ব্রাউজারে সংরক্ষিত তথ্য মুছতে হবে না।

## Phase 2G · ২০২৬-১২-২৭

src/features/courses/ কোর্স ও কুইজ দেখায়। core/engine.js আগের #/study ও #/quiz লিংক, সংখ্যাভিত্তিক ও স্থায়ী আইডি এবং অ্যাকাউন্টভিত্তিক ব্রাউজার স্টোরেজের সংযোগ রাখে। অন্য ডিভাইসে অগ্রগতি সিঙ্ক হয় না।

যাচাই করতে npm run typecheck, npm run build ও npm test চালাও। প্রয়োজন হলে develop-এ Phase 2G কমিট revert করে Preview পরীক্ষা করো। ব্রাউজারের সেভ মুছতে হবে না।

## Phase 2H · ২০২৬-১২-২৭

core/engine.js সাইন-ইন, #/book ও #/write রাউট, এলাকার নাম, সার্চ এবং অ্যাকাউন্টভিত্তিক স্টোরেজ পরিচালনা করে। src/features/notebook/ কেবল নির্দিষ্ট কনটেইনারে React চালায়। স্টোরেজের পুরোনো কী ও নোটের আইডি বহাল আছে। ডেমোতে ছবি স্থানীয়। সার্ভারভিত্তিক অনুমতি ও সিঙ্ক ভবিষ্যৎ কাজ।

npm run typecheck, npm run build ও npm test দিয়ে যাচাই করো। প্রয়োজন হলে develop-এ Phase 2H কমিট revert করে Preview যাচাই করো। সংরক্ষিত নোট মুছতে হবে না।

## Phase 2I · ২০২৬-১২-২৭

src/features/account/ ফর্ম ও প্রোফাইল দেখায়। core/engine.js রাউট, ডেমো লগইন, সেশন ও অঞ্চল সংরক্ষণ পরিচালনা করে। অ্যাকাউন্টের পুরোনো স্টোরেজ কী ও রেকর্ডের ধরন একই আছে। সার্ভারভিত্তিক পরিচয় যাচাই ও অন্য ডিভাইসে সিঙ্ক ভবিষ্যৎ কাজ।

npm run typecheck, npm run build ও npm test দিয়ে যাচাই করো। প্রয়োজনে develop-এ Phase 2I কমিট revert করে Preview পরীক্ষা করো। ডেমো ডেটা মুছতে হবে না।

## Batch 1 · ২০২৬-১২-২৮

Phase 2I-এর পর অবশিষ্ট পেজ ও ফর্ম React-এ নেওয়া হয়েছে। src/features/search/mount.tsx পেজের সীমানা নিয়ন্ত্রণ করে। src/features/explorer/Details.tsx দেশের তথ্য, গ্যালারি ও ছবি দেখায়। src/features/admin/ আগে থেকে থাকা ডেমো API ব্যবহার করে।

core/engine.js-এ এখনও হ্যাশ রাউটার, সেশন, ডেটা ও ডায়ালগের ইতিহাস আছে। core/explorer/globe.js ক্যানভাস ও মানচিত্রের অ্যানিমেশন চালায়। সব JavaScript TypeScript-এ রূপান্তর এই ধাপের অংশ নয়। ডেমো অ্যাডমিন বা স্থানীয় পরিচয়কে সার্ভারের প্রবেশাধিকার হিসেবে ব্যবহার করা যাবে না।

npm run typecheck, npm run build এবং npm test চালাও। tests/batch1.cjs দিয়ে সার্চ, Back, ডায়ালগ, এলাকার সম্পাদনা ও যোগাযোগ পরীক্ষা করো। কোনো বাস্তব ডেটা ব্যবহার কোরো না। প্রয়োজনে develop-এ Batch 1 কমিট revert করে Preview পরীক্ষা করো। আগের কোড f4e6c9c। ব্রাউজারের তথ্য মুছতে হবে না।

## Phase 1 পুনঃযাচাই · ২০২৬-১২-২৮

### স্থায়ী পরিচয় ও পুরোনো কনটেন্ট

ডেটার নতুন ফরম্যাটে বই, সংবাদ, কোর্স, লেসন ও প্রোফাইলের array-র শেষ ঘরে id সহ object থাকে। টপিকের ক্ষেত্রে id ও label এবং পোস্টে আগের id-এর সঙ্গে permanentId থাকে। প্রথমবার রূপান্তরে আগের রেজিস্ট্রির legacy ক্রম ধরে ID বসিয়ে সব পুরোনো মান v1 digest-এর সঙ্গে যাচাই করা হয়েছে। পরবর্তী সম্পাদনায় আইডি রেখে লেখা বদলাও। ক্রম বদলালে আইডি একই সারির সঙ্গে সরবে। নতুন কনটেন্টের জন্য core/registry.js-এ নতুন আইডি নথিভুক্ত করো। আগের ID, alias বা slot পুনর্ব্যবহার কোরো না।

core/identity.js পুরোনো আইডিবিহীন v1 সারি আগে নিবন্ধিত হুবহু মিলে গেলে পড়তে পারে। অপরিচিত পুরোনো সারিকে অন্য রেকর্ড ধরে নেয় না। scripts/catalog.mjs বিল্ডের আগে আটটি উৎস ও নিবন্ধিত ডেটা পরীক্ষা করে। স্টোরেজের wm:v2: ও wm-catalog-v1 অপরিবর্তিত। ছবি অনলাইনে সত্যিই পাওয়া যায় কি না এই পরীক্ষা তা নির্ধারণ করে না।

### নোট

একই ব্রাউজার ও origin-এ IndexedDB transaction-এর মধ্যে সর্বশেষ তালিকা পড়ে সংশ্লিষ্ট নোটের আগের মান মেলানো হয়। অন্য ট্যাবের পরিবর্তন থাকলে খসড়া কপি করে নতুন সংস্করণ খুলতে হবে। অন্য নোট অক্ষত থাকে। আলাদা নোটের তালিকা দেখতে ডায়েরি আবার খোলো। News, Community, Library ও Courses-এর localStorage-এ লেখার আগে শেষ পড়া মান মিলিয়ে দেখা হয়। এটি IndexedDB-এর মতো একক transaction নয়। একাধিক ডিভাইসের সিঙ্কের জন্য পরবর্তী সার্ভার ধাপ প্রয়োজন।

### অফলাইন স্থানান্তরের মহড়া

এটি পর্যালোচিত স্থানীয় ফাইলের কপি নিয়ে কাজ করে। চলমান অ্যাপ থেকে স্বয়ংক্রিয়ভাবে তথ্য পড়ে না। বাস্তব পরিচয়পত্র, পাসওয়ার্ড, সেশন, অ্যাডমিন অধিকার ও অননুমোদিত ছবি ব্যবহার কোরো না। মালিকানা ও অনুমতি আলাদাভাবে যাচাই করো। ফাইলের consent বা owner নিজে থেকে পরিচয়ের প্রমাণ নয়। ব্যক্তিগত ফাইল রিপোজিটরি ও public ফোল্ডারের বাইরে রাখো।

পরীক্ষার জন্য আলাদা ফোল্ডারে input.json তৈরি করো। নিচের তথ্য কৃত্রিম।

```json
{
  "owner": "example",
  "consent": true,
  "approved": ["country", "district", "notes"],
  "local": {"wm.country": "BD"},
  "indexed": {"district:example": "dist-26", "notes:example": []},
  "target": {}
}
```

local-এ অনুমোদিত localStorage key ও মূল string এবং indexed-এ IndexedDB key ও আসল JSON মান দাও। target-এ একই মালিকের আগে থেকে থাকা গন্তব্যের কপি দাও। গন্তব্য সত্যিই খালি হলেই খালি object দাও। approved-এ প্রয়োজন অনুযায়ী notes, district, places, country, reading, courses, community, news রাখা যায়। পুরোনো চারটি shared key-এর ক্ষেত্রে সেই key-এর পূর্ণ নাম দিয়ে পৃথকভাবে সম্মতি দাও। নোটে স্থানীয় JPEG, PNG বা WebP যুক্ত করা যায়। বাহ্যিক ছবির লিংক থাকলে সেই আমদানি আটকে যাবে।

```sh
npm run transfer -- check ../input.json example
npm run transfer -- stage ../input.json example ../staged.json
npm run transfer -- undo ../staged.json example ../restored.json
```

check শুধু সংখ্যা দেখায়। stage নতুন ফাইলে snapshot এবং ফেরানোর receipt রাখে। আগে থেকে থাকা ফাইল প্রতিস্থাপন করে না। একই আইডিতে ভিন্ন লেখা, অজানা মালিক বা ভুল তথ্য পেলে পুরো কাজ থামে। পরিবর্তিত রেকর্ড জোর করে ফেরানো হয় না। undo আলাদা ফাইলে আগের কপি ফেরায়। রিপোর্টে নোট বা ছবি নেই, কিন্তু snapshot ও receipt-এ থাকতে পারে। এই ফাইলগুলোও গোপন রাখো। সার্ভার, ব্রাউজার বা বাস্তব অ্যাকাউন্টে সরাসরি আমদানি এই ধাপে বন্ধ।

কোড ফেরাতে develop-এ এই কমিট revert করে Preview যাচাই করো। আগের কোড 98c88d7। পুরোনো অ্যাপে নতুন JSON সরাসরি দিও না। পরবর্তী সম্পাদনা থাকলে সেটির ব্যাকআপ আগে রাখো।

## ২৮ ডিসেম্বর ২০২৬ · Batch 2

[Staging নির্দেশিকা](STAGING.md) অনুযায়ী develop Preview-তে পরিচয় ও ব্যক্তিগত টেক্সট নোট চালু করার ধাপ। ইমেইল পাঠানো, পুনরুদ্ধার ও দুই ডিভাইসের সরাসরি পরীক্ষা বাকি থাকলে বাস্তব ব্যবহারকারী যুক্ত করা যাবে না। অন্যান্য মডিউল, মিডিয়া ও ভূতথ্য স্থানান্তর পরের কাজ।
