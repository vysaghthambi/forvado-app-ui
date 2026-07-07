import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Box, CircularProgress } from '@mui/material'
import { useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabaseClient'
import { useMatchTimer } from '@/hooks/use-match-timer'
import { useLiveMatches, LIVE_STATUSES, type LiveMatch, type MatchTeamRef } from '@/hooks/queries/matches'
import styles from './LiveMatchesWidget.module.scss'

function TeamBadge({ team }: { team: MatchTeamRef }) {
  const colour = team.homeColour ?? '#2d3050'
  const initials = team.shortCode ?? team.name.slice(0, 3).toUpperCase()
  return (
    <div
      className={styles.teamBadge}
      style={{ background: `${colour}33`, border: `1px solid ${colour}55`, color: colour }}
    >
      {initials}
    </div>
  )
}

function LiveMatchRow({ match, isLast }: { match: LiveMatch; isLast: boolean }) {
  const { display, isLive } = useMatchTimer(match)

  return (
    <Link to={`/matches/${match.id}`} className={styles.rowLink}>
      <div className={`${styles.rowInner} ${isLast ? styles.rowInnerLast : ''}`}>
        <div className={styles.rowMeta}>
          {isLive && <span className={styles.liveDot} />}
          <span className={`${styles.metaLabel} ${isLive ? styles.metaLabelLive : ''}`}>
            {isLive ? `LIVE · ${display}` : display}
          </span>
          {match.tournament.name && (
            <>
              <span className={styles.metaSep} />
              <span className={styles.metaTournament}>
                {match.tournament.name}
                {match.round ? ` · ${match.round}` : ''}
              </span>
            </>
          )}
        </div>

        <div className={styles.teamsRow}>
          <div className={`${styles.teamSide} ${styles.teamSideHome}`}>
            <span className={styles.teamName}>{match.homeTeam.name}</span>
            <TeamBadge team={match.homeTeam} />
          </div>

          <div className={`${styles.scoreBox} ${isLive ? styles.scoreBoxLive : ''}`}>
            <span>{match.homeScore}</span>
            <span className={styles.scoreDash}>–</span>
            <span>{match.awayScore}</span>
          </div>

          <div className={`${styles.teamSide} ${styles.teamSideAway}`}>
            <TeamBadge team={match.awayTeam} />
            <span className={styles.teamName}>{match.awayTeam.name}</span>
          </div>
        </div>
      </div>
    </Link>
  )
}

export function LiveMatchesWidget() {
  const queryClient = useQueryClient()
  const { data: matches = [], isLoading } = useLiveMatches()

  useEffect(() => {
    const channel = supabase
      .channel('live-matches-widget')
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'matches',
          filter: `status=in.(${LIVE_STATUSES.join(',')})`,
        },
        () => queryClient.invalidateQueries({ queryKey: ['matches', 'live'] })
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [queryClient])

  const liveCount = matches.filter((m) => m.status !== 'COMPLETED').length

  return (
    <div className={styles.widget}>
      <div className={styles.header}>
        <div className={styles.headerLeft}>
          <span className={styles.title}>Live Matches</span>
          {liveCount > 0 && <span className={styles.countBadge}>{liveCount}</span>}
        </div>
      </div>

      {isLoading ? (
        <Box className={styles.loadingBox}>
          <CircularProgress size={24} />
        </Box>
      ) : matches.length === 0 ? (
        <div className={styles.emptyState}>
          <span className={styles.emptyIcon}>⚽</span>
          <span className={styles.emptyText}>No live matches right now.</span>
        </div>
      ) : (
        <div>
          {matches.map((m, i) => (
            <LiveMatchRow key={m.id} match={m} isLast={i === matches.length - 1} />
          ))}
        </div>
      )}
    </div>
  )
}
