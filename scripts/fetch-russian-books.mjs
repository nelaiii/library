#!/usr/bin/env node
/**
 * Download a curated set of Russian public-domain literary works from Wikisource.
 * Writes data/russian-books.json and data/texts/<id>.txt.
 * No third-party npm dependencies are required (Node.js 22+).
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const DATA = path.join(ROOT, 'data');
const TEXTS = path.join(DATA, 'texts');
const BOOKS_FILE = path.join(DATA, 'russian-books.json');
const API = 'https://ru.wikisource.org/w/api.php';
const MIN_CHARS = 1000; // allow complete short stories as individual works
const USER_AGENT =
  'ChitalnyaCourseProject/1.0 (https://github.com/nelaiii/library)';

const DELAY_MS = 1500;

// pageRoot is either a full-text Wikisource page or the parent of chapter pages.
// IDs start above the Gutenberg catalog's largest known ID (64317).
const WORKS = [
  { id: 70001, title: 'Отцы и дети', author: 'Иван Сергеевич Тургенев', birth: 1818, death: 1883, year: 1862, pageRoot: 'Отцы и дети (Тургенев)', chapters: true, genre: 'Роман' },
  { id: 70002, title: 'Дама с собачкой', author: 'Антон Павлович Чехов', birth: 1860, death: 1904, year: 1899, pageRoot: 'Дама с собачкой (Чехов)', genre: 'Рассказ' },
  { id: 70003, title: 'Муму', author: 'Иван Сергеевич Тургенев', birth: 1818, death: 1883, year: 1854, pageRoot: 'Муму (Тургенев)', genre: 'Рассказ' },
  { id: 70004, title: 'Вий', author: 'Николай Васильевич Гоголь', birth: 1809, death: 1852, year: 1835, pageRoot: 'Вий (Гоголь)', genre: 'Повесть' },
  { id: 70005, title: 'Записки сумасшедшего', author: 'Николай Васильевич Гоголь', birth: 1809, death: 1852, year: 1835, pageRoot: 'Записки сумасшедшего (Гоголь)', genre: 'Повесть' },
  { id: 70006, title: 'Каштанка', author: 'Антон Павлович Чехов', birth: 1860, death: 1904, year: 1887, pageRoot: 'Каштанка (Чехов)', genre: 'Рассказ' },
  { id: 70007, title: 'Смерть чиновника', author: 'Антон Павлович Чехов', birth: 1860, death: 1904, year: 1883, pageRoot: 'Смерть чиновника (Чехов)', genre: 'Рассказ' },
  { id: 70008, title: 'Ионыч', author: 'Антон Павлович Чехов', birth: 1860, death: 1904, year: 1898, pageRoot: 'Ионыч (Чехов)', genre: 'Рассказ' },
  { id: 70009, title: 'Шинель', author: 'Николай Васильевич Гоголь', birth: 1809, death: 1852, year: 1842, pageRoot: 'Шинель (Гоголь)', textPage: 'Шинель (Гоголь)/ПСС 1938 (СО)', genre: 'Повесть' },
  { id: 70010, title: 'Пиковая дама', author: 'Александр Сергеевич Пушкин', birth: 1799, death: 1837, year: 1834, pageRoot: 'Пиковая дама (Пушкин)', genre: 'Повесть' },
  { id: 70011, title: 'Смерть Ивана Ильича', author: 'Лев Николаевич Толстой', birth: 1828, death: 1910, year: 1886, pageRoot: 'Смерть Ивана Ильича (Толстой)', genre: 'Повесть' },
  { id: 70012, title: 'Дубровский', author: 'Александр Сергеевич Пушкин', birth: 1799, death: 1837, year: 1833, pageRoot: 'Дубровский (Пушкин)', chapters: true, genre: 'Роман' },
  { id: 70013, title: 'Палата № 6', author: 'Антон Павлович Чехов', birth: 1860, death: 1904, year: 1892, pageRoot: 'Палата № 6 (Чехов)', chapters: true, genre: 'Повесть' },
  { id: 70014, title: 'Человек в футляре', author: 'Антон Павлович Чехов', birth: 1860, death: 1904, year: 1898, pageRoot: 'Человек в футляре (Чехов)', genre: 'Рассказ' },
  { id: 70015, title: 'Крыжовник', author: 'Антон Павлович Чехов', birth: 1860, death: 1904, year: 1898, pageRoot: 'Крыжовник (Чехов)', genre: 'Рассказ' },
  { id: 70016, title: 'Ванька', author: 'Антон Павлович Чехов', birth: 1860, death: 1904, year: 1886, pageRoot: 'Ванька (Чехов, 1886)', genre: 'Рассказ' },
  { id: 70017, title: 'Студент', author: 'Антон Павлович Чехов', birth: 1860, death: 1904, year: 1894, pageRoot: 'Студент (Чехов)', genre: 'Рассказ' },
  { id: 70018, title: 'Невский проспект', author: 'Николай Васильевич Гоголь', birth: 1809, death: 1852, year: 1835, pageRoot: 'Невский проспект (Гоголь)', genre: 'Повесть' },
  { id: 70019, title: 'Ночь перед Рождеством', author: 'Николай Васильевич Гоголь', birth: 1809, death: 1852, year: 1832, pageRoot: 'Ночь перед Рождеством (Гоголь)', genre: 'Повесть' },
  { id: 70020, title: 'Тарас Бульба', author: 'Николай Васильевич Гоголь', birth: 1809, death: 1852, year: 1842, pageRoot: 'Тарас Бульба (Гоголь)', chapters: true, genre: 'Повесть' },
  { id: 70021, title: 'Нос', author: 'Николай Васильевич Гоголь', birth: 1809, death: 1852, year: 1835, pageRoot: 'Нос (Гоголь)', chapters: true, genre: 'Повесть' },
  { id: 70022, title: 'Попрыгунья', author: 'Антон Павлович Чехов', birth: 1860, death: 1904, year: 1892, pageRoot: 'Попрыгунья (Чехов)', chapters: true, genre: 'Рассказ' },
  { id: 70023, title: 'Невеста', author: 'Антон Павлович Чехов', birth: 1860, death: 1904, year: 1903, pageRoot: 'Невеста (Чехов)', chapters: true, genre: 'Рассказ' },
  { id: 70024, title: 'О любви', author: 'Антон Павлович Чехов', birth: 1860, death: 1904, year: 1898, pageRoot: 'О любви (Чехов)', genre: 'Рассказ' },
  { id: 70025, title: 'Тупейный художник', author: 'Николай Семёнович Лесков', birth: 1831, death: 1895, year: 1883, pageRoot: 'Тупейный художник (Лесков)', genre: 'Повесть' },
  { id: 70026, title: 'Повесть о том, как один мужик двух генералов прокормил', author: 'Михаил Евграфович Салтыков-Щедрин', birth: 1826, death: 1889, year: 1869, pageRoot: 'Повесть о том, как один мужик двух генералов прокормил (Салтыков-Щедрин)', genre: 'Сказка' },
  { id: 70027, title: 'После бала', author: 'Лев Николаевич Толстой', birth: 1828, death: 1910, year: 1911, pageRoot: 'После бала (Толстой)', genre: 'Рассказ' },
  { id: 70028, title: 'Бедные люди', author: 'Фёдор Михайлович Достоевский', birth: 1821, death: 1881, year: 1846, pageRoot: 'Бедные люди (Достоевский)', textPage: 'Бедные люди (Достоевский)/Весь текст', genre: 'Роман' },
  { id: 70029, title: 'Записки из подполья', author: 'Фёдор Михайлович Достоевский', birth: 1821, death: 1881, year: 1864, pageRoot: 'Записки из подполья (Достоевский)', chapters: true, genre: 'Повесть' },
  { id: 70030, title: 'Евгений Онегин', author: 'Александр Сергеевич Пушкин', birth: 1799, death: 1837, year: 1833, pageRoot: 'Евгений Онегин (Пушкин)', textPage: 'Евгений Онегин (Пушкин)/ПСС 1977 (СО)', chapters: true, genre: 'Роман в стихах' },
  { id: 70031, title: 'Капитанская дочка', author: 'Александр Сергеевич Пушкин', birth: 1799, death: 1837, year: 1836, pageRoot: 'Капитанская дочка (Пушкин)', textPage: 'Капитанская дочка (Пушкин)/1960 (СО)', chapters: true, genre: 'Роман' },
  { id: 70032, title: 'Мёртвые души. Том первый', author: 'Николай Васильевич Гоголь', birth: 1809, death: 1852, year: 1842, pageRoot: 'Мёртвые души. Том первый (Гоголь)', genre: 'Поэма' },
  { id: 70033, title: 'Кавказский пленник', author: 'Лев Николаевич Толстой', birth: 1828, death: 1910, year: 1872, pageRoot: 'Кавказский пленник (Толстой)', genre: 'Рассказ' },
  { id: 70034, title: 'Холстомер', author: 'Лев Николаевич Толстой', birth: 1828, death: 1910, year: 1886, pageRoot: 'Холстомер (Толстой)', genre: 'Повесть' },
  { id: 70035, title: 'Детство', author: 'Лев Николаевич Толстой', birth: 1828, death: 1910, year: 1852, pageRoot: 'Детство (Толстой)', genre: 'Повесть' },
  { id: 70036, title: 'Отрочество', author: 'Лев Николаевич Толстой', birth: 1828, death: 1910, year: 1854, pageRoot: 'Отрочество (Толстой)', genre: 'Повесть' },
  { id: 70037, title: 'Юность', author: 'Лев Николаевич Толстой', birth: 1828, death: 1910, year: 1857, pageRoot: 'Юность (Толстой)', genre: 'Повесть' },
  { id: 70038, title: 'Станционный смотритель', author: 'Александр Сергеевич Пушкин', birth: 1799, death: 1837, year: 1831, pageRoot: 'Станционный смотритель (Пушкин)', genre: 'Повесть' },
  { id: 70039, title: 'Выстрел', author: 'Александр Сергеевич Пушкин', birth: 1799, death: 1837, year: 1831, pageRoot: 'Выстрел (Пушкин)', genre: 'Повесть' },
  { id: 70040, title: 'Метель', author: 'Александр Сергеевич Пушкин', birth: 1799, death: 1837, year: 1831, pageRoot: 'Метель (Пушкин)', genre: 'Повесть' },
  { id: 70041, title: 'Барышня-крестьянка', author: 'Александр Сергеевич Пушкин', birth: 1799, death: 1837, year: 1831, pageRoot: 'Барышня-крестьянка (Пушкин)', genre: 'Повесть' },
  { id: 70042, title: 'Хамелеон', author: 'Антон Павлович Чехов', birth: 1860, death: 1904, year: 1884, pageRoot: 'Хамелеон (Чехов)', genre: 'Рассказ' },
  { id: 70043, title: 'Овраг', author: 'Антон Павлович Чехов', birth: 1860, death: 1904, year: 1900, pageRoot: 'В овраге (Чехов)', genre: 'Повесть' },
  { id: 70044, title: 'Скрипка Ротшильда', author: 'Антон Павлович Чехов', birth: 1860, death: 1904, year: 1894, pageRoot: 'Скрипка Ротшильда (Чехов)', genre: 'Рассказ' },
  { id: 70045, title: 'Мальчики', author: 'Антон Павлович Чехов', birth: 1860, death: 1904, year: 1887, pageRoot: 'Мальчики (Чехов)', genre: 'Рассказ' },
  { id: 70046, title: 'Чудесный доктор', author: 'Александр Иванович Куприн', birth: 1870, death: 1938, year: 1897, pageRoot: 'Чудесный доктор (Куприн)', genre: 'Рассказ' },
  { id: 70047, title: 'Герой нашего времени', author: 'Михаил Юрьевич Лермонтов', birth: 1814, death: 1841, year: 1840, pageRoot: 'Герой нашего времени (Лермонтов)', chapters: true, genre: 'Роман' },
  { id: 70048, title: 'Обломов', author: 'Иван Александрович Гончаров', birth: 1812, death: 1891, year: 1859, pageRoot: 'Обломов (Гончаров)', chapters: true, genre: 'Роман' },
];

const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));
function decodeHtml(value) {
  return value
    .replace(/&nbsp;|&#160;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&apos;|&#39;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&mdash;/gi, '—')
    .replace(/&ndash;/gi, '–')
    .replace(/&hellip;/gi, '…')
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([\da-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)));
}
function cleanParagraph(raw) {
  return decodeHtml(raw
    .replace(/<sup\b[^>]*>[\s\S]*?<\/sup>/gi, ' ')
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<[^>]+>/g, ' '))
    .replace(/[\u00a0\s]+/g, ' ')
    .replace(/\s+([,.;:!?])/g, '$1')
    .trim();
}
function extractParagraphs(html) {
  const noteStart = html.search(/<h[23][^>]*>\s*(?:Примечания|Примечания редакторов|Комментарии|Ссылки)\b/i);
  if (noteStart >= 0) html = html.slice(0, noteStart);
  const paragraphs = [];
  for (const match of html.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/gi)) {
    const p = cleanParagraph(match[1]);
    if (!p) continue;
    if (/общественное достояние|исключительного авторского права|является переводом/i.test(p)) continue;
    if (/^(?:дата создания|опуб\.?|источник|см\. также|следующая глава|предыдущая глава|профили на тематических|нормативный контроль|эта страница содержит|редакции|править|примечания)/i.test(p)) continue;
    if (/^(?:[IVXLCDM]+|\d+)[.\s]*$/i.test(p)) continue;
    paragraphs.push(p);
  }
  return paragraphs;
}
function romanToNumber(value) {
  if (/^\d+$/.test(value)) return Number(value);
  const map = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 };
  let total = 0;
  const s = value.toUpperCase();
  for (let i = 0; i < s.length; i++) {
    const current = map[s[i]] || 0;
    const next = map[s[i + 1]] || 0;
    total += current < next ? -current : current;
  }
  return total || 9999;
}

async function api(params) {
  const url = new URL(API);

  for (const [key, value] of Object.entries(params)) {
    url.searchParams.set(key, value);
  }

  let lastError;

  for (let attempt = 1; attempt <= 5; attempt++) {
    let response;

    try {
      response = await fetch(url, {
        headers: {
          'User-Agent': USER_AGENT,
          Accept: 'application/json',
        },
        signal: AbortSignal.timeout(25000),
      });
    } catch (error) {
      lastError = error;

      if (attempt === 5) break;

      const waitMs = Math.min(60000, 5000 * 2 ** (attempt - 1));
      console.warn(`Ошибка соединения. Повтор через ${waitMs / 1000} сек.`);
      await sleep(waitMs);
      continue;
    }

    if (response.status === 429 || response.status === 503 || response.status >= 500) {
      const retryAfter = response.headers.get('retry-after');
      let waitMs;

      if (retryAfter) {
        const seconds = Number(retryAfter);

        waitMs = Number.isFinite(seconds)
          ? seconds * 1000
          : Math.max(0, Date.parse(retryAfter) - Date.now());
      } else {
        waitMs = Math.min(60000, 5000 * 2 ** (attempt - 1));
      }

      waitMs = Math.max(5000, waitMs || 0);
      lastError = new Error(`HTTP ${response.status}`);

      console.warn(
        `Wikimedia API: HTTP ${response.status}. Ожидание ${Math.ceil(waitMs / 1000)} сек.`
      );

      if (attempt < 5) {
        await sleep(waitMs + 1000);
      }

      continue;
    }

    if (!response.ok) {
      throw new Error(`Wikisource API HTTP ${response.status}`);
    }

    const data = await response.json();

    if (data.error) {
      throw new Error(data.error.info || data.error.code);
    }

    await sleep(DELAY_MS);
    return data;
  }

  throw new Error(
    `Wikisource API failed: ${lastError?.message || 'unknown error'}`
  );
}

async function parsePage(title) {
  const data = await api({ action: 'parse', page: title, prop: 'text', format: 'json', formatversion: '2' });
  const html = typeof data.parse?.text === 'string' ? data.parse.text : '';
  if (!html) throw new Error(`Нет HTML для страницы: ${title}`);
  return html;
}
async function allPages(prefix) {
  const pages = [];
  let continuation = null;
  do {
    const params = {
      action: 'query', list: 'allpages', apnamespace: '0', apprefix: prefix,
      aplimit: 'max', format: 'json',
    };
    if (continuation) params.apcontinue = continuation;
    const data = await api(params);
    pages.push(...(data.query?.allpages || []).map(x => x.title));
    continuation = data.continue?.apcontinue || null;
  } while (continuation);
  return pages;
}
function chapterSort(title) {
  const part = title.match(/\/Часть\s+([\p{L}\d]+)/iu);
  const chapter = title.match(/\/Глава\s+([IVXLCDM\d]+)/iu);
  return [part ? romanToNumber(part[1]) : 0, chapter ? romanToNumber(chapter[1]) : 0, title];
}
function isChapterTitle(title) {
  return /\/Глава\s+[IVXLCDM\d]+(?:\b|[.\s]|$)/iu.test(title)
    || /\/Часть\s+[IVXLCDM\d]+\s*\/Глава\s+[IVXLCDM\d]+/iu.test(title);
}
async function fetchWork(work) {
  const checkHtml = await parsePage(work.pageRoot);

const rightsText = decodeHtml(
  checkHtml.replace(/<[^>]*>/g, ' ')
).replace(/\s+/g, ' ');

const rightsOk = /общественное\s+достояние\s+в\s+россии/i.test(rightsText);
const contentPage = work.textPage || work.pageRoot;

  let body = '';
  let sourcePages = [];
  if (!work.chapters) {
    const html = contentPage === work.pageRoot ? checkHtml : await parsePage(contentPage);
    sourcePages = [contentPage];
    body = extractParagraphs(html).join('\n\n');
    if (body.length < MIN_CHARS) {
      // A root page may be a table of contents; try chapter subpages automatically.
      const children = await allPages(`${contentPage}/`);
      const chapters = children.filter(isChapterTitle).sort((a, b) => {
        const aa = chapterSort(a); const bb = chapterSort(b);
        return aa[0] - bb[0] || aa[1] - bb[1] || aa[2].localeCompare(bb[2], 'ru');
      });
      if (chapters.length) {
        const chunks = [];
        for (const chapter of chapters) {
          try {
            const chapterHtml = await parsePage(chapter);
            const text = extractParagraphs(chapterHtml).join('\n\n');
            if (text.length > 100) chunks.push(`${chapter.split('/').at(-1)}\n\n${text}`);
          } catch (error) {
            console.warn(`    пропуск главы ${chapter}: ${error.message}`);
          }
        }
        body = chunks.join('\n\n');
        sourcePages = chapters;
      }
    }
  } else {
    // Некоторые произведения целиком размещены на одной странице,
    // другие разбиты на главы. Сначала проверяем страницу целиком.
    const rootText = extractParagraphs(checkHtml).join('\n\n');
    if (rootText.length >= MIN_CHARS) {
      body = rootText;
      sourcePages = [work.pageRoot];
    } else {
      const children = await allPages(`${contentPage}/`);
      const chapters = children.filter(isChapterTitle).sort((a, b) => {
        const aa = chapterSort(a); const bb = chapterSort(b);
        return aa[0] - bb[0] || aa[1] - bb[1] || aa[2].localeCompare(bb[2], 'ru');
      });
      if (!chapters.length) throw new Error('Не найдены страницы глав');
      const chunks = [];
      for (const chapter of chapters) {
        const html = await parsePage(chapter);
        const text = extractParagraphs(html).join('\n\n');
        if (text.length > 100) chunks.push(`${chapter.split('/').at(-1)}\n\n${text}`);
      }
      body = chunks.join('\n\n');
      sourcePages = chapters;
    }
  }

  body = body.replace(/\r/g, '').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  if (!rightsOk) throw new Error('на странице произведения не найдена отметка о public domain в России');
  if (body.length < MIN_CHARS) throw new Error(`слишком короткий или неполный текст: ${body.length} символов`);

  return {
    id: work.id,
    title: work.title,
    authors: [{ name: work.author, birth: work.birth, death: work.death }],
    language: 'ru',
    subjects: ['Русская литература', 'Классическая литература', work.genre],
    bookshelves: ['Русская классика', work.genre],
    issued: String(work.year),
    downloads: 0,
    reason: 'Wikisource: imported from a page marked public domain in Russia',
    charCount: body.length,
    coverUrl: null,
    sourceUrl: `https://ru.wikisource.org/wiki/${encodeURIComponent(work.pageRoot.replaceAll(' ', '_'))}`,
    sourcePages,
    rightsNote: 'На странице Викитеки обнаружена отметка о переходе произведения в общественное достояние в России; конкретная редакция требует проверки источника.',
    text: body,
  };
}

async function main() {
  fs.mkdirSync(TEXTS, { recursive: true });
  const existing = fs.existsSync(BOOKS_FILE) ? JSON.parse(fs.readFileSync(BOOKS_FILE, 'utf8')) : [];
  const byId = new Map(existing.map(book => [book.id, book]));
  let importedThisRun = 0;
  let failed = 0;

  console.log(`Кандидатов: ${WORKS.length}. Загрузка из Викитеки...`);
  for (const [index, work] of WORKS.entries()) {
    const textPath = path.join(TEXTS, `${work.id}.txt`);
    try {
      const book = await fetchWork(work);
      fs.writeFileSync(textPath, `${book.text}\n`, 'utf8');
      const { text, ...metadata } = book;
      byId.set(book.id, metadata);
      importedThisRun++;
      fs.writeFileSync(
  BOOKS_FILE,
  `${JSON.stringify(
    [...byId.values()].sort((a, b) => a.id - b.id),
    null,
    2
  )}\n`,
  'utf8'
);
      console.log(`[${index + 1}/${WORKS.length}] OK ${book.title}: ${text.length} символов; страниц источника: ${book.sourcePages.length}`);
    } catch (error) {
      failed++;
      console.warn(`[${index + 1}/${WORKS.length}] пропуск «${work.title}»: ${error.message}`);
    }
  }

  const output = [...byId.values()].sort((a, b) => a.id - b.id);
  fs.writeFileSync(BOOKS_FILE, `${JSON.stringify(output, null, 2)}\n`, 'utf8');
  console.log('────────────────────────────────────────────');
  console.log(`Успешно обработано сейчас: ${importedThisRun}`);
  console.log(`Пропусков: ${failed}`);
  console.log(`Всего в data/russian-books.json: ${output.length}`);
  console.log(`Тексты: ${TEXTS}`);
  console.log(`Метаданные: ${BOOKS_FILE}`);
  console.log('Проверьте список и источники перед запуском seed.mjs.');
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
