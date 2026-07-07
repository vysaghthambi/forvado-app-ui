import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { Box, CircularProgress } from '@mui/material'
import ArrowForwardIcon from '@mui/icons-material/ArrowForward'
import { format, isToday, isTomorrow } from 'date-fns'
import { useAuth } from '@/hooks/auth/useAuth'
import { useTournaments } from '@/hooks/queries/tournaments'
import { useUpcomingMatches } from '@/hooks/queries/matches'
import { LiveMatchesWidget } from '@/components/matches/LiveMatchesWidget'
import { FORMAT_LABEL, TOURNAMENT_STATUS_TAG } from '@/lib/labels'
import styles from './DashboardPage.module.scss'

function getGreeting() {
  const h = new Date().getHours()
  if (h < 12) return 'Good morning'
  if (h < 17) return 'Good afternoon'
  return 'Good evening'
}

function fixtureDateLabel(date: Date) {
  if (isToday(date)) return `Today · ${format(date, 'h:mm a')}`
  if (isTomorrow(date)) return `Tomorrow · ${format(date, 'h:mm a')}`
  return format(date, 'MMM d · h:mm a')
}

export function DashboardPage() {
  const { profile } = useAuth()
  const { data: allTournaments, isLoading: tournamentsLoading } = useTournaments()
  const { data: upcomingMatches, isLoading: matchesLoading } = useUpcomingMatches()

  const tournaments = useMemo(() => {
    return (allTournaments ?? [])
      .filter((t) => t.status === 'ONGOING' || t.status === 'UPCOMING')
      .sort((a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime())
      .slice(0, 8)
  }, [allTournaments])

  const greeting = getGreeting()
  const firstName = profile?.displayName.split(' ')[0] ?? ''

  return (
    <div className={styles.page}>
      <div>
        <h1 className={styles.headTitle}>Dashboard</h1>
        <p className={styles.headSub}>
          {greeting}, {firstName} — here's what's happening today.
        </p>
      </div>

      <div className={styles.grid}>
        {/* LEFT — Active Tournaments card */}
        <div className={styles.card}>
          <div className={styles.cardHeader}>
            <span className={styles.cardTitle}>Active Tournaments</span>
            <Link to="/tournaments" className={styles.viewAllLink}>
              View All →
            </Link>
          </div>

          {tournamentsLoading ? (
            <Box className={styles.loadingBox}>
              <CircularProgress size={24} />
            </Box>
          ) : tournaments.length === 0 ? (
            <div className={styles.emptyState}>
              <span className={styles.emptyIcon}>🏆</span>
              <span className={styles.emptyText}>No active tournaments.</span>
            </div>
          ) : (
            tournaments.map((t, i) => {
              const tag = TOURNAMENT_STATUS_TAG[t.status]
              return (
                <Link key={t.id} to={`/tournaments/${t.id}`} className={styles.row}>
                  <div className={`${styles.rowInner} ${i === tournaments.length - 1 ? styles.rowInnerLast : ''}`}>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div className={styles.tournamentName}>{t.name}</div>
                      <div className={styles.tournamentMeta}>
                        {FORMAT_LABEL[t.format] ?? t.format} · {t._count.teams} team
                        {t._count.teams !== 1 ? 's' : ''}
                      </div>
                    </div>
                    {tag && (
                      <span className={styles.statusTag} style={{ color: tag.color, background: tag.bg }}>
                        {tag.label}
                      </span>
                    )}
                  </div>
                </Link>
              )
            })
          )}
        </div>

        {/* RIGHT — Live Matches + Upcoming Fixtures */}
        <div className={styles.rightCol}>
          <LiveMatchesWidget />

          {matchesLoading ? (
            <div className={styles.card}>
              <Box className={styles.loadingBox}>
                <CircularProgress size={24} />
              </Box>
            </div>
          ) : (
            upcomingMatches && upcomingMatches.length > 0 && (
              <div className={styles.card}>
                <div className={styles.cardHeader}>
                  <span className={styles.cardTitle}>Upcoming Fixtures</span>
                  <Link to="/tournaments" className={styles.viewAllLinkPlain}>
                    View all <ArrowForwardIcon sx={{ fontSize: 12 }} />
                  </Link>
                </div>

                <div>
                  {upcomingMatches.map((m, i) => (
                    <Link key={m.id} to={`/matches/${m.id}`} className={styles.row}>
                      <div
                        className={`${styles.rowInner} ${i === upcomingMatches.length - 1 ? styles.rowInnerLast : ''}`}
                        style={{ display: 'block' }}
                      >
                        <div className={styles.matchDate}>{fixtureDateLabel(new Date(m.scheduledAt))}</div>
                        <div className={styles.matchTeams}>
                          {m.homeTeam.name} <span className={styles.matchVs}>vs</span> {m.awayTeam.name}
                        </div>
                        <div className={styles.matchTournament}>{m.tournament.name}</div>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            )
          )}
        </div>
      </div>
    </div>
  )
}
