import { Link } from 'react-router-dom'
import { Alert, Box, CircularProgress, Typography } from '@mui/material'
import { useTournaments } from '@/hooks/queries/tournaments'
import { FORMAT_LABEL, TOURNAMENT_STATUS_TAG } from '@/lib/labels'
import styles from './CoordinatorPage.module.scss'

/**
 * NOTE — data gap: the original Next.js page queried
 * `prisma.tournamentCoordinator.findMany({ where: { userId: user.id } })` to
 * show only tournaments the current admin is assigned to coordinate. The
 * ported backend does not expose a "my coordinator assignments" endpoint —
 * `GET /api/tournaments/:id/coordinators` is per-tournament (would require
 * an N+1 fan-out with no way to filter "assigned to me" first), and
 * `GET /api/tournaments` returns every tournament visible to an admin, not
 * just the ones they coordinate.
 *
 * Rather than inventing a new backend route (out of scope here), this page
 * falls back to listing all tournaments visible to the admin, clearly
 * labelled as an approximation, until a dedicated endpoint exists.
 */
export function CoordinatorPage() {
  const { data: tournaments, isLoading } = useTournaments()

  const sorted = [...(tournaments ?? [])].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  )

  return (
    <div className={styles.page}>
      <div>
        <h1 className={styles.headTitle}>Coordinator Panel</h1>
        <p className={styles.sub}>Tournaments you help coordinate.</p>
      </div>

      <Alert severity="info">
        A dedicated "my coordinator assignments" endpoint isn't available on the backend yet, so this page shows
        all tournaments visible to admins instead of only the ones you're assigned to coordinate.
      </Alert>

      {isLoading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
          <CircularProgress size={24} />
        </Box>
      ) : sorted.length === 0 ? (
        <div className={styles.empty}>
          <Typography color="text.secondary" fontSize={14}>
            No tournaments found.
          </Typography>
        </div>
      ) : (
        <div className={styles.grid}>
          {sorted.map((t) => {
            const tag = TOURNAMENT_STATUS_TAG[t.status]
            return (
              <Link key={t.id} to={`/tournaments/${t.id}`} className={styles.card}>
                <div className={styles.cardTop}>
                  <span className={styles.cardName}>{t.name}</span>
                  {tag && (
                    <span className={styles.statusTag} style={{ color: tag.color, background: tag.bg }}>
                      {tag.label}
                    </span>
                  )}
                </div>
                <div className={styles.meta}>
                  <span>{FORMAT_LABEL[t.format] ?? t.format}</span>
                  <span>
                    {t._count.teams} team{t._count.teams !== 1 ? 's' : ''}
                  </span>
                  <span>
                    {t._count.matches} match{t._count.matches !== 1 ? 'es' : ''}
                  </span>
                </div>
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}
