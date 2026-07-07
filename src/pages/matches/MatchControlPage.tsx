import { useParams, Link, Navigate } from 'react-router-dom'
import { Box, Button, CircularProgress } from '@mui/material'
import VisibilityIcon from '@mui/icons-material/Visibility'
import {
  useMatch,
  useMatchEvents,
  useMatchLineup,
  useMatchPenalties,
  useCanManageMatch,
} from '@/hooks/queries/matches'
import { MatchScoreHero, type MatchWithTeams } from '@/components/matches/MatchScoreHero'
import { PhaseControl } from '@/components/matches/PhaseControl'
import { EventLogger } from '@/components/matches/EventLogger'
import { LineupPanel } from '@/components/matches/LineupPanel'
import { MatchTimeline } from '@/components/matches/MatchTimeline'
import { PenaltyTracker } from '@/components/matches/PenaltyTracker'
import { PlayerOfMatchCard } from '@/components/matches/PlayerOfMatchCard'
import styles from './MatchControlPage.module.scss'

export function MatchControlPage() {
  const { id } = useParams<{ id: string }>()
  const { data: match, isLoading, isError } = useMatch(id)
  const { data: events = [] } = useMatchEvents(id)
  const { data: lineups = [] } = useMatchLineup(id)
  const { data: penalties = [] } = useMatchPenalties(id)
  const { canManage, isLoading: canManageLoading } = useCanManageMatch(match?.tournamentId)

  if (isLoading || canManageLoading) {
    return (
      <Box className={styles.loading}>
        <CircularProgress />
      </Box>
    )
  }

  if (isError || !match) {
    return (
      <div className={styles.page}>
        <p>Match not found.</p>
        <Link to="/tournaments" className={styles.breadcrumbLink}>
          ← Back to Tournaments
        </Link>
      </div>
    )
  }

  if (!canManage) {
    return <Navigate to={`/matches/${id}`} replace />
  }

  if (!match.homeTeam || !match.awayTeam) {
    return <Navigate to={`/matches/${id}`} replace />
  }

  const matchWithTeams = match as MatchWithTeams
  const isPSO = match.status === 'PENALTY_SHOOTOUT' || penalties.length > 0

  const players = lineups.map((l) => ({
    id: l.userId,
    displayName: l.user.displayName,
    jerseyNumber: l.jerseyNumber,
    teamId: l.teamId,
    position: l.position,
  }))

  const homeExistingLineup = lineups.filter((l) => l.teamId === match.homeTeam!.id)
  const awayExistingLineup = lineups.filter((l) => l.teamId === match.awayTeam!.id)

  const playerOfMatch = match.playerOfMatchId ? lineups.find((l) => l.userId === match.playerOfMatchId) : undefined

  return (
    <div className={styles.page}>
      <div className={styles.breadcrumb}>
        <Link to="/tournaments" className={styles.breadcrumbLink}>
          Tournaments
        </Link>
        <span className={styles.breadcrumbSep}>/</span>
        <Link to={`/tournaments/${match.tournamentId}`} className={styles.breadcrumbLink}>
          {match.tournament.name}
        </Link>
        <span className={styles.breadcrumbSep}>/</span>
        <Link to={`/matches/${id}`} className={styles.breadcrumbLink}>
          {match.homeTeam.name} vs {match.awayTeam.name}
        </Link>
        <span className={styles.breadcrumbSep}>/</span>
        <span className={styles.breadcrumbCurrent}>Control</span>
      </div>

      <div className={styles.headRow}>
        <div>
          <div className={styles.headTitle}>Control Panel</div>
          <div className={styles.headSub}>
            {match.tournament.name}
            {match.round ? ` · ${match.round}` : ''}
          </div>
        </div>
        <Button component={Link} to={`/matches/${id}`} variant="outlined" startIcon={<VisibilityIcon />} size="small">
          View Match
        </Button>
      </div>

      <MatchScoreHero match={matchWithTeams} compact />

      <PhaseControl matchId={match.id} tournamentId={match.tournamentId} status={match.status} />

      {isPSO && (
        <PenaltyTracker
          matchId={match.id}
          tournamentId={match.tournamentId}
          status={match.status}
          homeTeam={match.homeTeam}
          awayTeam={match.awayTeam}
          players={players}
          kicks={penalties}
          canEdit
        />
      )}

      <EventLogger
        matchId={match.id}
        tournamentId={match.tournamentId}
        status={match.status}
        homeTeam={match.homeTeam}
        awayTeam={match.awayTeam}
        players={players}
        matchTime={match.matchTime}
        firstHalfStartedAt={match.firstHalfStartedAt}
        secondHalfStartedAt={match.secondHalfStartedAt}
        etFirstHalfStartedAt={match.etFirstHalfStartedAt}
        etSecondHalfStartedAt={match.etSecondHalfStartedAt}
      />

      <div className={styles.card}>
        <div className={styles.cardHeader}>
          <span className={styles.cardHeaderTitle}>Event Log</span>
        </div>
        <div className={styles.cardBody}>
          <MatchTimeline
            matchId={match.id}
            tournamentId={match.tournamentId}
            homeTeamId={match.homeTeam.id}
            events={events}
            canEdit
            canDelete
            homeTeam={match.homeTeam}
            awayTeam={match.awayTeam}
            players={players}
          />
        </div>
      </div>

      {match.status === 'COMPLETED' && (
        <PlayerOfMatchCard
          matchId={match.id}
          tournamentId={match.tournamentId}
          currentPlayerId={match.playerOfMatchId}
          currentPlayerName={playerOfMatch?.user.displayName}
          players={players}
          homeTeam={match.homeTeam}
          awayTeam={match.awayTeam}
          editable
        />
      )}

      <div className={styles.lineupGrid}>
        <LineupPanel
          matchId={match.id}
          tournamentId={match.tournamentId}
          teamId={match.homeTeam.id}
          teamName={match.homeTeam.name}
          playingMembers={match.playingMembers}
          maxSubstitutes={match.maxSubstitutes}
          disabled={match.status !== 'SCHEDULED'}
          existingLineup={homeExistingLineup}
        />
        <LineupPanel
          matchId={match.id}
          tournamentId={match.tournamentId}
          teamId={match.awayTeam.id}
          teamName={match.awayTeam.name}
          playingMembers={match.playingMembers}
          maxSubstitutes={match.maxSubstitutes}
          disabled={match.status !== 'SCHEDULED'}
          existingLineup={awayExistingLineup}
        />
      </div>

      <div className={styles.footer}>
        <Button component={Link} to={`/matches/${id}`} variant="outlined" size="small">
          ← Back to Match
        </Button>
      </div>
    </div>
  )
}
