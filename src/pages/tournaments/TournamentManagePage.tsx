import { Link, Navigate, useParams } from 'react-router-dom'
import { Box, CircularProgress } from '@mui/material'
import { useAuth } from '@/hooks/auth/useAuth'
import { useTournament } from '@/hooks/queries/tournaments'
import { TournamentAdminPanel } from '@/components/tournaments/TournamentAdminPanel'
import styles from './TournamentManagePage.module.scss'

export function TournamentManagePage() {
  const { id } = useParams<{ id: string }>()
  const { profile } = useAuth()
  const { data: tournament, isPending } = useTournament(id)

  if (isPending || !tournament) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
        <CircularProgress size={24} />
      </Box>
    )
  }

  const canManage = profile?.role === 'ADMIN' || tournament.coordinators.some((c) => c.user.id === profile?.id)
  if (!canManage) return <Navigate to={`/tournaments/${id}`} replace />

  return (
    <div className={styles.page}>
      <div className={styles.breadcrumb}>
        <Link to="/tournaments" className={styles.breadcrumbLink}>
          Tournaments
        </Link>
        <span>/</span>
        <Link to={`/tournaments/${id}`} className={styles.breadcrumbLink}>
          {tournament.name}
        </Link>
        <span>/</span>
        <span style={{ color: 'var(--text)' }}>Manage</span>
      </div>

      <div>
        <h1 className={styles.title}>Manage Tournament</h1>
        <p className={styles.subtitle}>{tournament.name} — update status, groups and team assignments.</p>
      </div>

      <TournamentAdminPanel tournamentId={tournament.id} isAdmin={profile?.role === 'ADMIN'} />
    </div>
  )
}
