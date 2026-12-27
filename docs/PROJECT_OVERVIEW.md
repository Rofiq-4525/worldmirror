# WorldMirror | Softorik

Production-oriented MVP-এর লক্ষ্য বাস্তব ব্যবহারকারীর মতামত নিয়ে কার্যকর পণ্য ও প্রয়োজনীয় নথি ডেভেলপার টিমকে দেওয়া। বর্তমান সংস্করণ স্থানীয় ডেমো।

## স্থানীয়ভাবে চালানো

মূল ফোল্ডারে Live Server চালিয়ে localhost-এ index.html খুলুন। আলাদা build বা package install লাগে না। Cloudinary ছবির জন্য ইন্টারনেট লাগে। পরীক্ষায় আলাদা ব্রাউজার প্রোফাইল ও কাল্পনিক তথ্য ব্যবহার করুন।

| রুট | কাজ | উৎস |
| --- | --- | --- |
| #/ ও #/atlas/BD | গ্লোব, দেশ ও অঞ্চল | countries, regions, media ও প্রয়োজনে maps |
| #/world-news | ফিড, ফিল্টার ও Quick Updates | news |
| #/community | পোস্ট ও প্রোফাইল | community |
| #/library | বই ও ম্যাগাজিন | library ও community-এর লেখক |
| #/study ও #/quiz | পাঠ ও কুইজ | courses, বইয়ের লিংকে library |
| #/account, #/district, #/book, #/write | অ্যাকাউন্ট, জেলা ও নোট | IndexedDB |
| #/admin | স্থানীয় সম্পাদনার ডেমো | engine.js |

ডিফল্ট দেশ BD। নির্বাচিত দেশ, ফলো, কমিউনিটি, পড়ার ও কোর্সের অগ্রগতি localStorage-এ থাকে। অ্যাকাউন্ট, সেশন, নোট ও সম্পাদনা IndexedDB-এর jomindarBook-এ থাকে। ব্রাউজার বা origin বদলালে একই ডেটা পাওয়া যাবে না।

পরিবর্তনের আগে AGENTS.md পড়ুন। ARCHITECTURE.md বর্তমান প্রবাহ ও প্রস্তাব দেখায়। ROADMAP.md অনুমোদনের ধাপ জানায়। KNOWN_ISSUES.md ও CHANGELOG.md দেখে পরীক্ষা পুনরাবৃত্তি করুন।
