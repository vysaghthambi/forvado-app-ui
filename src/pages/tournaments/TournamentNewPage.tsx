import { Navigate, Link } from 'react-router-dom'
import { useAuth } from '@/hooks/auth/useAuth'
import { CreateTournamentForm } from '@/components/tournaments/CreateTournamentForm'
import styles from './TournamentNewPage.module.scss'

export function TournamentNewPage() {
  const { profile } = useAuth()

  if (profile && profile.role !== 'ADMIN') {
    return <Navigate to="/tournaments" replace />
  }

  return (
    <div className={styles.page}>
      <div className={styles.breadcrumb}>
        <Link to="/tournaments" className={styles.breadcrumbLink}>
          Tournaments
        </Link>
        <span>/</span>
        <span style={{ color: 'var(--text)' }}>Create Tournament</span>
      </div>

      <div>
        <h1 className={styles.title}>Create Tournament</h1>
        <p className={styles.subtitle}>Set up a new tournament in two steps.</p>
      </div>

      <CreateTournamentForm />
    </div>
  )
}
