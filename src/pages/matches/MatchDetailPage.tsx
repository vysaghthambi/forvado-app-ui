import { useParams, Link } from 'react-router-dom'
import { Box, CircularProgress } from '@mui/material'
import { format } from 'date-fns'
import {
  useMatch,
  useMatchEvents,
  useMatchLineup,
  useMatchPenalties,
  useCanManageMatch,
  type MatchEvent,
  type MatchLineupEntry,
  type Position,
} from '@/hooks/queries/matches'
import { MatchScoreHero, type MatchWithTeams } from '@/components/matches/MatchScoreHero'
import { PlayerOfMatchCard } from '@/components/matches/PlayerOfMatchCard'
import { PenaltyTracker } from '@/components/matches/PenaltyTracker'
import styles from './MatchDetailPage.module.scss'

const POSITION_ORDER: Position[] = ['GK', 'DEF', 'MID', 'FWD']

function sortPlayers(players: MatchLineupEntry[]) {
  return [...players].sort((a, b) => {
    const pi = POSITION_ORDER.indexOf(a.position) - POSITION_ORDER.indexOf(b.position)
    return pi !== 0 ? pi : a.jerseyNumber - b.jerseyNumber
  })
}

function getPlayerStats(userId: string, events: MatchEvent[]) {
  let goals = 0
  let ownGoals = 0
  let assists = 0
  let yellowCards = 0
  let redCard = false
  let subbedOff: number | null = null
  let subbedOn: number | null = null

  for (const e of events) {
    if (e.primaryUser?.id === userId) {
      if (e.type === 'GOAL' || e.type === 'EXTRA_TIME_GOAL') goals++
      if (e.type === 'OWN_GOAL') ownGoals++
      if (e.type === 'YELLOW_CARD' || e.type === 'SECOND_YELLOW') yellowCards++
      if (e.type === 'RED_CARD' || e.type === 'SECOND_YELLOW') redCard = true
      if (e.type === 'SUBSTITUTION') subbedOff = e.minute
    }
    if (e.secondaryUser?.id === userId) {
      if (e.type === 'GOAL' || e.type === 'EXTRA_TIME_GOAL') assists++
      if (e.type === 'SUBSTITUTION') subbedOn = e.minute
    }
  }
  return { goals, ownGoals, assists, yellowCards, redCard, subbedOff, subbedOn }
}

function PlayerStatCell({ userId, events }: { userId: string; events: MatchEvent[] }) {
  const s = getPlayerStats(userId, events)
  const parts: React.ReactNode[] = []
  if (s.goals > 0) parts.push(<span key="g" className={styles.statGoal}>{'⚽'.repeat(Math.min(s.goals, 3))}</span>)
  if (s.ownGoals > 0) parts.push(<span key="og" className={styles.statOwnGoal}>⚽(OG)</span>)
  if (s.assists > 0) parts.push(<span key="a" className={styles.statAssist}>A</span>)
  if (s.yellowCards > 0) parts.push(<span key="y" className={styles.statCard}>{'🟨'.repeat(Math.min(s.yellowCards, 2))}</span>)
  if (s.redCard) parts.push(<span key="r" className={styles.statCard}>🟥</span>)
  if (s.subbedOff !== null) parts.push(<span key="so" className={styles.statSubOff}>↔ {s.subbedOff}&apos;</span>)
  if (s.subbedOn !== null) parts.push(<span key="si" className={styles.statSubOn}>↔ {s.subbedOn}&apos;</span>)
  if (parts.length === 0) return <span className={styles.statNone}>—</span>
  return <div className={styles.statCell}>{parts}</div>
}

function LineupTable({ players, teamDotColor, events }: { players: MatchLineupEntry[]; teamDotColor: string; events: MatchEvent[] }) {
  if (players.length === 0) return null
  return (
    <table className={styles.table}>
      <thead>
        <tr>
          <th className={`${styles.th} ${styles.thNum}`}>#</th>
          <th className={styles.th}>Player</th>
          <th className={styles.th}>Pos</th>
          <th className={`${styles.th} ${styles.thCenter}`}>Stats</th>
        </tr>
      </thead>
      <tbody>
        {players.map((p) => (
          <tr key={p.id}>
            <td className={`${styles.td} ${styles.tdMuted}`}>{p.jerseyNumber}</td>
            <td className={styles.td}>
              <div className={styles.playerCell}>
                <div className={styles.playerDot} style={{ background: teamDotColor }} />
                {p.user.displayName}
              </div>
            </td>
            <td className={`${styles.td} ${styles.tdMuted}`}>{p.position}</td>
            <td className={`${styles.td} ${styles.tdCenter}`}>
              <PlayerStatCell userId={p.userId} events={events} />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

export function MatchDetailPage() {
  const { id } = useParams<{ id: string }>()
  const { data: match, isLoading, isError } = useMatch(id)
  const { data: events = [] } = useMatchEvents(id)
  const { data: lineups = [] } = useMatchLineup(id)
  const { data: penalties = [] } = useMatchPenalties(id)
  const { canManage } = useCanManageMatch(match?.tournamentId)

  if (isLoading) {
    return (
      <Box className={styles.loading}>
        <CircularProgress />
      </Box>
    )
  }

  if (isError || !match) {
    return (
      <div className={styles.notFound}>
        <p>Match not found.</p>
        <Link to="/tournaments" className={styles.footerLink}>
          ← Back to Tournaments
        </Link>
      </div>
    )
  }

  if (!match.homeTeam || !match.awayTeam) {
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
          <span className={styles.breadcrumbCurrent}>
            {match.round ?? 'Knockout'} · Match #{match.matchOrder}
          </span>
        </div>
        <div className={styles.placeholder}>
          <div className={styles.placeholderIcon}>🏆</div>
          <div className={styles.placeholderTitle}>
            {match.round ?? 'Knockout'} — Match #{match.matchOrder}
          </div>
          <div className={styles.placeholderMeta}>
            {match.homeTeam ? match.homeTeam.name : 'TBD'} vs {match.awayTeam ? match.awayTeam.name : 'TBD'}
          </div>
          <div className={styles.placeholderNote}>This match will be scheduled once both teams are decided.</div>
        </div>
      </div>
    )
  }

  const matchWithTeams = match as MatchWithTeams
  const homeLineups = sortPlayers(lineups.filter((l) => l.teamId === match.homeTeamId && !l.isSubstitute))
  const homeSubs = sortPlayers(lineups.filter((l) => l.teamId === match.homeTeamId && l.isSubstitute))
  const awayLineups = sortPlayers(lineups.filter((l) => l.teamId === match.awayTeamId && !l.isSubstitute))
  const awaySubs = sortPlayers(lineups.filter((l) => l.teamId === match.awayTeamId && l.isSubstitute))
  const hasLineups = lineups.length > 0
  const hasPenalties = match.status === 'PENALTY_SHOOTOUT' || penalties.length > 0

  const playerOfMatch = match.playerOfMatchId ? lineups.find((l) => l.userId === match.playerOfMatchId) : undefined

  const penaltyPlayers = lineups.map((l) => ({
    id: l.userId,
    displayName: l.user.displayName,
    jerseyNumber: l.jerseyNumber,
    teamId: l.teamId,
  }))

  const homeFg = '#7ab4ff'
  const awayFg = '#2ddb7f'

  return (
    <div className={styles.page}>
      {/* Breadcrumb */}
      <div className={styles.breadcrumb}>
        <Link to="/tournaments" className={styles.breadcrumbLink}>
          Tournaments
        </Link>
        <span className={styles.breadcrumbSep}>/</span>
        <Link to={`/tournaments/${match.tournamentId}`} className={styles.breadcrumbLink}>
          {match.tournament.name}
        </Link>
        <span className={styles.breadcrumbSep}>/</span>
        <span className={styles.breadcrumbCurrent}>
          {match.homeTeam.name} vs {match.awayTeam.name}
        </span>
      </div>

      <MatchScoreHero match={matchWithTeams} events={events} canManage={canManage} />

      {playerOfMatch && <PlayerOfMatchCard matchId={match.id} currentPlayerId={playerOfMatch.userId} currentPlayerName={playerOfMatch.user.displayName} />}

      {hasLineups && (
        <div className={styles.lineupGrid}>
          <div className={styles.lineupCard}>
            <div className={styles.lineupCardHeader}>
              <span className={styles.lineupCardTitle}>{match.homeTeam.name} — Lineup</span>
              <div className={styles.sideTag}>
                <div className={styles.sideDot} style={{ background: match.homeTeam.homeColour ?? '#1e3a5f', border: `1px solid ${homeFg}` }} />
                <span>Home</span>
              </div>
            </div>
            {homeLineups.length > 0 && (
              <>
                <div className={styles.sectionLabel}>Starting XI</div>
                <LineupTable players={homeLineups} teamDotColor={homeFg} events={events} />
              </>
            )}
            {homeSubs.length > 0 && (
              <>
                <div className={`${styles.sectionLabel} ${styles.sectionLabelBorder}`}>Substitutes</div>
                <LineupTable players={homeSubs} teamDotColor="var(--border2)" events={events} />
              </>
            )}
            {homeLineups.length === 0 && homeSubs.length === 0 && <div className={styles.emptyLineup}>Lineup not submitted</div>}
          </div>

          <div className={styles.lineupCard}>
            <div className={styles.lineupCardHeader}>
              <span className={styles.lineupCardTitle}>{match.awayTeam.name} — Lineup</span>
              <div className={styles.sideTag}>
                <div className={styles.sideDot} style={{ background: match.awayTeam.homeColour ?? '#1a2e1a', border: `1px solid ${awayFg}` }} />
                <span>Away</span>
              </div>
            </div>
            {awayLineups.length > 0 && (
              <>
                <div className={styles.sectionLabel}>Starting XI</div>
                <LineupTable players={awayLineups} teamDotColor={awayFg} events={events} />
              </>
            )}
            {awaySubs.length > 0 && (
              <>
                <div className={`${styles.sectionLabel} ${styles.sectionLabelBorder}`}>Substitutes</div>
                <LineupTable players={awaySubs} teamDotColor="var(--border2)" events={events} />
              </>
            )}
            {awayLineups.length === 0 && awaySubs.length === 0 && <div className={styles.emptyLineup}>Lineup not submitted</div>}
          </div>
        </div>
      )}

      {hasPenalties && (
        <PenaltyTracker
          matchId={match.id}
          status={match.status}
          homeTeam={match.homeTeam}
          awayTeam={match.awayTeam}
          players={penaltyPlayers}
          kicks={penalties}
          canEdit={false}
        />
      )}

      <div className={styles.footer}>
        <span>{match.scheduledAt ? format(new Date(match.scheduledAt), 'EEEE, MMMM d, yyyy · HH:mm') : 'Date TBD'}</span>
        {match.venue && <span>📍 {match.venue}</span>}
        <Link to={`/tournaments/${match.tournamentId}`} className={styles.footerLink}>
          ← {match.tournament.name}
        </Link>
      </div>
    </div>
  )
}
