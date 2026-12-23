import styles from '@/styles/Auth.module.css';
import React from 'react';

export default function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <div className={styles.page}>
      <div className={styles.shell}>
        <aside className={styles.photo}>
          <p>Gifts made by hand, for the people you love.</p>
          <span>Customised to order and delivered across India.</span>
        </aside>
        <div className={styles.card}>{children}</div>
      </div>
    </div>
  );
}
