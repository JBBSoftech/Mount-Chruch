import styles from '../styles/loading.module.css';

export default function DashboardLoading() {
  return (
    <div className={styles.pageContent}>
      <div className={styles.loadingContainer}>
        <div className={styles.spinner} />
        <span className={styles.loadingText}>Loading…</span>
      </div>
    </div>
  );
}
