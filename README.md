# HSK Snow

## [▶ Study online: 21zubair.github.io/hsk](https://21zubair.github.io/hsk/)

Free. You can study without an account. Works on phones and computers.

Flashcards, example sentences, quizzes, Mandarin sound and study links for the new HSK (HSK 3.0), levels 1 to 9. It covers all 11,000 entries of the syllabus published in November 2025. Every entry has recorded sound, an example sentence with sound, pinyin and an English translation.

It is a plain website with no build step. Open `index.html` in a browser, or put it online with GitHub Pages and install it as an app on a phone or computer.

| Page | New words | Study sets |
|---|---:|---:|
| [HSK 1](https://21zubair.github.io/hsk/hsk1.html) | 300 | 18 topics |
| [HSK 2](https://21zubair.github.io/hsk/hsk2.html) | 200 | 13 topics |
| [HSK 3](https://21zubair.github.io/hsk/hsk3.html) | 500 | 19 topics |
| [HSK 4](https://21zubair.github.io/hsk/hsk4.html) | 1,000 | 40 |
| [HSK 5](https://21zubair.github.io/hsk/hsk5.html) | 1,600 | 64 |
| [HSK 6](https://21zubair.github.io/hsk/hsk6.html) | 1,800 | 72 |
| [HSK 7–9](https://21zubair.github.io/hsk/hsk7-9.html) | 5,600 | 224 |

**Study links:** [RESOURCES.md](RESOURCES.md) lists the official syllabus and sample papers, textbooks, audio, grammar and practice tests for every level.

## What each level page has

- **Flashcards** with tone lines above each character. Start from the characters, the English or the sound. Words you know come back after 1, 3, 8 and 21 days.
- **Sentences** you can read and hear one by one, or play as a set. Pinyin and English can each be shown, hidden, or revealed with a tap.
- **Quiz** with six question types: characters to English, English to characters, pinyin and tones, listening to words, listening to sentences, and fill the gap. Missed words go back into your reviews.
- **Practice test** with a timer: 40 new questions each time (32 at HSK 1), a score, and an explained solution for every question. A short preparation plan sits under it.
- **HSK 1 course** (HSK 1 only for now): 12 units with a conversation, grammar and 72 practice questions with explained answers, plus a 40-question mock exam in the same size and time as the real paper.
- **Word list** with search by character, pinyin or English, and a CSV download that opens in Excel or imports into Anki.
- **Resources** for that level, with the exam format.

## Display and sound

Open **Snow and sound** at the top of any page.

- **Light:** Bright or Dark.
- **Snow:** Off, Still or Falling, with an amount slider.
- **Mandarin sound:** recorded audio by default, or a Chinese voice from your device. Speed from 50% to 125%. Words can be read automatically.
- **Sentences:** show, hide or tap to see the pinyin and the English.
- **Other sound:** right and wrong tones, and a soft winter wind.

**My progress** shows your streak, words learnt by level and test scores. It is saved in your browser only, with no account, so clearing site data removes it. Use **Copy backup code** or **Save backup file** there to keep it or move it to another device. If you turn on email sign-up (below), backup moves behind an account and saves online by itself.

The course and all test questions are original. They are not copied from the *New HSK Course* textbooks or from past papers.

## Email sign-up (optional)

GitHub Pages only serves files, so accounts need a small database of your own. The code here is written for [Supabase](https://supabase.com). Until you finish these steps the site works without accounts.

1. Create a Supabase project. Pick the region nearest your learners.
2. Open **SQL Editor**, paste all of [`server/supabase.sql`](server/supabase.sql) and run it. It creates one table in which each person can reach only their own row.
3. Open **Authentication**, then **URL Configuration**. Set the Site URL to `https://21zubair.github.io/hsk/` and add the same address under Redirect URLs.
4. Set up **custom SMTP** in the Authentication email settings, using an email service such as Brevo or Resend. Without it Supabase only sends to members of your own project team, two emails an hour.
5. In **Email Templates**, add `<p>Your code: {{ .Token }}</p>` to both "Confirm sign up" and "Magic link or OTP".
6. Put the project URL and the **publishable** (or "anon public") key in [`assets/config.js`](assets/config.js). Both are public values. Never put a `secret` or `service_role` key in this repository.
7. Sign up with your own address to test it.

People tick a box if they want email updates. To get that list, run this in the SQL Editor:

```sql
select u.email, p.news_at from public.progress p join auth.users u on u.id = p.user_id where p.news;
```

Export a fresh list before each mailing, because people can untick the box at any time, and put an unsubscribe link in every email. You are responsible for the addresses you collect; check the privacy rules that apply to you. Supabase may pause free projects that go unused for about a week.

## Put it online with GitHub Pages

1. Open the repository's **Settings**, then **Pages**.
2. Under **Build and deployment**, choose **Deploy from a branch**, then `main` and `/ (root)`. Save.
3. After a minute or two the site is at `https://21zubair.github.io/hsk/`.

## Install it as an app

The app works once the site is on GitHub Pages (or any other https address).

- **Windows, Mac, Linux, Android:** open the site in Edge or Chrome, then choose **Snow and sound**, **Install app**, or the install icon in the address bar.
- **iPhone, iPad:** open it in Safari, tap **Share**, then **Add to Home Screen**.

After the first visit the words, sentences and quizzes work offline. Sound is saved as you play it. To save a whole level, open that level and choose **Snow and sound**, then **Save sound for offline**.

When you publish changes, raise `VERSION` in `sw.js` so installed apps refresh.

## Where the words come from

| Part | Source |
|---|---|
| Words, levels, pinyin, parts of speech | Official syllabus tables, through [ofou/hsk](https://github.com/ofou/hsk) (MIT) |
| English and topics for HSK 1 to 3 | Written for this project with Claude: `scripts/curated.txt` |
| English for HSK 4 to 9, traditional characters | [CC-CEDICT](https://www.mdbg.net/chinese/dictionary?page=cc-cedict) through [hsk-learning-resources](https://github.com/kuibinlin/hsk-learning-resources), shortened (CC BY-SA 4.0) |
| About 2,700 example sentences: all of HSK 1 and 2, single characters, and words the open data lacked | Written for this project with Claude: `scripts/sentences.txt`, `scripts/sentences-3-9.txt` |
| The other example sentences | [Zhongdex by SayMei](https://github.com/saymei/zhongdex) (CC BY-SA 4.0) |
| Sound for about 7,154 words | Recorded by Chen Wang and Yue Tan, [audio-cmn](https://github.com/hugolpz/audio-cmn) (CC BY-SA 4.0) |
| Sound for sentences and the remaining words | Computer voice: Piper "chaowen", made with [sherpa-onnx](https://github.com/k2-fsa/sherpa-onnx) |

**Known limits.** No native speaker has reviewed this project yet. Many sentences and most definitions for HSK 4 to 9 come from open data, and some read oddly. The pinyin of sentences is generated and checked by rules, so a character with several readings can occasionally be wrong. The computer voice can also misread such characters. Sound was spot-checked with speech recognition, which does not judge tones. Corrections are welcome.

## Change something

| To change | Edit | Then run |
|---|---|---|
| A link | `assets/resources.js` | `node scripts/build_pages.mjs` |
| Page layout | `index.html` | `node scripts/build_pages.mjs` |
| The HSK 1 course or mock exam | `scripts/course-hsk1.txt`, `scripts/mock-hsk1.txt` | `python scripts/build_course.py src SPEECH_CACHE` (changed sentences need new sound) |
| A definition, topic or sentence for HSK 1 to 3 | `scripts/curated.txt`, `scripts/sentences.txt`, `scripts/sentences-3-9.txt` | `python scripts/build_data.py src` (setup steps are at the top of that file; needs `pip install pypinyin jieba`). A changed sentence also needs new sound: see `scripts/build_audio.py` |

## Licence

Copyright © 2026 Zubair Ahmed.

Code: MIT, see [LICENSE](LICENSE). Word data in `data/` and `csv/`: CC BY-SA 4.0, see [data/LICENSE.md](data/LICENSE.md). Sound in `audio/`: see [audio/LICENSE.md](audio/LICENSE.md); use it for non-commercial purposes only.

This is an independent project, not connected with the organisers of the HSK or the textbook publishers.
