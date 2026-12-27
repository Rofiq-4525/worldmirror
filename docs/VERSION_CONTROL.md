# WorldMirror | Version Control ও পুনরুদ্ধার

## Phase 2A — ২০২৬-১২-২৭

স্থানীয় Phase 1 কপি এবং লাইভ Vercel সংস্করণ দুটি আলাদা যাচাইয়ের বিষয়। এই ফোল্ডারে Git ইতিহাস নেই। GitHub repository URL, ডিফল্ট branch, Vercel production branch, deployment ID ও লাইভ commit SHA এখনো যাচাই হয়নি।

### Phase 1 সংরক্ষণ

- স্থানীয় পরিচয় Phase1-Stable-20261227-032221। এটি প্রকাশিত release বা Git tag নয়।
- Windows পথ %LOCALAPPDATA%\WorldMirror-Backups\Phase1-Stable-20261227-032221
- পাশাপাশি একই নামের .sha256 তালিকা। ২৫টি ফাইল, ৬,৭৮১,৪৩০ বাইট। তালিকার SHA-256 নিচে দেওয়া হলো।

~~~text
840050F4177DD0D9B2C3A8A65054D504582E07DF5A157EAD6D73A3CD418FFA95
~~~

এটি প্রকল্পের ফাইলের কপি। ব্রাউজার ডেটা, দূরবর্তী মিডিয়া, Vercel সেটিংস ও GitHub ইতিহাস এর অন্তর্ভুক্ত নয়। পরবর্তী কাজের আগে manifest ও ফাইল যাচাই করুন। কোনো অমিল থাকলে মূল কপি অক্ষুণ্ণ রেখে তদন্ত করুন।

## Git চালানো

GitHub Desktop 4.0.1-এর সঙ্গে থাকা Git 2.56.1.windows.1 পূর্ণ পথ দিয়ে চলে। Desktop আপডেটে পথ বদলাতে পারে। স্থায়ী PATH-এ সংস্করণযুক্ত পথ যোগ করা হয়নি। PowerShell-এ যাচাই করা যায়।

~~~powershell
$gitExe = "$env:LOCALAPPDATA\GitHubDesktop\app-4.0.1\resources\app\git\cmd\git.exe"
& $gitExe --version
~~~

সাধারণ টার্মিনালে git প্রয়োজন হলে ঐচ্ছিকভাবে winget install --id Git.Git -e চালিয়ে নতুন PowerShell-এ Get-Command git ও git --version যাচাই করুন। এই ধাপে ইনস্টল করা হয়নি।

## বিদ্যমান ইতিহাসের সঙ্গে সমন্বয়

1. মালিকের কাছ থেকে সঠিক GitHub URL নিয়ে GitHub Desktop ও Vercel-এর সংযুক্ত repository, root directory এবং production branch মিলিয়ে নিন। বর্তমান live deployment ID, URL, SHA, সময়, আগের সচল deployment ও বিদ্যমান release tags লিখে রাখুন। কোনো secret কপি করবেন না।
2. বর্তমান Drive ফোল্ডার অক্ষত রাখুন। আলাদা, খালি, sync-বহির্ভূত স্থানীয় পথে বিদ্যমান repository clone করুন। এই ফোল্ডারে init, pull বা checkout করবেন না। clone-এ origin, git status, git branch -a, git tag এবং live SHA যাচাই করুন।
3. যাচাইকৃত production branch-এর বর্তমান SHA থেকে integration/phase1-local নামে স্থানীয় branch প্রস্তাবিত। live SHA ভিন্ন হলে আগে দুই SHA-এর diff পর্যালোচনা করুন। পুরোনো backup-এ প্রাথমিক AGENTS.md আলাদা ছিল। সেই কপি, Phase 1 snapshot এবং remote tree তিন দিক মিলিয়ে পরিবর্তন চিহ্নিত করুন।
4. পৃথক clone-এ ফাইলভিত্তিক diff দেখে Phase 1-এর প্রয়োজনীয় পরিবর্তন একীভূত করুন। remote-only ফাইল, সাম্প্রতিক পরিবর্তন, .github, vercel.json ও বিদ্যমান .gitignore সংরক্ষণ করুন। core/layout.html-এর remote ব্যবহার আলাদা করে যাচাই করুন। অমিল হলে স্বয়ংক্রিয়ভাবে কোনো পক্ষের কপি বসাবেন না।
5. git status --short, git diff --check, staged diff ও untracked ফাইল পরীক্ষা করুন। .gitignore আগে ট্র্যাক করা secret সরায় না। ফাইল তালিকা হাতে যাচাই করুন। স্থানীয় HTTP সার্ভারে পাঁচ ট্যাব, Back, Reload, জেলা, account, notebook ও মানচিত্র পুনরায় পরীক্ষা করুন।
6. অনুমোদন পেলে কেবল নির্বাচিত পরিবর্তন commit করুন। স্থাপত্য বদলানোর আগে যাচাইকৃত commit SHA ও annotated tag সংরক্ষণ করুন। push, PR, merge ও deploy-এর অনুমতি আলাদা। Vercel বা workflow স্বয়ংক্রিয়ভাবে deploy করতে পারে বলে push-এর আগেই trigger যাচাই করুন।

## Branch নীতি — প্রস্তাব

| Branch | ভূমিকা |
| --- | --- |
| বিদ্যমান Vercel production branch | প্রকাশযোগ্য সংস্করণ। নাম নিশ্চিত না হওয়া পর্যন্ত main ধরে নেবেন না। সরাসরি push নয়। |
| develop | সমন্বিত উন্নয়ন ও QA। বিদ্যমান সমজাতীয় branch থাকলে সেটি ব্যবহার করুন। |
| feature/* ও fix/* | develop থেকে ছোট পরিবর্তন, review শেষে develop-এ PR |
| hotfix/* | যাচাইকৃত live SHA থেকে জরুরি সংশোধন। production review শেষে develop-এও সমন্বয়। |

প্রথম integration branch-এর পরিবর্তন develop-এ review করুন। QA শেষে develop থেকে production PR। production-এ প্রয়োজনীয় review ও checks বাধ্যতামূলক করার প্রস্তাব রয়েছে। Preview-তে demo বা বিচ্ছিন্ন পরীক্ষার environment ব্যবহার করুন। কোনো branch বা setting এখন পরিবর্তিত হয়নি।

## সংস্করণ নীতি

বিদ্যমান numbering আগে যাচাই করুন। না থাকলে Phase 1-এর পর্যালোচিত baseline-এর জন্য v0.1.0 প্রস্তাবিত। vMAJOR.MINOR.PATCH ব্যবহার করুন। অসামঞ্জস্যপূর্ণ পরিবর্তনে MAJOR, সামঞ্জস্যপূর্ণ নতুন ফিচারে MINOR, ত্রুটি সংশোধনে PATCH বাড়বে। ছোট অংশগুলো শূন্য থেকে শুরু হবে। পরীক্ষামূলক সংস্করণের উদাহরণ v0.2.0-rc.1। প্রকাশিত tag সরাবেন না বা নতুন SHA-তে বসাবেন না।

প্রতি release-এ CHANGELOG-এ তারিখ, tag, পূর্ণ SHA, QA ফল, deployment ID, পূর্ববর্তী সচল সংস্করণ ও migration প্রয়োজন লিখুন। কোনো release বা tag এখন তৈরি হয়নি।

## Rollback

- স্থানীয় পুনরুদ্ধারে নতুন খালি ফোল্ডারে snapshot কপি করে SHA-256 মিলিয়ে localhost-এ পরীক্ষা করুন। বর্তমান কাজ বা ব্যাকআপের ওপর লিখবেন না।
- লাইভ ত্রুটিতে প্রথমে লক্ষণ, প্রভাবিত release, বর্তমান SHA ও পূর্ববর্তী সচল deployment যাচাই করুন। অনুমোদনের পর Vercel-এ উপলব্ধ পূর্ববর্তী সচল deployment ফিরিয়ে পরীক্ষা করুন। প্রাপ্যতা ও পরিবেশের সামঞ্জস্য আগে যাচাই করুন।
- Git ইতিহাস ঠিক রাখতে আলাদা rollback branch-এ ভুল commit-এর বিপরীত পরিবর্তন git revert দিয়ে প্রস্তাব করুন। এটি নতুন commit তৈরি করে, তাই আগাম অনুমতি লাগবে। merge commit হলে parent যাচাই করুন। review, পরীক্ষা ও অনুমোদন ছাড়া push বা deploy নয়।
- কোড ফেরালে Firestore data, Cloudinary assets, পরিবেশের সেটিংস বা browser storage ফেরে না। প্রয়োজনে পৃথক অনুমোদিত recovery plan লাগবে। শেষে পাঁচ ট্যাব, login, notebook, map ও Console/Network পরীক্ষা করে ফল নথিভুক্ত করুন।
