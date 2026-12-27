# WorldMirror | Phase 1A · ২৭ ডিসেম্বর ২০২৬

## উৎস ও সীমা

অস্থায়ী রেফারেন্স বর্তমান স্থানীয় Workspace। %LOCALAPPDATA%\WorldMirror-Backups\Assessment0-20261227-050139 ফোল্ডারের comparison.txt অনুসারে source ও কাজ শুরুর সময়কার ২৯টি ফাইলের SHA-256 মিলেছে। Phase 0-তে যাচাই করা ZIP-এর ১৯টির মধ্যে ১৭টি অভিন্ন, app.js ও core/engine.js আলাদা, স্থানীয় অতিরিক্ত ১০টি ফাইল। পুরোনো ZIP দিয়ে এই কপি প্রতিস্থাপন করা যাবে না।

GitHub Desktop-এর Git বর্তমান ফোল্ডারকে repository হিসেবে শনাক্ত করেনি। কোনো নির্দিষ্ট origin, GitHub URL, Vercel project link বা live SHA পাওয়া যায়নি। সংযুক্ত GitHub/Vercel পাঠের সুবিধাও নেই। তাই remote তুলনা অনিষ্পন্ন। সঠিক repository ও Vercel project পেলে production deployment-এর SHA, branch ও root directory নিয়ে ঐ SHA-এর tree-এর সঙ্গে snapshot এবং বর্তমান পরিবর্তন আলাদাভাবে তুলনা করতে হবে। কোনো public নামের মিলকে মালিকানার প্রমাণ ধরা হয়নি।

## BUG-04 · ব্যবহারকারীভিত্তিক স্টোরেজের পরিকল্পনা

এটি ভবিষ্যৎ বাস্তবায়নের নকশা। কোনো তথ্য স্থানান্তর করা হয়নি।

| বর্তমান উৎস | কী আছে | ভবিষ্যৎ সীমানা |
| --- | --- | --- |
| wm.country | স্থানের ভাষা ও দেশ | ডিভাইসের ডিফল্ট। অ্যাকাউন্টের পছন্দ আলাদাভাবে সংরক্ষণ |
| wm.news.follow | দেশ ও বিষয় | ব্যবহারকারীর follow set, দেশ ও বিষয়ের আলাদা ID |
| wm.community.v1 | profile, authors, topics, likes, saved, comments, own | ব্যক্তিগত খসড়া ও saved পৃথক। পুরোনো পোস্টের লেখক যাচাই ছাড়া প্রকাশ নয় |
| wm.read.v1 | saved, pages, last | user + book + edition + reading position |
| wm.courses.v1 | started, done, page, score, time | user + course + version। আগের score কে verified attempt ধরা যাবে না |
| jomindarBook / notes, places, district | স্থানীয় uid-ভিত্তিক তথ্য, guest fallback | মালিক যাচাই, guest-এর পছন্দ গ্রহণে সম্মতি, ব্যক্তিগত নোট UI ও সরাসরি ID উভয় পথে সুরক্ষিত |
| jomindarBook / session, user, edits | demo পরিচয় ও স্থানীয় সম্পাদনা | credential, session ও admin অধিকার কখনো import নয়। edits আলাদা মানবীয় review |

### বাস্তবায়নক্রম

1. প্রতিটি উৎসের version, schema, origin, রেকর্ড সংখ্যা ও মালিকানার অবস্থা দেখাতে read-only inventory বানাতে হবে। মান, email, note বা token লগ নয়। shared legacy key-এর মালিক অজানা। সর্বশেষ login দিয়ে মালিক নির্ধারণ নিষিদ্ধ।
2. কেন্দ্রীয় storage adapter-এ environment, পরিচয়ের ধরন, নিজস্ব স্থায়ী user ID, feature ও schema version আলাদা রাখুন। যেমন wm:v2:demo:user:<id>:reading। guest, demo, staging ও production আলাদা। Session যাচাইয়ের আগে ব্যক্তিগত state দেখানো যাবে না। Browser key কোনো access control নয়।
3. Login, logout, tab change ও Back-এ session পুনরায় মিলিয়ে চলমান write ও fetch-এর owner/epoch যাচাই করুন। পুরোনো UI state, caches ও subscription বিচ্ছিন্ন করে নতুন user-এর state পড়ুন। অন্য tab-এ session পরিবর্তন জানাতে BroadcastChannel বা storage event রাখুন। পুরোনো tab থেকে write প্রত্যাখ্যান করুন। স্থায়ী legacy রেকর্ড অক্ষুণ্ণ রাখুন।
4. ভবিষ্যৎ import-এ পরিচয় ও সম্মতি যাচাইয়ের পর সংশ্লিষ্ট রেকর্ডের preview দেখান। মালিকানা অনিশ্চিত থাকলে স্বয়ংক্রিয় import নয়। origin ভিন্ন হলে পুরোনো origin থেকে অনুমোদিত export ও যাচাইকৃত import। নোটের ছবি ও মাপ যাচাই করুন। অমিলে উভয় সংস্করণ রেখে ব্যবহারকারীর সিদ্ধান্ত নিন।
5. পুরোনো key অপরিবর্তিত রেখে আলাদা IndexedDB transaction-এ নতুন record ও import ledger লিখুন। উৎস, schema version, পুরোনো ID, লক্ষ্য user ও migration version দিয়ে পুনরাবৃত্তি ঠেকান। পুরোনো ও নতুন লেখার একটিই সক্রিয় উৎস রাখুন। quota বা transaction ব্যর্থ হলে সফল বার্তা নয়। rollback-এ নতুন লেখা আলাদা সংরক্ষণ করে একটি সামঞ্জস্যপূর্ণ reader-এ ফিরুন।
6. Supabase পর্যায়ে session থেকে server user ID নির্ধারণ করবে। service ownership ও সীমিত transaction role-এ RLS উভয়ই লাগবে। Guest, A, B, Moderator, Admin, pooled connection ও সরাসরি API দিয়ে নিষিদ্ধ read/write পরীক্ষা করুন। ব্যক্তিগত ডেটা shared cache-এ নয়।

### গ্রহণযোগ্যতা

A-এর follow, saved, profile, progress ও note B বা guest দেখতে বা বদলাতে পারবে না। Reload, Back, দুই tab, offline, মাঝপথে logout, একই import দুবার, storage quota, ভুল schema ও নেটওয়ার্ক বিচ্ছিন্নতায় পরীক্ষা করতে হবে। অমিলের ক্ষেত্রে পুরোনো তথ্য পুনরুদ্ধারযোগ্য থাকতে হবে।

## BUG-05 · স্থায়ী ID ও পুরোনো লিংক

1. যাচাইকৃত JSON hash-কে catalog revision ধরে আলাদা versioned mapping তৈরি করুন। বর্তমান ৯টি সংবাদ, ৪টি profile, ১২টি seed post, ৯টি বই ও ৫টি course গণনা করুন। বর্তমান বইয়ের সঙ্গে কোর্সের ৫টি সংযোগ মিলেছে। JSON-এর ক্রম বদলানোর আগেই mapping freeze করতে হবে।
2. স্থায়ী পরিচয়ের জন্য অপরিবর্তনীয় ID একবার বরাদ্দ করুন। সংরক্ষিত mapping-এ dataset, entity type, source revision, legacy index/key, stable ID এবং অবস্থা রাখুন। একই revision-এ একই legacy key একবারই থাকবে। পুনঃআমদানিতে আগের ID পুনর্ব্যবহার করুন। শিরোনাম, অনুবাদ বা নতুন array position থেকে ID বানাবেন না।
3. দেশ, বিদ্যমান region ID, পোস্ট ID, নোট UUID এবং @media: key-এর পরিচয় অক্ষুণ্ণ রাখুন। author, topic, book, edition, course, lesson, quiz, question ও attempt-এর আলাদা ID দিন। Library লেখককে স্থায়ী profile ID-তে এবং Courses বইকে Library service-এর মাধ্যমে উল্লেখ করবে। News-এর সূচকভিত্তিক category, brief, image ও দেশ সম্পর্কও map করুন।
4. পুরোনো #/library/0, #/study/0, #/quiz/0, #/world-news/0 এবং Community link resolver-এ প্রথমে original legacy map দিয়ে ব্যাখ্যা করুন। নতুন ID-তে স্পষ্ট prefix বা আলাদা route রাখুন। সংখ্যার নতুন ক্রমে fallback নয়। হারানো রেকর্ডে unavailable ও Home ফেরার পথ দিন। পুরোনো index পুনর্বণ্টন নয়। Back, Reload, deep link ও restored history পরীক্ষা করুন।
5. saved, last, pages, reaction, author, lesson, score ও progress-এর reference একই map দিয়ে বদলান। অজানা catalog revision বা অমিল edition-এ অনুমান করে page/progress পুনঃস্থাপন নয়। প্রত্যাখ্যাত সম্পর্ক আলাদা রেখে কারণ গণনা করুন। একই enrollment দুবার হওয়া আটকাতে user ও course-এ unique constraint দিন।
6. কৃত্রিম ডেটায় reorder, insert, rename, removal, একই import দুবার ও আংশিক ব্যর্থতা পরীক্ষা করুন। প্রতিটি উৎসে মোট = imported + skipped + rejected যাচাই করুন। অজানা সম্পর্ক থাকলে সেই অংশ প্রকাশ বন্ধ রাখুন। পুরোনো reader ও map রেখে feature flag দিয়ে আগে পাঠ পরীক্ষা করুন। নতুন লেখা থাকলে rollback-এর আগে পার্থক্য মিলিয়ে নিন।

## ঐতিহাসিক নথির অসংগতি

- docs/ARCHITECTURE.md ২৮ ও ৩৪–৩৮ লাইনে Firebase adapter, Auth, Firestore, Rules ও media metadata পরিকল্পনা পুরোনো।
- docs/ROADMAP.md ১৫ লাইনের Firestore পরিকল্পনা এবং আগের Phase নম্বর বর্তমান migration-এর অগ্রগতি নয়।
- docs/KNOWN_ISSUES.md ৫–৬ লাইনে Firebase placeholder ঐতিহাসিক তথ্য। অনুপস্থিত uploadPhoto কল 1A-তে সরানো হয়েছে। live upload এখনো বন্ধ।
- docs/VERSION_CONTROL.md ৬১ লাইনের Firestore rollback উদাহরণ ঐতিহাসিক। নতুন পরিকল্পনায় PostgreSQL, PostGIS, Supabase Auth, Drizzle ও RLS প্রযোজ্য।
- docs/PROJECT_OVERVIEW.md-এ Firebase-এর সরাসরি উল্লেখ পাওয়া যায়নি। এটি স্থানীয় ডেমোর বিবরণ। আগের সব নথি ও changelog-এর এন্ট্রি সংরক্ষিত। নির্দেশনার উৎস root-এর AGENTS.md, PROJECT_ARCHITECTURE.md ও MIGRATION_PLAN.md।

## পরীক্ষা ও সীমা

মূল ফোল্ডার থেকে Node 24 ও Edge দিয়ে node tests/phase1a.cjs চালানো হয়েছে। প্রয়োজনে EDGE_PATH দিন। প্রতিবার পৃথক অস্থায়ী profile, localhost origin ও কৃত্রিম তথ্য ব্যবহার করে। ছবি পেতে ইন্টারনেট লাগে। প্রজেক্টে কোনো package install প্রয়োজন নেই। প্রোফাইল শেয়ার করবেন না।

সফল রান %TEMP%\WorldMirror-1A-4yludn। ৩৯০×৮৫০ ও ১৩৬৬×৮৫০-তে পাঁচ ট্যাব, Back, Reload ও DOM। malformed region, encoded ID, পুরোনো west, পশ্চিমবঙ্গ ও বাংলাদেশ district submit, registration, login, logout, local photo note, edit, reload, দ্বিতীয় account-এর তালিকা, News filter, Quick Updates ও Asia → Bangladesh map পরীক্ষা হয়েছে। ছবি আপলোড বন্ধের branch কৃত্রিমভাবে চালানো হয়েছে। বাস্তব cloud বা API পরীক্ষা হয়নি। প্রথম পরীক্ষার selector-এ পুরোনো তালিকা প্রত্যাশা করা হয়েছিল। বাস্তব Explorer-এর inwb লিংক ও placeGrid দুটিই এখন পরীক্ষা করা হয়।

স্থানীয় ২৪৫টি 200, পরিচিত favicon-এর একটি 404, ইচ্ছাকৃত সাতটি 503 ও Cloudinary-র ১০০টি 200 response। অপ্রত্যাশিত exception বা console error নেই। GET/HEAD ছাড়া অ্যাপের request নেই। Retry পুনরায় ব্যর্থ হলে আবার চেষ্টা করা গেছে এবং দেরিতে আসা response অন্য route বদলায়নি।

Phase 0 PNG-এর সঙ্গে decoded pixel তুলনায় দুই মাপের পাঁচ ট্যাবের মধ্যে পাঁচটি এবং বাংলাদেশের মানচিত্র অভিন্ন। দুই Home-এর তফাত ঘূর্ণমান গ্লোবের এলাকায়। মোবাইল News, Community ও Library-তে আগের placeholder-এর জায়গায় ছবি এসেছে। baseline বদলানো হয়নি। এটি পূর্ণ visual approval নয়। প্রকৃত ফোন, অন্যান্য browser, সব asset, সম্পূর্ণ quiz, production এবং API ownership পরীক্ষা বাকি।

## পুনরুদ্ধার

source-এর প্রতিটি SHA-256 comparison.txt দিয়ে যাচাই করে নতুন খালি ফোল্ডারে ওই কপি নিন। বর্তমান ফাইল ও পরবর্তী কাজ আলাদা রেখে app.js এবং core/engine.js-এর diff পর্যালোচনা করুন। একই origin ব্যবহার করলে বর্তমান ব্রাউজার storage প্রযোজ্য হতে পারে। তাই খালি profile ও আলাদা localhost port দিয়ে আগে যাচাই করুন। প্রয়োজন হলে কেবল অনুমোদিত পরিবর্তন আলাদাভাবে ফিরিয়ে নিন। কোনো JSON, browser storage, cloud বা Git history পরিবর্তনের প্রয়োজন নেই।

স্ক্রিনশট ও network.json-এর সংরক্ষিত কপি %LOCALAPPDATA%/WorldMirror-Backups/Phase1A-20261227-4yludn। এতে browser profile নেই।
