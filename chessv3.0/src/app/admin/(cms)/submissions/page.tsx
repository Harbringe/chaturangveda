import { redirect } from 'next/navigation';
import { getAdminSession } from '@/lib/session';
import { listSubmissions } from '@/lib/submissions';
import styles from '../../admin.module.css';

export const dynamic = 'force-dynamic';

const LIMIT = 200;
const TYPE_LABELS = { trial: 'Free Trial', coach: 'Coach' };

function formatTime(utc: string): string {
  return new Date(`${utc.replace(' ', 'T')}Z`).toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short',
  });
}

export default async function SubmissionsPage() {
  if (!(await getAdminSession())) redirect('/admin/login');
  const submissions = await listSubmissions(LIMIT);

  return (
    <div className={styles.adminContentInner}>
      <div className={styles.pageHeader}>
        <h1 className={styles.pageTitle}>Form Submissions</h1>
      </div>
      {submissions.length === 0 ? (
        <p style={{ color: '#718096' }}>No submissions yet. New bookings and coach applications will appear here.</p>
      ) : (
        <>
          <p style={{ color: '#718096', marginBottom: '1rem' }}>Newest first, up to {LIMIT}. Times are in IST.</p>
          <div style={{ overflowX: 'auto' }}>
            <table className={styles.table}>
              <thead>
                <tr><th>Received</th><th>Form</th><th>Details</th><th>Email</th></tr>
              </thead>
              <tbody>
                {submissions.map((s) => (
                  <tr key={s.id}>
                    <td style={{ whiteSpace: 'nowrap', verticalAlign: 'top' }}>{formatTime(s.createdAt)}</td>
                    <td style={{ whiteSpace: 'nowrap', verticalAlign: 'top' }}>{TYPE_LABELS[s.type]}</td>
                    <td style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{s.details}</td>
                    <td style={{ verticalAlign: 'top' }}>
                      <span className={`${styles.badge} ${s.emailed ? styles.badgeGreen : styles.badgeGray}`}>
                        {s.emailed ? 'Sent' : 'Not sent'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
