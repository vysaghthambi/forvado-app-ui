import { Link, useParams } from 'react-router-dom'
import { format } from 'date-fns'
import { Box, CircularProgress } from '@mui/material'
import SettingsIcon from '@mui/icons-material/Settings'
import { useAuth } from '@/hooks/auth/useAuth'
import { useTournament, useTournamentMatches, useTournamentStandings } from '@/hooks/queries/tournaments'
import { FORMAT_LABEL, TOURNAMENT_STATUS_TAG } from '@/lib/labels'
import { StandingsTable } from '@/components/tournaments/StandingsTable'
import { GroupStandingsTabs } from '@/components/tournaments/GroupStandingsTabs'
import { FixturesList } from '@/components/tournaments/FixturesList'
import { RegisteredTeams } from '@/components/tournaments/RegisteredTeams'
import { RegisterTeamButton } from '@/components/tournaments/RegisterTeamButton'
import styles from './TournamentDetailPage.module.scss'

const COMPLETED_STATUSES = new Set(['COMPLETED', 'FULL_TIME', 'EXTRA_TIME_FULL_TIME'])
const LIVE_STATUSES = new Set([
  'FIRST_HALF', 'HALF_TIME', 'SECOND_HALF',
  'EXTRA_TIME_FIRST_HALF', 'EXTRA_TIME_HALF_TIME', 'EXTRA_TIME_SECOND_HALF',
  'PENALTY_SHOOTOUT',
])

export function TournamentDetailPage() {
  const { id } = useParams<{ id: string }>()
  const { profile } = useAuth()
  const { data: tournament, isPending: tournamentPending } = useTournament(id)
  const { data: matches, isPending: matchesPending } = useTournamentMatches(id)
  const { data: standings } = useTournamentStandings(id)

  if (tournamentPending || matchesPending || !tournament || !matches) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
        <CircularProgress size={24} />
      </Box>
    )
  }

  const canManage = profile?.role === 'ADMIN' || tournament.coordinators.some((c) => c.user.id === profile?.id)
  const showStandings = tournament.format === 'LEAGUE' || tournament.format === 'GROUP_KNOCKOUT'

  const played = matches.filter((m) => COMPLETED_STATUSES.has(m.status) || LIVE_STATUSES.has(m.status)).length
  const remaining = matches.filter((m) => m.status === 'SCHEDULED').length
  const goals = matches.reduce((s, m) => s + m.homeScore + m.awayScore, 0)
  const teamCount = tournament.teams.length

  const liveMatches = matches.filter((m) => LIVE_STATUSES.has(m.status))
  const doneMatches = matches.filter((m) => COMPLETED_STATUSES.has(m.status)).slice(-4)
  const recentMatches = [...liveMatches, ...doneMatches].slice(0, 5)

  const initials = tournament.name.split(' ').slice(0, 2).map((w) => w[0]).join('').toUpperCase()
  const dateRange = `${format(new Date(tournament.startDate), 'MMM d')} – ${format(new Date(tournament.endDate), 'MMM d, yyyy')}`
  const tag = TOURNAMENT_STATUS_TAG[tournament.status]

  const registeredTeamIds = tournament.teams.map((t) => t.teamId)
  const canRegisterTeam = tournament.status === 'UPCOMING' || profile?.role === 'ADMIN'

  return (
    <div className={styles.page}>
      <div className={styles.breadcrumb}>
        <Link to="/tournaments" className={styles.breadcrumbLink}>
          Tournaments
        </Link>
        <span>/</span>
        <span style={{ color: 'var(--text)' }}>{tournament.name}</span>
      </div>

      <div className={styles.hero}>
        <div className={styles.heroTop}>
          <div className={styles.heroBadge}>{initials}</div>

          <div className={styles.heroInfo}>
            <div className={styles.heroTitleRow}>
              <h1 className={styles.heroTitle}>{tournament.name}</h1>
              {tag && (
                <span className={styles.tag} style={{ color: tag.color, background: tag.bg }}>
                  {tag.label}
                </span>
              )}
              {!tournament.isPublished && tournament.status !== 'DRAFT' && (
                <span className={styles.tag} style={{ color: 'var(--orange)', background: 'var(--orange-dim)', border: '1px solid var(--orange)' }}>
                  Unpublished
                </span>
              )}
            </div>
            <div className={styles.heroMeta}>
              {FORMAT_LABEL[tournament.format] ?? tournament.format}
              {tournament.venue ? ` · ${tournament.venue}` : ''}
              {` · ${dateRange}`}
            </div>
            <div className={styles.metaTags}>
              <span className={styles.metaTag} style={{ color: 'var(--blue)', background: 'var(--blue-dim)' }}>{teamCount} Teams</span>
              <span className={styles.metaTag} style={{ color: 'var(--green)', background: 'var(--green-dim)' }}>{tournament.matchTime} min</span>
              <span className={styles.metaTag} style={{ color: 'var(--muted-clr)', background: 'rgba(94,98,128,.12)' }}>{tournament.playingMembers} players</span>
              <span className={styles.metaTag} style={{ color: 'var(--muted-clr)', background: 'rgba(94,98,128,.12)' }}>{tournament.maxSubstitutes} subs</span>
            </div>
          </div>

          <div className={styles.heroActions}>
            {canManage && (
              <Link to={`/tournaments/${tournament.id}/manage`} className={styles.heroActionBtn}>
                <SettingsIcon sx={{ fontSize: 14 }} /> Manage
              </Link>
            )}
            <Link to={`/tournaments/${tournament.id}/fixtures`} className={styles.heroActionBtn}>
              All Fixtures →
            </Link>
          </div>
        </div>

        <div className={styles.statStrip}>
          {[{ v: played, l: 'Played' }, { v: remaining, l: 'Remaining' }, { v: goals, l: 'Goals' }, { v: teamCount, l: 'Teams' }].map(({ v, l }) => (
            <div key={l} className={styles.statCell}>
              <div className={styles.statValue}>{v}</div>
              <div className={styles.statLabel}>{l}</div>
            </div>
          ))}
        </div>
      </div>

      {showStandings && standings && (
        <>
          {standings.type === 'league' && <StandingsTable rows={standings.rows} title="Standings" />}
          {standings.type === 'group' && <GroupStandingsTabs groups={standings.groups} />}
        </>
      )}

      <div className={styles.card}>
        <div className={styles.cardHead}>
          <span className={styles.cardHeadTitle}>Registered Teams</span>
          {canRegisterTeam && <RegisterTeamButton tournamentId={tournament.id} registeredTeamIds={registeredTeamIds} />}
        </div>
        <div className={styles.cardBody}>
          <RegisteredTeams teams={tournament.teams} />
        </div>
      </div>

      <div className={styles.card}>
        <div className={styles.cardHead}>
          <span className={styles.cardHeadTitle}>Recent Matches</span>
          <Link to={`/tournaments/${tournament.id}/fixtures`} className={styles.cardHeadAside}>
            All Fixtures →
          </Link>
        </div>
        {recentMatches.length === 0 ? (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, padding: '28px 20px', textAlign: 'center' }}>
            <span style={{ fontSize: 24, opacity: 0.35 }}>📅</span>
            <span style={{ fontSize: 11, color: 'var(--text2)' }}>No matches played yet.</span>
          </div>
        ) : (
          <FixturesList
            matches={recentMatches}
            tournamentId={tournament.id}
            showGroup={tournament.format === 'GROUP_KNOCKOUT'}
            noGroup
            naked
          />
        )}
      </div>
    </div>
  )
}
