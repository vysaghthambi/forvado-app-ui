import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { format } from 'date-fns'
import { supabase } from '@/lib/supabaseClient'
import { useMatchTimer } from '@/hooks/use-match-timer'
import { LIVE_STATUSES, type Match, type MatchEvent, type MatchTeamRef } from '@/hooks/queries/matches'
import styles from './MatchScoreHero.module.scss'

/** A match narrowed to the case both sides have been decided — required to render the hero. */
export type MatchWithTeams = Match & { homeTeam: MatchTeamRef; awayTeam: MatchTeamRef }

interface Props {
  match: MatchWithTeams
  events?: MatchEvent[]
  canManage?: boolean
  compact?: boolean
}

const DONE_STATUSES = ['COMPLETED', 'FULL_TIME', 'EXTRA_TIME_FULL_TIME', 'EXTRA_TIME_SECOND_HALF']

function getInitials(team: MatchTeamRef) {
  if (team.shortCode) return team.shortCode.toUpperCase().slice(0, 3)
  return team.name
    .split(' ')
    .filter(Boolean)
    .slice(0, 3)
    .map((w) => w[0])
    .join('')
    .toUpperCase()
    .slice(0, 3)
}

function getEventStyle(type: MatchEvent['type']) {
  switch (type) {
    case 'GOAL':
    case 'EXTRA_TIME_GOAL':
    case 'OWN_GOAL':
      return { icon: '⚽', isWarn: false, isSub: false }
    case 'YELLOW_CARD':
    case 'SECOND_YELLOW':
      return { icon: '🟨', isWarn: true, isSub: false }
    case 'RED_CARD':
      return { icon: '🟥', isWarn: true, isSub: false }
    case 'SUBSTITUTION':
      return { icon: '↔', isWarn: false, isSub: true }
    default:
      return { icon: '•', isWarn: false, isSub: false }
  }
}

function EventRow({ event, side }: { event: MatchEvent; side: 'home' | 'away' }) {
  const { icon, isWarn, isSub } = getEventStyle(event.type)
  const isHome = side === 'home'

  let playerName = ''
  if (event.type === 'SUBSTITUTION' && event.secondaryUser && event.primaryUser) {
    const inName = event.secondaryUser.displayName.split(' ')[0] ?? '?'
    const outName = event.primaryUser.displayName.split(' ')[0] ?? '?'
    playerName = `${inName} ↔ ${outName}`
  } else {
    playerName = event.primaryUser?.displayName.split(' ')[0] ?? '?'
    if (event.type === 'OWN_GOAL') playerName += ' (OG)'
  }

  return (
    <div className={`${styles.eventRow} ${isHome ? styles.eventRowHome : ''}`}>
      <span className={`${styles.eventName} ${isWarn ? styles.eventNameWarn : ''} ${isSub ? styles.eventNameSub : ''}`}>
        {playerName}
      </span>
      <span className={styles.eventIcon}>{icon}</span>
      <span className={`${styles.eventMinute} ${isHome ? styles.eventMinuteHome : styles.eventMinuteAway}`}>
        {event.minute}&apos;
      </span>
    </div>
  )
}

export function MatchScoreHero({ match, events = [], canManage = false, compact = false }: Props) {
  const queryClient = useQueryClient()
  const { display } = useMatchTimer(match)

  // Realtime: DB row updates, match_events changes, and the low-latency PHASE_CHANGE
  // broadcast (topic `match:${id}`, see backend lib/realtime.ts) all just invalidate the
  // cached queries — TanStack Query then refetches and every consumer of useMatch/
  // useMatchEvents re-renders with fresh data.
  useEffect(() => {
    const channel = supabase
      .channel(`match:${match.id}`)
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'matches', filter: `id=eq.${match.id}` },
        () => queryClient.invalidateQueries({ queryKey: ['matches', match.id] })
      )
      .on('broadcast', { event: 'PHASE_CHANGE' }, () =>
        queryClient.invalidateQueries({ queryKey: ['matches', match.id] })
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'match_events', filter: `match_id=eq.${match.id}` },
        () => queryClient.invalidateQueries({ queryKey: ['matches', match.id, 'events'] })
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [match.id, queryClient])

  const isLiveStatus = (LIVE_STATUSES as readonly string[]).includes(match.status)
  const isDone = DONE_STATUSES.includes(match.status)
  const isPSO = match.status === 'PENALTY_SHOOTOUT' || (match.status === 'COMPLETED' && match.homePenaltyScore !== null)

  const homeEvents = events.filter((e) => e.team.id === match.homeTeam.id)
  const awayEvents = events.filter((e) => e.team.id === match.awayTeam.id)

  const homeBg = match.homeTeam.homeColour ?? '#1e3a5f'
  const homeFg = '#7ab4ff'
  const awayBg = match.awayTeam.homeColour ?? '#1a2e1a'
  const awayFg = '#2ddb7f'

  return (
    <div className={styles.hero}>
      <div className={`${styles.grid} ${compact ? styles.gridCompact : ''}`}>
        {/* Home team */}
        <div className={styles.teamCol}>
          <Link to={`/teams/${match.homeTeam.id}`} className={styles.teamLink}>
            <div className={`${styles.teamHead} ${compact ? styles.teamHeadCompact : ''}`}>
              <div className={styles.teamCrest} style={{ background: homeBg, color: homeFg }}>
                {getInitials(match.homeTeam)}
              </div>
              <div className={styles.teamName}>{match.homeTeam.name}</div>
              {!compact && (
                <div className={styles.teamSub}>Home{match.group ? ` · Group ${match.group.name}` : ''}</div>
              )}
            </div>
          </Link>
          {!compact && (
            <div className={`${styles.eventsCol} ${styles.eventsColHome}`}>
              {homeEvents.map((e) => (
                <EventRow key={e.id} event={e} side="home" />
              ))}
            </div>
          )}
        </div>

        {/* Score */}
        <div className={`${styles.scoreCol} ${compact ? styles.scoreColCompact : ''}`}>
          <div className={styles.statusRow}>
            {isLiveStatus && <span className={styles.liveDot} />}
            <span className={`${styles.statusLabel} ${isLiveStatus ? styles.statusLabelLive : ''}`}>
              {isLiveStatus
                ? display || 'Live'
                : match.status === 'COMPLETED'
                  ? 'Full Time'
                  : match.status === 'SCHEDULED'
                    ? 'Scheduled'
                    : match.status.replace(/_/g, ' ')}
            </span>
          </div>

          <div className={`${styles.score} ${isDone ? styles.scoreDone : isLiveStatus ? styles.scoreLive : ''}`}>
            {match.homeScore} – {match.awayScore}
          </div>

          {isPSO && match.homePenaltyScore !== null && (
            <div className={styles.penaltyScore}>
              ({match.homePenaltyScore} – {match.awayPenaltyScore})
            </div>
          )}

          <div className={styles.tagRow}>
            {isLiveStatus && display && <span className={`${styles.tag} ${styles.tagRed}`}>{display}</span>}
            {match.round && <span className={styles.tag}>{match.round}</span>}
          </div>

          {!compact && match.venue && <div className={styles.metaLine}>📍 {match.venue}</div>}
          {!compact && (
            <div className={styles.metaLine}>
              {match.scheduledAt ? format(new Date(match.scheduledAt), 'MMM d, yyyy · HH:mm') : 'Date TBD'}
            </div>
          )}

          {canManage && !compact && (
            <Link to={`/matches/${match.id}/control`} style={{ textDecoration: 'none' }}>
              <button className={styles.controlBtn}>⚙ Control Match</button>
            </Link>
          )}
        </div>

        {/* Away team */}
        <div className={styles.teamCol}>
          <Link to={`/teams/${match.awayTeam.id}`} className={styles.teamLink}>
            <div className={`${styles.teamHead} ${compact ? styles.teamHeadCompact : ''}`}>
              <div className={styles.teamCrest} style={{ background: awayBg, color: awayFg }}>
                {getInitials(match.awayTeam)}
              </div>
              <div className={styles.teamName}>{match.awayTeam.name}</div>
              {!compact && (
                <div className={styles.teamSub}>Away{match.group ? ` · Group ${match.group.name}` : ''}</div>
              )}
            </div>
          </Link>
          {!compact && (
            <div className={`${styles.eventsCol} ${styles.eventsColAway}`}>
              {awayEvents.map((e) => (
                <EventRow key={e.id} event={e} side="away" />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
