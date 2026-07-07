import { Link, useParams } from 'react-router-dom'
import { Box, CircularProgress } from '@mui/material'
import { useAuth } from '@/hooks/auth/useAuth'
import { useTournament, useTournamentMatches } from '@/hooks/queries/tournaments'
import { FixturesList } from '@/components/tournaments/FixturesList'
import { CreateFixtureDialog } from '@/components/tournaments/CreateFixtureDialog'
import styles from './TournamentFixturesPage.module.scss'

const CREATABLE_STATUSES = ['DRAFT', 'UPCOMING', 'ONGOING']

export function TournamentFixturesPage() {
  const { id } = useParams<{ id: string }>()
  const { profile } = useAuth()
  const { data: tournament, isPending: tournamentPending } = useTournament(id)
  const { data: matches, isPending: matchesPending } = useTournamentMatches(id)

  if (tournamentPending || matchesPending || !tournament || !matches) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
        <CircularProgress size={24} />
      </Box>
    )
  }

  const canManage =
    profile?.role === 'ADMIN' || tournament.coordinators.some((c) => c.user.id === profile?.id)
  const canCreateFixture = canManage && CREATABLE_STATUSES.includes(tournament.status)
  const takenBracketSlots = matches
    .filter((m) => m.bracketRoundSize === tournament.knockoutRoundSize && m.bracketRoundSize !== null)
    .map((m) => m.bracketSlot!)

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
        <span style={{ color: 'var(--text)' }}>Fixtures</span>
      </div>

      <div className={styles.headRow}>
        <div>
          <h1 className={styles.title}>All Fixtures</h1>
          <p className={styles.subtitle}>
            {tournament.name} · {matches.length} match{matches.length !== 1 ? 'es' : ''}
          </p>
        </div>

        {canCreateFixture && (
          <CreateFixtureDialog
            tournamentId={tournament.id}
            format={tournament.format}
            teams={tournament.teams}
            groups={tournament.groups}
            matchCount={matches.length}
            matchTime={tournament.matchTime}
            playingMembers={tournament.playingMembers}
            maxSubstitutes={tournament.maxSubstitutes}
            venue={tournament.venue ?? ''}
            knockoutRoundSize={tournament.knockoutRoundSize}
            takenBracketSlots={takenBracketSlots}
          />
        )}
      </div>

      <FixturesList
        matches={matches}
        tournamentId={tournament.id}
        showGroup={tournament.format === 'GROUP_KNOCKOUT'}
        canManage={canManage}
      />
    </div>
  )
}
