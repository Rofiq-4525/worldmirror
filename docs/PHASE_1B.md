# WorldMirror | Phase 1B — ২৭ ডিসেম্বর ২০২৬

## উৎস

গৃহীত স্থানীয় Phase 1A-এর ৩১টি ফাইল %LOCALAPPDATA%\WorldMirror-Backups\Phase1A-Source-20261227-070537\source-এ কপি করা হয়েছে। পাশাপাশি files.sha256-তে প্রতিটি ফাইলের SHA-256 আছে। মূল ও কপি মিলিয়ে তারপর অপরিবর্তিত tests/phase1a.cjs চালিয়ে PASS পাওয়া গেছে।

Manifest SHA-256
```
AA673948E756464EB65340F85242B76CC1F197B2B9172F16A8EEF4932E4B5A9A
```

এই কপি সোর্সের জন্য। এতে ব্রাউজারের IndexedDB, ব্যবহারকারীর তথ্য, Cloudinary-এর আসল ছবি বা production history নেই। এই ফোল্ডারে .git নেই। কোনো Git বা cloud পরিবর্তন হয়নি।

## BUG-04 · স্টোরেজ নকশা

core/storage.js সক্রিয় scope তৈরি করে। localStorage-এর প্রতিটি feature record-এ revision এবং value থাকে। IndexedDB-এর পুরোনো jomindarBook/data store-এ আলাদা prefixed key ব্যবহৃত হয়। schema upgrade বা পুরোনো record অপসারণ নেই।

| Scope | কাজ |
| --- | --- |
| wm:v2:device: | session-এর uid ও generation, device default, IndexedDB-তে demo account lookup এবং প্রকাশ্য admin edits |
| wm:v2:guest: | সাইন ইন না করা অবস্থার নিজস্ব feature state |
| wm:v2:demo:<uid>: | স্থানীয় ডেমো পরিচয়, নিজস্ব পছন্দ, ফিচার ডেটা, নোট ও অঞ্চল |
| wm:v2:auth:<uid>: | ভবিষ্যৎ প্রমাণিত পরিচয়ের জন্য সংরক্ষিত namespace। কোনো auth provider চালু হয়নি |

- news-এ দেশ ও বিষয় follow, community-তে profile, নিজস্ব preview, saved, like, follow, comments ও interests আলাদা। প্রকাশ্য seed ও লেখকের catalog সবার জন্য একই। স্থানীয় preview অন্য ব্যবহারকারীর feed-এ পাঠানো হয় না।
- reading-এ বইয়ের ID দিয়ে saved এবং edition ID দিয়ে pages ও last। courses-এ course ID দিয়ে অগ্রগতি, lesson ID দিয়ে page ও done। প্রতিটি সম্পন্ন quiz attempt-এর নিজস্ব UUID, quiz ID, সময়, score ও lesson ID অনুযায়ী উত্তর থাকে। চলতি অসম্পূর্ণ quiz স্মৃতিতে থাকে।
- দেশ পরিবর্তন সক্রিয় scope-এ সেভ হয়। ডিভাইসের পুরোনো wm.country কেবল default হিসেবে পড়া হয়। জেলা বা ব্যক্তিগত স্থানের ক্ষেত্রে অন্য account-এর guest preference নেওয়া হয় না।
- স্থানীয় নিবন্ধনের তথ্য IndexedDB-তে থাকে। আগের user lookup দিয়ে পুরোনো demo login করা যায়। uid মেলা পুরোনো notes, places ও district নতুন রেকর্ড না থাকলে পড়া হয়। নতুন Save আলাদা v2 key ব্যবহার করে। পুরোনো session নতুন পরিচয়ের প্রমাণ হিসেবে নেওয়া হয় না। আপডেটের পরে আবার login লাগতে পারে।
- scope বদলালে নতুন generation প্রকাশ হয়। আগের পেজ আড়াল করে নতুন পরিচয়ে reload হয়। অন্য tab storage event, focus, visibility ও pageshow-এ generation পরীক্ষা করে Home-এ ফেরে। পুরোনো generation থেকে নতুন scope-এ write বন্ধ। একই পরিচয়ের একাধিক tab-এর একসঙ্গে পরিবর্তনে পূর্ণ conflict merge এখনো নেই। সুইচ করার আগে অসম্পূর্ণ খসড়া সংরক্ষণ করুন।
- স্থানীয় প্রিভিউতে origin-এর storage ব্যবহারকারী নিজে দেখতে বা বদলাতে পারেন। এটি server authorization বা RLS নয়। storage নিষ্ক্রিয় থাকলে session-only ব্যবহারে persistence ও cross-tab নিশ্চয়তা প্রযোজ্য নয়।

## BUG-05 · স্থায়ী পরিচয়

core/registry.js-এর wm-catalog-v1 mapping একবার তৈরি করে রাখা হয়েছে। UUID পুনরায় তৈরি করবেন না। ৯টি বই ও ৯টি সংস্করণ, ৪টি লেখক/profile slot, ৬টি Community topic, ১২টি প্রকাশ্য seed entry, ৯টি সংবাদ, ৫টি কোর্স, ১০টি lesson ও ৫টি quiz রয়েছে। নিজস্ব preview পোস্টের UUID এবং অঞ্চল, দেশ ও @media: key অপরিবর্তিত।

core/identity.js-এ SHA-256 শুধু নিবন্ধিত source row শনাক্ত করে। স্থায়ী পরিচয় আলাদা UUID। লোড ও Retry-তে পরিচিত row তার স্থায়ী legacy slot-এ বসে। duplicate শনাক্ত হলে অস্পষ্ট binding বন্ধ হয়। অচেনা insertion, সম্পাদিত row বা অনুপস্থিত record অন্য slot নেয় না। নতুন কনটেন্ট প্রকাশের আগে mapping পর্যালোচনা আবশ্যক। Web Crypto-এর জন্য HTTPS বা localhost ব্যবহার করুন।

- #/library/0, #/study/0, #/quiz/0, #/world-news/0, #/community/s0 ও profile-0-এর মতো alias কাজ করে। নতুন অভ্যন্তরীণ navigation স্থায়ী ID ব্যবহার করে। বইয়ের edition ID-ও resolve হয়। উপলব্ধ নয় এমন রেকর্ডে Content unavailable থেকে তালিকায় ফেরা যায়। অসম্পূর্ণ মূল author বা topic catalog-এ সংশ্লিষ্ট feature নিরাপদে Retry দেখায়।
- UI-তে পুরোনো rendering slot বজায় থাকায় ছবি, খবরের category ও quiz-এর ক্রম আগের মতো থাকে। persisted state-এর সীমায় ID রূপান্তর হয়। সম্পাদনায় একই পরিচয় নিশ্চিত হলে যাচাই করে নতুন fingerprint বরাদ্দ করুন। edition, lesson বা quiz-এর অর্থ বদলালে নতুন ID ও যথাযথ পুরোনো mapping রাখুন। retired alias অন্য রেকর্ডকে দেবেন না। বর্তমান স্থির সংখ্যার view বাড়ানোর আগে তার range ও artwork পর্যালোচনা করতে হবে।

## পুরোনো progress ও স্থানান্তর

core/migration.js অ্যাপ startup-এ চলে না। পর্যালোচিত export-এর কপি নিয়ে কাজ করে। বর্তমান session দেখে owner অনুমান করে না। password, session, প্রকৃত নোট বা admin অধিকার আমদানির আওতায় নেই।

1. reviewLegacy(exported, ownership, sourceRevision) চারটি পুরোনো key পড়ে। wm.news.follow, wm.community.v1, wm.read.v1 এবং wm.courses.v1-এর জন্য পৃথক মালিকানা নিশ্চিত করতে হবে। মালিকানার প্রমাণ ও সম্মতি এই utility-র বাইরে যাচাই করতে হবে।
2. planImport(records, {owner, catalog, target}) ডিফল্টে dry run। catalog-এ bindCatalog দিয়ে সাজানো library, courses, community ও অনুমোদিত newsFollows Set দিন। target হলো বিদ্যমান staging key ও serialized value-এর কপি। ready-তে আমদানিযোগ্য feature record-এর সংখ্যা থাকে। imported তার মধ্যে বাস্তবে staging কপিতে যুক্ত হওয়ার সংখ্যা। রিপোর্টে ব্যক্তিগত লেখা নেই।
3. unknownOwner, missing, invalid, conflict, duplicate এবং interrupted আলাদা থাকে। একটি feature record-এ ভাঙা reference থাকলে সেই record স্থগিত থাকে। অপরিচিত revision, যাচাইবিহীন attempt এবং অনুপস্থিত edition অনুমান করে পূরণ হয় না।
4. শুধু বিচ্ছিন্ন পরীক্ষায় dryRun false দিয়ে নতুন snapshot ও rollback receipt নিন। limit দিয়ে আংশিক চালানো যায়। পরের run-এ সর্বশেষ snapshot target হিসেবে দিলে পুনরাবৃত্তি বাদ যায়। snapshot ও receipt একসঙ্গে নিরাপদে রাখতে হবে। এগুলোতে ব্যক্তিগত মান থাকতে পারে। repository বা log-এ দেবেন না।
5. rollbackImport(snapshot, receipts) মেলা staging record বাদ দিয়ে আলাদা কপি ফেরায়। পরবর্তী সম্পাদনা থাকলে conflict দেখায়। utility live browser storage-এ কিছু লেখে না। বাস্তব import-এর জন্য ভবিষ্যতে সম্মতি, যাচাইকৃত account ও transactional publish প্রয়োজন।

## পরীক্ষা

প্রজেক্টের root থেকে Node 24 ও Edge দিয়ে স্যুট দুটি আলাদাভাবে চালান। প্রয়োজন হলে EDGE_PATH দিন।

```powershell
node tests/phase1a.cjs
node tests/phase1b.cjs
```

tests/browser.cjs অস্থায়ী profile ও localhost server চালায়। CSS background, দৃশ্যমান img এবং document.fonts.ready-এর জন্য অপেক্ষা করে screenshot নেয়। tests/phase1b.cjs-এর fixture বদল কেবল HTTP response ও memory-তে সীমাবদ্ধ।

## ফেরার পথ

মূল snapshot-এর manifest ও ফাইলের hash মিলিয়ে নতুন খালি ফোল্ডারে কপি করে আলাদা localhost port ও নতুন profile-এ আগের suite চালান। বর্তমান কাজ ও v2 storage সংরক্ষণ করুন। পুরোনো অ্যাপ v2 progress পড়ে না এবং আগের shared key বা session আবার পড়তে পারে। বাস্তব origin-এ ফেরানোর আগে পৃথকভাবে মালিকানা ও নতুন লেখার পার্থক্য যাচাই করুন। পুরোনো data দিয়ে বর্তমান storage প্রতিস্থাপন করবেন না।

### যাচাইকৃত ফল

- Phase 1A আগে ও পরে PASS। চূড়ান্ত 1A-তে দুই মাপে পাঁচ ট্যাব, Back, Reload, পশ্চিমবঙ্গ, malformed URL, দুই account, নোট ও ছবি, Retry, News এবং Map পরীক্ষা হয়েছে।
- Phase 1B PASS। Guest → A → Logout → B → Logout → A, অন্য tab-এ একই সেশন পরিবর্তন, দেশ ও জেলা, saved post, News follow, বইয়ের পৃষ্ঠা, কোর্স progress ও quiz attempt পরীক্ষা হয়েছে। পুরোনো চারটি synthetic key অপরিবর্তিত।
- চারটি catalog উল্টে প্রথম পরিচয় বজায় রাখা, নতুন বই ঢোকানো, মুছে যাওয়া বইয়ের পুরোনো ও নতুন লিংকের fallback, পুরোনো reading ও course progress রূপান্তর পরীক্ষা হয়েছে। ৯টি synthetic input-এ ready ৪, duplicate ১, unknownOwner ২, missing ১, invalid ১, imported ০। staging-এ বিরতি দিয়ে পুনরায় চালানো, পুনরাবৃত্তি, conflict ও rollback সফল।
- দুই suite একসঙ্গে চালানোর এক প্রচেষ্টায় Logout-এর পর Home timeout ও ৫টি console error হয়েছিল। সুনির্দিষ্ট কারণ অজানা। স্থানীয় test server-এ প্রতি run-এ static asset reuse করা হয়েছে। এরপর আলাদা চূড়ান্ত run-এ অপ্রত্যাশিত console বা network error নেই। উভয় suite-তে favicon 404 আছে। Phase 1A-তে ৭টি 503 ইচ্ছাকৃত। কোনো write request দেখা যায়নি।
- প্রমাণ %LOCALAPPDATA%/WorldMirror-Backups/Phase1B-Evidence-20261227-uIbKrX। ৩৯০ ও ১৩৬৬ পিক্সেলে উচ্চতা ৮৫০। একই পরীক্ষার helper দিয়ে 1A snapshot ও বর্তমান কপি চালানো হয়েছে। ১০টির মধ্যে ৮টি pixel-identical। মোবাইল Home-এর ঘূর্ণমান globe এলাকায় ২৮,২১৩ pixel এবং desktop Community-তে ২ pixel আলাদা। পূর্ণ visual approval নয়।
- মূল আটটি JSON, CSS, HTML, font ও license-এর SHA-256 অপরিবর্তিত। বাস্তব user migration, সরাসরি API/RLS, বাস্তব ফোন, অন্যান্য browser, একই scope-এ একসঙ্গে লেখার conflict ও live production যাচাই করা হয়নি।
