import { Link } from 'react-router-dom'
import { format, isToday, isTomorrow, startOfDay } from 'date-fns'
import { MATCH_STATUS_LABEL } from '@/lib/labels'
import { EditFixtureDialog } from './EditFixtureDialog'
import type { Match, MatchTeam } from '@/hooks/queries/tournaments'
import styles from './FixturesList.module.scss'

const LIVE_STATUSES = new Set([
  'FIRST_HALF', 'HALF_TIME', 'SECOND_HALF',
  'EXTRA_TIME_FIRST_HALF', 'EXTRA_TIME_HALF_TIME', 'EXTRA_TIME_SECOND_HALF',
  'PENALTY_SHOOTOUT',
])
const COMPLETED_STATUSES = new Set(['COMPLETED', 'FULL_TIME', 'EXTRA_TIME_FULL_TIME'])

interface Props {
  matches: Match[]
  tournamentId: string
  showGroup?: boolean
  noGroup?: boolean
  /** Strip outer card wrapper (use when already inside a card) */
  naked?: boolean
  canManage?: boolean
}

function getDateLabel(date: Date): string {
  if (isToday(date)) return 'Today'
  if (isTomorrow(date)) return 'Tomorrow'
  return format(date, 'MMMM d')
}

function sortMatches(matches: Match[]): Match[] {
  return [...matches].sort((a, b) => {
    const aLive = LIVE_STATUSES.has(a.status) ? 0 : 1
    const bLive = LIVE_STATUSES.has(b.status) ? 0 : 1
    if (aLive !== bLive) return aLive - bLive
    const aTime = a.scheduledAt ? new Date(a.scheduledAt).getTime() : Infinity
    const bTime = b.scheduledAt ? new Date(b.scheduledAt).getTime() : Infinity
    return aTime - bTime
  })
}

function groupByDate(matches: Match[]): { label: string; matches: Match[] }[] {
  const map = new Map<string, Match[]>()
  for (const m of sortMatches(matches)) {
    const label = m.scheduledAt ? getDateLabel(startOfDay(new Date(m.scheduledAt))) : 'Date TBD'
    if (!map.has(label)) map.set(label, [])
    map.get(label)!.push(m)
  }
  return Array.from(map.entries()).map(([label, ms]) => ({ label, matches: ms }))
}

function TeamBadge({ team }: { team: MatchTeam | null }) {
  if (!team) {
    return <div className={`${styles.teamBadge} ${styles.teamBadgePlaceholder}`} />
  }
  const colour = '#2d3050'
  return (
    <div className={styles.teamBadge} style={{ background: `${colour}33`, border: `1px solid ${colour}55`, color: colour }}>
      {team.shortCode ?? team.name.slice(0, 3).toUpperCase()}
    </div>
  )
}

function teamLabel(team: MatchTeam | null): string {
  return team ? team.name : 'TBD'
}

function MatchItem({
  m,
  showGroup,
  canManage,
  tournamentId,
}: {
  m: Match
  showGroup: boolean
  canManage: boolean
  tournamentId: string
}) {
  const isLive = LIVE_STATUSES.has(m.status)
  const isCompleted = COMPLETED_STATUSES.has(m.status)
  const isScheduled = !isLive && !isCompleted

  const metaText = isLive
    ? (MATCH_STATUS_LABEL[m.status] ?? m.status)
    : isCompleted
      ? (MATCH_STATUS_LABEL[m.status] ?? 'Full Time')
      : m.scheduledAt
        ? format(new Date(m.scheduledAt), 'h:mm a')
        : 'TBD'

  const roundLabel = [showGroup && m.group ? `Group ${m.group.name}` : null, m.round ?? null].filter(Boolean).join(' · ')

  const showEdit = canManage && isScheduled

  return (
    <div className={styles.item}>
      <Link to={`/matches/${m.id}`} className={`${styles.itemLink} ${showEdit ? styles.withEdit : ''}`}>
        <div className={styles.metaRow}>
          {isLive && <span className={styles.liveDot} />}
          <span className={styles.metaText} style={{ color: isLive ? 'var(--live)' : 'var(--muted-clr)' }}>
            {isLive ? `LIVE · ${metaText}` : metaText}
          </span>
          {roundLabel && (
            <>
              <span className={styles.metaDot} />
              <span className={styles.roundLabel}>{roundLabel}</span>
            </>
          )}
        </div>

        <div className={styles.teamsRow}>
          <div className={`${styles.teamSide} ${styles.teamSideHome}`}>
            <span className={styles.teamName} style={{ color: m.homeTeam ? 'var(--text)' : 'var(--muted-clr)', textAlign: 'right' }}>
              {teamLabel(m.homeTeam)}
            </span>
            <TeamBadge team={m.homeTeam} />
          </div>

          {isScheduled ? (
            <div className={styles.scoreBox}>vs</div>
          ) : (
            <div className={`${styles.scoreBox} ${styles.scoreBoxResult} ${isLive ? styles.scoreLive : ''}`}>
              <div className={styles.scoreNums} style={{ color: isLive ? 'var(--live)' : 'var(--text)' }}>
                <span>{m.homeScore}</span>
                <span style={{ fontSize: 14, color: 'var(--muted-clr)', fontWeight: 400 }}>–</span>
                <span>{m.awayScore}</span>
              </div>
              {m.homePenaltyScore !== null && (
                <div className={styles.penaltyScore}>
                  ({m.homePenaltyScore} – {m.awayPenaltyScore})
                </div>
              )}
            </div>
          )}

          <div className={styles.teamSide}>
            <TeamBadge team={m.awayTeam} />
            <span className={styles.teamName} style={{ color: m.awayTeam ? 'var(--text)' : 'var(--muted-clr)' }}>
              {teamLabel(m.awayTeam)}
            </span>
          </div>
        </div>
      </Link>
      {showEdit && (
        <div className={styles.editBtn} onClick={(e) => e.stopPropagation()}>
          <EditFixtureDialog
            tournamentId={tournamentId}
            matchId={m.id}
            scheduledAt={m.scheduledAt}
            venue={m.venue}
            round={m.round}
          />
        </div>
      )}
    </div>
  )
}

export function FixturesList({ matches, tournamentId, showGroup = false, noGroup = false, naked = false, canManage = false }: Props) {
  if (matches.length === 0) {
    return (
      <div className={styles.empty}>
        <span style={{ fontSize: 28, opacity: 0.35 }}>📅</span>
        <span>No fixtures yet.</span>
      </div>
    )
  }

  if (noGroup) {
    const sorted = sortMatches(matches)
    const inner = sorted.map((m) => (
      <MatchItem key={m.id} m={m} showGroup={showGroup} canManage={canManage} tournamentId={tournamentId} />
    ))
    if (naked) return <div>{inner}</div>
    return <div className={styles.card}>{inner}</div>
  }

  const groups = groupByDate(matches)

  return (
    <div className={styles.wrapper}>
      {groups.map(({ label, matches: groupMatches }) => (
        <div key={label}>
          <div className={styles.dateLabel}>{label}</div>
          <div className={styles.card}>
            {groupMatches.map((m) => (
              <MatchItem key={m.id} m={m} showGroup={showGroup} canManage={canManage} tournamentId={tournamentId} />
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}
