# আর্কিটেকচার

## বর্তমান প্রবাহ

index.html থেকে style.css → core/base.css এবং app.js লোড হয়। app.js ইঞ্জিন ও সাতটি JSON সমান্তরালে পড়ে। media, countries ও regions আবশ্যিক। অন্য উৎস নষ্ট হলে সংশ্লিষ্ট রুট বার্তা দেখায়। প্রতিটি অনুরোধের সময়সীমা ২০ সেকেন্ড।

app.js দেশের @media: কী সমাধান করে, CSS-এর ছবির ভেরিয়েবল ও লোগো বসায়। সক্রিয় shell app.js-এ। jlUp, app, bottomTabbar, modalRoot ও countryPicker পরীক্ষা করে start(data, readData) ডাকে। boot() স্টোরেজ ও সেশন পড়ে renderRoute() → drawRoute() চালায়। navigate(), popstate ও rememberMap() ইতিহাস ও ভিউ ধরে রাখে। boundaries() প্রয়োজনে maps.json-এর gzip খোলে।

## প্রস্তাবিত মডিউল

নিচের পথগুলো অনুমোদনসাপেক্ষ। এখনো কোড সরানো হয়নি। বিদ্যমান ES modules যথেষ্ট।

| ভবিষ্যৎ অংশ | বর্তমান দায়িত্ব ও ফাংশন | সীমা |
| --- | --- | --- |
| index.html | app.js-এর স্থায়ী shell | একটিমাত্র HTML উৎস, একই DOM ID ও ক্রম |
| style.css ও core/styles/ | base.css, fonts, ফিচারের CSS | একই নির্বাচনক্রম, রং ও breakpoint |
| app.js ও core/router.js | start, boot, parseHash, navigate, renderRoute, layer | ইতিহাস ও রুটের জীবনচক্র |
| features/atlas/ | globe, texture, openMap, boundaries, showAtlas, showCountryProfile | ক্যানভাস, ভূগোল ও দেশ নির্বাচন |
| features/search/ | worldSearch, finder, renderSearchPage | atlas-এর অনুসন্ধান ইন্টারফেস |
| features/news/ | worldNews, brief, feed | ফিল্টার, ফলো ও Quick Updates |
| features/community/ | community, profilePage, comments | পোস্ট ও প্রোফাইল |
| features/library/ | wmLibrary, read | বই, লেখক ও পৃষ্ঠা |
| features/courses/ | showCourses, track | লেসন, কুইজ ও অগ্রগতি |
| features/account/ ও features/notebook/ | account, district, loadUser, book, write, saveNote | সেশন ও ব্যক্তিগত তথ্য |
| features/admin/ | renderAdmin, loadEditPanel | অনুমোদিত সম্পাদনার UI |
| data/ ও services/catalog.js | readData ও যাচাই | স্থির JSON, স্কিমা ও স্থায়ী ID |
| services/media.js | media.json, @media: ও upload | URL সমাধান এবং অনুমোদিত upload |
| services/backend/ | initBackend, local, change | ডেমো ও Firebase-এর আলাদা বাস্তবায়ন |

ফিচারকে route, services ও DOM root দিন। বের হওয়ার সময় listener, animation ও চলমান request বন্ধ করুন। ফিচার অন্য ফিচারের UI import করবে না। লেখকের জন্য shared catalog, বই ও কোর্সের জন্য স্থায়ী ID দিন। পুরোনো সংখ্যাভিত্তিক লিংক ও সংরক্ষিত অগ্রগতির migration পরীক্ষা করুন।

## ভবিষ্যৎ বাস্তব ডেটার সীমানা

1. demo কেবল নমুনা JSON ও আলাদা স্থানীয় স্টোরেজ ব্যবহার করবে। pilot ও production আলাদা Firebase প্রকল্প ও মিডিয়া পরিবেশ পাবে। সংযোগ ব্যর্থ হলে বাস্তব সেশনে ডেমো খুলবে না। ডেমো তথ্য বা পাসওয়ার্ড আমদানি হবে না।
2. Firebase Authentication-এর auth state থেকে uid নিন। সেশন বদলে পুরোনো subscription ও ব্যবহারকারীর cache বিচ্ছিন্ন করুন। UI-তে পাসওয়ার্ড সংরক্ষণ করবেন না।
3. Firestore-এ users/{uid}/notes, preferences ও progress কেবল মালিকের জন্য। প্রকাশিত catalog, posts ও moderation পৃথক রাখুন। ডিফল্টে অনুমতি বন্ধ রেখে owner, field validation ও প্রকাশনা নীতি Rules এবং Emulator-এ পরীক্ষা করুন।
4. Admin claim কেবল বিশ্বস্ত backend দেবে। প্রতিটি সম্পাদনায় server বা Rules যাচাই, audit log ও rollback রাখুন। ভিন্ন uid এবং সাধারণ ব্যবহারকারীর প্রত্যাখ্যান পরীক্ষা করুন।
5. স্থির ছবির উৎস media.json থাকবে। ব্যক্তিগত ছবির জন্য backend অনুমোদিত স্বল্পমেয়াদি signed upload দেবে। ধরন, আকার ও মালিকানা যাচাই করুন। Firestore-এ asset ID ও metadata রাখুন। ব্যক্তিগত ছবির পাঠ ও মুছে ফেলা অনুমোদনসাপেক্ষ হবে। secret কেবল server-এর secret store-এ থাকবে।
