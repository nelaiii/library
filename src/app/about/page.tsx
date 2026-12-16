import type { Metadata } from 'next';
import Link from 'next/link';

import { getBookStats } from '../_data/library';
import styles from './about.module.css';

export const metadata: Metadata = {
  title: 'О проекте',
  description:
    'Читальня — электронная библиотека книг: источники данных, как работает семантический поиск, технологический стек.',
};

/** «33 000» — детерминированно. */
function formatCount(value: number): string {
  return value.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}

export default function AboutPage() {
  const stats = getBookStats();
  const hasData = stats.total > 0;

  return (
    <div className={`container ${styles.page}`}>
      <header className={styles.header}>
        <h1 className={styles.title}>О проекте «Читальня»</h1>
        <p className={styles.lead}>
          «Читальня» — электронная библиотека книг.
          Здесь можно находить произведения по названию и автору, читать
  книги онлайн, сохранять прогресс и открывать похожие произведения.
        </p>
      </header>

      {hasData ? (
        <section className={styles.stats} aria-label="Статистика каталога">
          <div className={styles.statCard}>
            <span className={styles.statValue}>{formatCount(stats.total)}</span>
            <span className={styles.statLabel}>книг в каталоге</span>
          </div>
          <div className={styles.statCard}>
            <span className={styles.statValue}>{formatCount(stats.ru)}</span>
            <span className={styles.statLabel}>на русском</span>
          </div>
          <div className={styles.statCard}>
            <span className={styles.statValue}>{formatCount(stats.en)}</span>
            <span className={styles.statLabel}>на английском</span>
          </div>
          <div className={styles.statCard}>
            <span className={styles.statValue}>{formatCount(stats.pages)}</span>
            <span className={styles.statLabel}>страниц текста</span>
          </div>
          <div className={styles.statCard}>
            <span className={styles.statValue}>{formatCount(stats.genres)}</span>
            <span className={styles.statLabel}>жанров</span>
          </div>
        </section>
      ) : null}

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Что здесь можно делать</h2>
        <ul className={styles.list}>
          <li>
            листать <Link href="/">каталог</Link>: поиск по названию и автору, фильтры
            по языку и жанру, сортировка по популярности;
          </li>
          <li>
            искать книги <strong>по смыслу</strong>: опишите тему или настроение —
            ИИ подберёт подходящие книги;
          </li>
          <li>
            читать в удобной <strong>читалке</strong>: настройте размер шрифта,
            интерлиньяж и тему, позиция сохраняется автоматически;
          </li>
          <li>
            собирать <Link href="/shelf">личную полку</Link>: закладки и прогресс
            чтения привязаны к вашему браузеру.
          </li>
        </ul>
      </section>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Источники данных</h2>
        <p>
          Основная часть каталога и метаданных загружается из{' '}
          <a href="https://www.gutenberg.org" rel="noopener noreferrer" target="_blank">
            Project Gutenberg
          </a>. Для получения метаданных используется{' '}
          <a
            href="https://www.gutenberg.org/ebooks/offline_catalogs"
            rel="noopener noreferrer"
            target="_blank"
          >
            официальный каталог Project Gutenberg
          </a>, а для полных текстов —{' '}
          <a href="https://aleph.gutenberg.org" rel="noopener noreferrer" target="_blank">
            зеркало aleph.gutenberg.org
          </a>.
        </p>
        <p>
          В каталоге также есть 29 дополнительных русскоязычных произведений из{' '}
          <a href="https://ru.wikisource.org" rel="noopener noreferrer" target="_blank">
            Викитеки
          </a>. Для них в данных сохранены ссылки на исходные страницы и примечания
          о правах. Статус конкретного произведения и издания необходимо проверять
          по первоисточнику и с учётом страны распространения.
        </p>
      </section>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Как работает ИИ-поиск</h2>
        <p>
          Для каждой книги считается <strong>эмбеддинг</strong> — числовой вектор
          смысла — моделью{' '}
          <a
            href="https://huggingface.co/intfloat/multilingual-e5-small"
            rel="noopener noreferrer"
            target="_blank"
          >
            multilingual-e5-small
          </a>
          . Векторы предвычисляются заранее и хранятся в базе (384 измерения),
          поэтому поиск «похожих книг» по косинусной близости работает быстро.
        </p>
        <p>Внутри так:</p>
        <ol className={styles.list}>
          <li>
            текст книги (название, авторы, жанры, предметные рубрики и фрагмент
            аннотации) превращается в вектор отдельным Python-сервисом
            (FastAPI + sentence-transformers);
          </li>
          <li>
            запрос читателя тоже превращается в вектор, и мы считаем{' '}
            <strong>косинусную близость</strong> между запросом и каждой книгой;
          </li>
          <li>самые близкие по смыслу книги показываем первыми.</li>
        </ol>
        <p>
          Если ИИ-сервис недоступен, приложение <strong>не падает</strong>: поиск и
          рекомендации продолжают работать на заглушке (детерминированный
          bag-of-words по хэшам слов) с пометкой «без модели», а интерфейс
          показывает жёлтый баннер.
        </p>
      </section>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Технологии</h2>
        <ul className={styles.techList}>
          <li>
            <strong>Frontend:</strong> Next.js 15 (App Router), React 19,
            TypeScript strict, чистый CSS (CSS-модули и дизайн-токены), PWA
            (service worker: офлайн-кэш оболочки и прочитанных страниц);
          </li>
          <li>
            <strong>Backend:</strong> API-роуты Next.js, SQLite (встроенный
            node:sqlite), анонимные закладки и прогресс по cookie-токену;
          </li>
          <li>
            <strong>ИИ:</strong> Python-микросервис на FastAPI,
            sentence-transformers, модель multilingual-e5-small, косинусная
            близость, graceful degradation;
          </li>
          <li>
            <strong>Инфраструктура:</strong> Docker + Nginx, данные Project
            Gutenberg и Викитеки.
          </li>
        </ul>
      </section>
    </div>
  );
}
