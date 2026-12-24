/* Every link on the site and in RESOURCES.md lives here. Fields: [title, url, note, tags]
   tags: "official" = published by the exam body or the textbook publisher, "account" = needs sign-up, "old" = HSK 2.0 format,
   "vpn" = hosted on Google or YouTube, which are blocked in mainland China. */
(function (root) {
  const tests = 'https://github.com/uranbekanarbaev/free-hsk-3.0-mock-tests/blob/main/', lists = 'https://github.com/uranbekanarbaev/hsk-3.0-vocabulary-dataset/blob/main/', cli = 'https://studycli.org/', drive = id => `https://drive.google.com/file/d/${id}/view`;
  // recognition characters, writing characters and grammar points are cumulative, from the syllabus tables
  const levels = {
    1: { words: 300, total: 300, chars: 246, write: 0, grammar: 70, exam: 'Listening 20 and reading 20 questions, about 40 minutes. Pass: 120 of 200.' },
    2: { words: 200, total: 500, chars: 371, write: 100, grammar: 148, exam: 'Listening 25, reading 25 and writing 10 questions, about 60 minutes. Pass: 180 of 300.' },
    3: { words: 500, total: 1000, chars: 655, write: 250, grammar: 244, exam: 'Listening 30, reading 30 and writing 10 questions, about 83 minutes, plus a speaking test of about 15 minutes. Pass: 180 of 300 written, 60 of 100 speaking.' },
    4: { words: 1000, total: 2000, chars: 1096, write: 400, grammar: 339, exam: '70 questions, about 85 minutes, plus a speaking test of about 20 minutes. Pass: 180 of 300 written, 60 of 100 speaking.' },
    5: { words: 1600, total: 3600, chars: 1527, write: 550, grammar: 409, exam: '72 questions, about 110 minutes, plus a speaking test of about 23 minutes. No published pass mark for the written test; speaking needs 60 of 100.' },
    6: { words: 1800, total: 5400, chars: 1940, write: 700, grammar: 459, exam: '82 questions, about 125 minutes, plus a speaking test of about 23 minutes. No published pass mark for the written test; speaking needs 60 of 100.' },
    '7-9': { words: 5600, total: 11000, chars: 3088, write: 1200, grammar: 593, exam: 'One computer-based exam for all three levels: listening, reading, writing, translation and speaking. 91 questions and about 200 minutes in the current sample paper; the official level page still says 98 questions and about 210 minutes. Your score decides level 7, 8 or 9.' }
  };
  const general = [
    { name: 'Official exam and syllabus', items: [
      ['HSK 3.0 syllabus, full PDF (考试大纲, 406 pages)', 'https://hsk.cn-bj.ufileos.com/3.0/%E6%96%B0%E7%89%88HSK%E8%80%83%E8%AF%95%E5%A4%A7%E7%BA%B21219.pdf', 'The source document: tasks, topics, 11,000 words, characters and grammar for every level. In Chinese.', 'official'],
      ['Syllabus search', 'https://www.chinesetest.cn/syllabus', 'Look up any word, character or grammar point and see its level.', 'official'],
      ['HSK overview and registration', 'https://www.chinesetest.cn/HSK', 'Level pages, sample questions and sign-up.', 'official'],
      ['Official sample papers, all levels (ZIP, about 395 MB)', 'https://hsk-sample-1409982902.cos.ap-beijing.myqcloud.com/HSK3.0.zip', 'One HSK 3.0 paper per level with recordings and answers, and speaking papers for HSK 3 to 6.', 'official'],
      ['Try the computer-based test', 'https://hsk3demo-intl.chinesetest.cn/', 'Browser demo of the real test screen. Asks for a name and email.', 'official'],
      ['Ability descriptions (PDF)', 'https://hsk.cn-bj.ufileos.com/3.0/HSK3.0%E8%80%83%E8%AF%95%E8%83%BD%E5%8A%9B%E6%8F%8F%E8%BF%B0.pdf', 'What a candidate should be able to do at each level. In Chinese.', 'official'],
      ['2027 test calendar', 'https://www.chinesetest.cn/news/51619013', 'Check dates here and with your test centre before you plan.', 'official'],
      ['HSK speaking test (HSKK)', 'https://www.chinesetest.cn/HSKK', 'The speaking test page.', 'official'] ] },
    { name: 'Textbooks for the new exam', items: [
      ['New HSK Course (新HSK教程)', 'https://www.fltrp.com/en/hsk/', 'The official series, 23 volumes planned, from Foreign Language Teaching and Research Press. Levels 1, 2, 3, 4A and 4B were out by December 2026; 5 and 6 were announced.', 'official'],
      ['FLTRP digital textbooks', 'https://global.unipus.cn/chinese', 'The publisher\'s online platform.', 'official'],
      ['Guan Tong Comprehensive Chinese Course 1 (BLCUP)', 'http://www.blcup.com/PInfo/index/14364', 'Another new-syllabus course: 15 lessons, 300 words, 60 to 80 class hours.', ''],
      ['Which book matches which level', 'https://hsk3prep.com/hsk-3-0-textbooks/', 'A kept-up-to-date list of what has been published.', ''] ] },
    { name: 'Pronunciation, grammar and dictionaries', items: [
      ['Pinyin chart with audio', cli + 'pinyin-chart/', 'Every Mandarin syllable in all four tones.', ''],
      ['Free beginner course', cli + 'free-chinese-course/', 'Six lessons from the tones to a first short story, with audio.', ''],
      ['Chinese Grammar Wiki', 'https://resources.allsetlearning.com/chinese/grammar/', 'Clear grammar explanations sorted by level, with examples.', ''],
      ['MDBG dictionary', 'https://www.mdbg.net/', 'Free dictionary; paste a text to get it broken down word by word.', ''],
      ['Pleco', 'https://www.pleco.com/', 'The standard phone dictionary for learners.', ''] ] },
    { name: 'Reading and listening', items: [
      ['CLI graded readers', cli + 'category/graded-readers/', 'Short stories written for each HSK level, with audio.', ''],
      ['Mandarin Bean', 'https://mandarinbean.com/new-hsk-vocabulary/', 'New HSK word lists and graded reading.', ''],
      ['Du Chinese', 'https://duchinese.net/', 'Graded reading app with audio; some lessons free.', 'account'],
      ['HSK sentence flashcards', cli + 'chinese-tools/hsk-sentence-flashcards/', 'Practise words inside whole sentences.', ''] ] },
    { name: 'More practice tests', items: [
      ['SayMei practice papers', 'https://www.saymei.app/resources/downloads/hsk-mock-tests', '18 printable papers in the new format, three per level for HSK 1 to 6.', 'account'],
      ['HSK Course sample tests', 'https://www.hskcourse.com/hsk-sample-test/', 'One free new-format test per level, HSK 1 to 6, scored online.', ''],
      ['HSK University mock exams', 'https://hskuniversity.com/hsk-practice-test/', 'Timed papers for HSK 1 to 5 in the new format; one full exam free.', 'account'],
      ['Groningen Confucius Institute sample papers', 'https://www.confuciusgroningen.nl/hskhskk-test/sample-test-papers', 'New-format papers with listening and speaking audio as separate files.', ''],
      ['Dig Mandarin papers', 'https://www.digmandarin.com/hsk-practice-test', 'Five papers per level. Good extra listening, but not the new question types.', 'old'] ] },
    { name: 'Open data', items: [
      ['Official word, character and grammar tables as CSV', 'https://github.com/ofou/hsk', 'A mirror of the official syllabus search.', ''],
      ['HSK word list with English', 'https://github.com/kuibinlin/hsk-learning-resources', 'All 11,000 entries with definitions and measure words.', ''],
      ['Zhongdex', 'https://github.com/saymei/zhongdex', 'Words with example sentences, Anki decks and dictionary files.', ''],
      ['Complete HSK Vocabulary', 'https://github.com/drkameleon/complete-hsk-vocabulary', 'HSK 2.0 and 3.0 lists as JSON.', ''] ] }
  ];
  const book = {
    1: [['New HSK Course 1', 'https://www.fltrp.com/c/2026-07-23/542641.shtml', '15 lessons, ISBN 978-7-5213-6774-4. Textbook January 2026, workbook April 2026.', 'official']],
    2: [['New HSK Course 2', 'https://www.fltrp.com/c/2026-07-23/542640.shtml', 'Textbook February 2026, workbook March 2026. Sources disagree on the ISBN, so buy by title.', 'official']],
    3: [['New HSK Course 3', 'https://www.fltrp.com/c/2026-07-23/542639.shtml', 'Textbook February 2026, workbook August 2026.', 'official']],
    4: [['New HSK Course 4A and 4B', 'https://www.fltrp.com/en/hsk/textbooks/', 'Two volumes, published September and October 2026.', 'official']],
    5: [['New HSK Course 5A and 5B', 'https://www.fltrp.com/en/hsk/textbooks/', 'Announced, not yet published in December 2026.', 'official']],
    6: [['New HSK Course 6A and 6B', 'https://www.fltrp.com/en/hsk/textbooks/', 'Announced, not yet published in December 2026.', 'official']],
    '7-9': [['New HSK Course 7–9 skill books', 'https://www.fltrp.com/en/hsk/textbooks/', 'Planned: listening and speaking (2), reading (2), writing (1). No dates yet.', 'official']]
  };
  const driveTests = {
    1: ['1x71JP5veX7cyBQ3HFxRJanSgqvrvbyQB', '1dkvfrkXM4eFfEqW-o53xMQhu-yOl0zXy', '1Uc2kh_WMr82jK0JBMiG5pn2dSoQ9Jgug'],
    2: ['1KMPXPqg3LFm6o-blqZLCJEx_wI0xtEfs', '1NmNttQTuJiolyCEqw7zBU8JhwSGS2bZz', '1BRX3BTEf_UsSqRq-ThGRKYSkiZjsw_RX'],
    3: ['1Lxb32TztkMOJNfBTdqhY8Qk2tsedDVxN', '10Fwm0DPp_bx29AS2tvkFp4kb8zS7K7nR', '1atE_4AtaKTycClafHhcq5WKaCGbNtsvk'],
    4: ['1xIy2oSxsbYDzNWeb8_SjjlV7UCmDlYJK', '1LqH_RyT5mHvYKOfE4YG21u83YqbnOJpz', '1VmbRJQ6G-mpIcNAD9s-Qeru-cWj3ru5v'],
    5: ['1adpSzA2YAsF41MPb8ztDnirXjgduPKGe', '1H0_lvK2S3zxSeDj2AhVGCvBvjAM_tdgh', '1MPM-lDZlSERi5OX9rlRkzbAzdOlhWBYy'],
    6: ['17AgdwmD9hkE0HC87taNkMOhjulFiBTPZ', '1sLLmiK8lgKfwI8BKAbHoFEl4YUCwVygY', '1IrBq-2LK0WtSmS2Y95zFGtDhFTTxUtuz'],
    '7-9': ['1-vryqgGNiLiyXpTARJF9sCWOHRnC8joF', '18Sj2aAgTBLQM21Ag5LhOcAjkmWQxw9YH', '1YgnDpTTLQW2UlUlwhnAEGG8C4gP1kzHI']
  };
  const video = [
    ['New HSK 1 full course, 15 lessons in one video', 'https://www.youtube.com/watch?v=L27Upp2CiT8', 'About 5 hours: pinyin, tones, vocabulary, grammar and listening.', 'vpn'],
    ['New HSK 1 lesson playlist', 'https://www.youtube.com/playlist?list=PLF8kUK5NBKXc', 'A lesson-by-lesson course for complete beginners.', 'vpn'] ];
  const byLevel = {};
  for (const n of Object.keys(levels)) {
    const p = `tests/hsk-${n}/`, raw = '?raw=true', d = driveTests[n], items = [...book[n]];
    if (!'56'.includes(n)) items.push([`Official HSK ${n} page`, `https://www.chinesetest.cn/HSK/${n}`, 'Exam sections, timing and scoring.', 'official']);
    items.push(['Practice pack: paper, answers and audio (ZIP)', `${tests}downloads/hsk-${n}-practice-pack.zip${raw}`, 'The official sample paper for this level, repackaged. No account needed.', ''],
      ['Test paper (PDF)', tests + p + 'test.pdf' + raw, 'The same paper on its own.', ''], ['Answer key (PDF)', tests + p + 'answers.pdf' + raw, 'Open it after you finish.', ''], ['Listening audio (MP3)', tests + p + 'listening.mp3' + raw, 'The full listening section.', '']);
    if ('3456'.includes(n)) items.push(['Speaking test paper (PDF)', tests + p + 'speaking.pdf' + raw, 'Sample speaking paper.', ''], ['Speaking test audio (MP3)', tests + p + 'speaking.mp3' + raw, 'Prompts for the speaking paper.', '']);
    items.push(['Sample paper on Google Drive', drive(d[0]), 'Mirror of the same paper.', 'vpn'], ['Answers on Google Drive', drive(d[1]), 'Mirror.', 'vpn'], ['Audio on Google Drive', drive(d[2]), 'Mirror.', 'vpn']);
    items.push([`HSK ${n} word list (PDF)`, `${lists}pdf/hsk-${n}-vocabulary.pdf${raw}`, 'Printable: characters, pinyin and parts of speech' + (n === '7-9' ? '.' : ', including the earlier levels.'), '']);
    if (n !== '7-9') items.push([`HSK ${n} word list with English (PDF)`, `${cli}wp-content/uploads/2026/04/hsk-${n}-vocab-list-hsk-v3.pdf`, 'Printable list from the Chinese Language Institute (CLI).', '']);
    items.push([`HSK ${n} flashcards at CLI`, `${cli}chinese-tools/hsk-${n}-vocabulary/`, 'A second deck, with example sentences.', '']);
    if ('123'.includes(n)) items.push([`HSK ${n} grammar`, `${cli}chinese-tools/hsk-${n}-grammar/`, 'The grammar points of this level explained.', ''], [`HSK ${n} practice test with explanations`, `${cli}chinese-tools/hsk-${n}-practice-test/`, 'Full online test with a timer, audio and an explanation for every answer.', ''], [`HSK ${n} short stories`, `${cli}category/graded-readers/#hsk-${n}`, 'Graded reading with audio.', '']);
    if (n === '1') items.push(...video);
    byLevel[n] = items;
  }
  const dates = [['9 Jan', '13 Dec 2026 (closed)', '30 Dec 2026'], ['14 Mar', '15 Feb', '4 Mar'], ['10 Apr', '14 Mar', '31 Mar'], ['16 May', '19 Apr', '6 May'], ['26 Jun', '30 May', '16 Jun'], ['18 Jul', '21 Jun', '8 Jul'], ['21 Aug', '25 Jul', '11 Aug'], ['12 Sep', '16 Aug', '2 Sep'], ['16 Oct', '19 Sep', '6 Oct'], ['7 Nov', '11 Oct', '28 Oct'], ['11 Dec', '14 Nov', '1 Dec'], ['23 May (HSK 7–9)', 'computer only', '9 May'], ['20 Nov (HSK 7–9)', 'computer only', '6 Nov']];
  root.RES = { levels, general, byLevel, dates };
})(typeof window === 'undefined' ? globalThis : window);
