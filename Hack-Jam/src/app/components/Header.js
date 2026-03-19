'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import styles from '../../styles/Header.module.css';

export default function Header() {
  const [firstName, setFirstName] = useState(null);

  const checkAuth = () => {
    const isLoggedIn = localStorage.getItem('isLoggedIn');
    const name = localStorage.getItem('customerFirstName');
    setFirstName(isLoggedIn && name ? name : null);
  };

  useEffect(() => {
    checkAuth();
    window.addEventListener('authChanged', checkAuth);
    return () => window.removeEventListener('authChanged', checkAuth);
  }, []);

  return (
    <header className={styles.header}>
      <Link href="/" className={styles.logo}>Headless Store</Link>
      <nav className={styles.nav}>
        {firstName ? (
          <Link href="/account" className={styles.navLink}>Hi, {firstName}</Link>
        ) : (
          <Link href="/login" className={styles.navLink}>Login</Link>
        )}
      </nav>
    </header>
  );
}
