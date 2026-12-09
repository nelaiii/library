
/**
 * Подвал сайта.
 */

import Link from 'next/link';

import styles from './Footer.module.css';

export default function Footer() {
  return (
    <footer className={styles.footer}>
      <div className={`container ${styles.inner}`}>
        <p className={styles.about}>
          <span className={styles.name}>Читальня</span> — классическая литература онлайн.
        </p>

        <nav className={styles.links} aria-label="Навигация в подвале">
          <Link href="/">Каталог</Link>
          <Link href="/shelf">Моя полка</Link>
          <Link href="/about">О проекте</Link>
        </nav>
      </div>
    </footer>
  );
}
