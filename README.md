# WorldMirror · সদস্যদের তথ্য সংরক্ষণ

এই কপিতে Next.js App Router, React ও TypeScript strict দিয়ে অ্যাপ চালু হয়। Home, Atlas, এলাকার পেজ, World News, Community, Library, Courses, Quiz, Notebook, Account, My District, Search ও Admin React-এ চলে। পুরোনো ইঞ্জিন রাউটিং, ব্রাউজারের ইতিহাস, ডেমো সেশন ও ডেটা সংরক্ষণ চালায়। লোকাল কপি ডেমো। Production-এ শুধু আমন্ত্রিত Google অ্যাকাউন্ট লগইন করতে পারে।

## VS Code

এই ফোল্ডারটি খুলে টার্মিনালে চালাও। পরীক্ষিত পরিবেশ Node 24.24.0 এবং npm 11.21.3।

```sh
npm ci
npm run dev
```

ব্রাউজারে http://localhost:3000 খুলবে। Live Server দিয়ে এই সংস্করণ চলবে না। ওয়েবসাইটের ঠিকানা বা পোর্ট বদলালে আগের browser storage স্বয়ংক্রিয়ভাবে আসবে না। পুরোনো প্রোফাইল মুছবে না।

## যাচাই

```sh
npm run typecheck
npm run build
npm test
```

Windows-এ পরীক্ষাগুলো ডিফল্টভাবে Microsoft Edge ব্যবহার করে। অন্য অবস্থানের জন্য EDGE_PATH-এ Chromium বা Edge-এর executable path দাও। WM_MEDIA_DIR অনির্ধারিত থাকলে আসল Cloudinary URL ব্যবহার হয়। অফলাইনে পরীক্ষার জন্য ওই ভেরিয়েবলে URL-এর শেষ অংশ অনুযায়ী নাম দেওয়া স্থানীয় ছবির ফোল্ডার দেওয়া যায়।

## কাঠামো

- src/app পেজ, metadata, loading ও retry দেখায়। CSS Modules নতুন অংশের স্টাইল রাখে।
- src/components-এ React হেডার, মেনু, দেশ নির্বাচন, নিচের ট্যাব ও সাধারণ কন্ট্রোল আছে। core/tokens.css-এ ফন্ট, রং, মাপ ও অ্যানিমেশনের মান থাকে।
- src/bridge/bootstrap.ts ডেটা যাচাই করে। src/bridge/shell.ts-এর মাধ্যমে ইঞ্জিন ও React তথ্য আদানপ্রদান করে। ইঞ্জিন রুট বদলানোর আগে account.clear(), notebook.clear(), courses.clear(), library.clear(), community.clear(), news.clear(), pages.clear(), details.clear() ও explorer.clear() দিয়ে কার্ড ও পেজ আনমাউন্ট করে। একই DOM-এ দুবার render কোরো না।
- src/features/explorer/ পেজ, গ্লোবের নিয়ন্ত্রণ, কার্ড, দেশ পরিচিতি, গ্যালারি ও স্থানীয় যোগাযোগ দেখায়। core/explorer/globe.js ক্যানভাসে গ্লোব ও মানচিত্র আঁকে। core/engine.js স্থান বাছাই, সার্চ ও দেশের অতিরিক্ত তথ্য সরবরাহ করে।
- src/features/search/ বাংলা ও ইংরেজি স্থান খোঁজা, ইনলাইন সার্চ, সরাসরি #/search ও Back করলে ফলাফল পুনরুদ্ধার পরিচালনা করে।
- src/features/admin/ এলাকার তথ্য ও যোগাযোগের ফর্ম দেখায়। ডেমো অ্যাডমিন শুধু পরীক্ষার জন্য। প্রকৃত ডেটা দিও না।
- src/features/news/ খবরের ফিড, বিস্তারিত, ফিল্টার, Follow এবং Quick Updates দেখায়। data/news.json-এ মূল সংবাদ আছে। নমুনা দর, ব্রিফ ও টপিকের সূচি catalog.ts-এ আছে। অ্যাকাউন্ট বদলালে news.reset() সঠিক ব্যবহারকারীর পছন্দ চালু করে।
- src/features/community/ ফিড, প্রোফাইল, পোস্ট, নিবন্ধ, কমেন্ট, Follow ও Saved পরিচালনা করে। data/community.json নমুনা লেখা দেয়। Production-এ অতিথিরা প্রকাশ্য পোস্ট ও মন্তব্য পড়তে পারেন। লিখতে, লাইক দিতে বা সেভ করতে Google লগইন লাগে। আগের ব্যক্তিগত তথ্য ও সদস্যদের জন্য লেখা পোস্ট সুরক্ষিত থাকে। প্রোফাইল ও কভার ছবি এই ব্রাউজারেই থাকে। শেয়ার বাটন লেখাটি কপি করে।
- src/features/library/ ই-বুক ও ম্যাগাজিনের তালিকা, ফিল্টার, কভার এবং রিডার দেখায়। data/library.json-এ নমুনা সংস্করণ থাকে। বই শেষ করলে Continue Reading থেকে অগ্রগতি সরে যায়। সেভ করা বইটি My Library-তে থাকে।
- src/features/courses/ কোর্স খোঁজা, লেসন, কুইজ ও অগ্রগতি পরিচালনা করে। Library ও Courses একই src/components/CatalogSearch.tsx ব্যবহার করে। সদস্যের লেসনের অগ্রগতি, সেরা স্কোর ও প্রতি কোর্সের সর্বশেষ ২৫টি কুইজ প্রচেষ্টা Supabase-এ থাকে।
- src/features/notebook/ ব্যক্তিগত নোটের তালিকা, সম্পাদনা, ছবি ছোট করা ও মুছে ফেলার কাজ করে। #/book ও #/write লিংক আগের মতোই চলে। ডেমোতে নোট ও ছবি বর্তমান ব্রাউজারে থাকে।
- src/features/account/ সাইন ইন, নিবন্ধন, প্রোফাইল, সাইন আউট ও জেলা নির্বাচন দেখায়। ডেমো অ্যাকাউন্ট এই ব্রাউজার ও সাইটের ঠিকানায় সীমিত। পরীক্ষার জন্য আলাদা পাসওয়ার্ড ব্যবহার করো।
- [প্রকল্পের কাঠামো](docs/PROJECT_ARCHITECTURE.md) ও [মাইগ্রেশন পরিকল্পনা](docs/MIGRATION_PLAN.md) দেখো।
- core/base.css, fonts, registry এবং data ফাইলগুলোর উৎস আগের পথেই আছে। public/core এবং public/data build-এর সময় কপি হয়। সেখানে সরাসরি সম্পাদনা কোরো না।
- Next.js সার্ভার API ও ইমেইল callback চালায়। out/ শুধু স্থানীয় পরীক্ষার জন্য। এটি প্রকাশ কোরো না।
- develop Preview-তে তিনটি নির্ধারিত ভেরিয়েবল থাকলে Supabase পরিচয় ও ব্যক্তিগত টেক্সট নোট চালু হয়। লগইন করলে Community, Library ও Courses-ও Supabase থেকে চলে। অন্যথায় স্থানীয় ডেমো। [সেটআপ, পরীক্ষা ও পুনরুদ্ধার](docs/STAGING.md) দেখো।
- Production-এ আলাদা Supabase প্রকল্প আবশ্যক। [সীমিত প্রকাশ ও পুনরুদ্ধার](docs/PRODUCTION.md) দেখো।

## পুরোনো লিংক

মূল / থেকে #/ খোলে। #/world-news, #/community, #/library, #/study এবং #/quiz আগের numeric ও স্থায়ী পরিচয় ব্যবহার করে। #/atlas, #/region, #/west, #/district, #/account, #/book, #/write, #/search ও #/admin পুরোনো router-এ থাকে। #/book ব্যক্তিগত Notebook।

## ফিরে যাওয়া

legacy/vanilla ব্রাঞ্চের fccbe31 একটি পৃথক ফোল্ডারে চালাও। পুরোনো ফোল্ডারের ওপর এই কপি মিশিয়ে দিও না। GitHub-এ main প্রকাশের আগে অনুমোদন প্রয়োজন।

## ডেটা সম্পাদনা ও স্থানান্তর

কনটেন্ট বদলানোর সময় সারির স্থায়ী ID রেখে দাও। npm run build ডেটা যাচাই করে। npm test একই নোট একাধিক ট্যাবে সম্পাদনা ও স্থানান্তরের পরীক্ষাও চালায়। [স্থানান্তরের নির্দেশনা](docs/MIGRATION_PLAN.md) অনুসারে শুধুমাত্র পর্যালোচিত কপিতে npm run transfer চালাও।
