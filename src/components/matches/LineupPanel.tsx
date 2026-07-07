import { useEffect, useRef, useState } from 'react'
import { Box, Button, CircularProgress, MenuItem, TextField } from '@mui/material'
import DragIndicatorIcon from '@mui/icons-material/DragIndicator'
import { useSnackbar } from 'notistack'
import { useSetLineupMutation, useTeamRoster, type MatchLineupEntry, type Position, type TeamRosterMember } from '@/hooks/queries/matches'
import styles from './LineupPanel.module.scss'

type Section = 'playing' | 'bench' | 'none'

interface LineupPlayer {
  userId: string
  displayName: string
  jerseyNumber: number
  position: Position
  section: Section
}

interface Props {
  matchId: string
  tournamentId?: string
  teamId: string
  teamName: string
  playingMembers: number
  maxSubstitutes: number
  disabled?: boolean
  /** This team's slice of the match's already-submitted lineup, if any. */
  existingLineup: MatchLineupEntry[]
  lineupLoading?: boolean
}

const POSITIONS: Position[] = ['GK', 'DEF', 'MID', 'FWD']
const POS_ORDER: Record<Position, number> = { GK: 0, DEF: 1, MID: 2, FWD: 3 }

/**
 * Judgment call / small fix over the original: the Next.js LineupPanel always initialized
 * from the raw team roster (first N members alphabetically become "playing"), ignoring any
 * lineup that had already been submitted — so reloading the control page silently discarded
 * the real selection. Here, when a lineup already exists for this team, we seed sections from
 * it (falling back to the roster-order default only for a brand-new lineup).
 */
function initPlayers(
  members: TeamRosterMember[],
  existingLineup: MatchLineupEntry[],
  playingMembers: number,
  maxSubstitutes: number
): LineupPlayer[] {
  if (existingLineup.length > 0) {
    const byUserId = new Map(existingLineup.map((l) => [l.userId, l]))
    return members.map((m) => {
      const entry = byUserId.get(m.userId)
      if (entry) {
        return {
          userId: m.userId,
          displayName: m.displayName,
          jerseyNumber: entry.jerseyNumber,
          position: entry.position,
          section: (entry.isSubstitute ? 'bench' : 'playing') as Section,
        }
      }
      return {
        userId: m.userId,
        displayName: m.displayName,
        jerseyNumber: m.jerseyNumber ?? 0,
        position: m.position ?? 'MID',
        section: 'none' as Section,
      }
    })
  }

  const sorted = [...members].sort((a, b) => {
    const pa = POS_ORDER[a.position ?? 'MID']
    const pb = POS_ORDER[b.position ?? 'MID']
    if (pa !== pb) return pa - pb
    return a.displayName.localeCompare(b.displayName)
  })
  return sorted.map((m, i) => ({
    userId: m.userId,
    displayName: m.displayName,
    jerseyNumber: m.jerseyNumber ?? i + 1,
    position: m.position ?? 'MID',
    section: i < playingMembers ? 'playing' : i < playingMembers + maxSubstitutes ? 'bench' : 'none',
  }))
}

export function LineupPanel({
  matchId,
  tournamentId,
  teamId,
  teamName,
  playingMembers,
  maxSubstitutes,
  disabled = false,
  existingLineup,
  lineupLoading = false,
}: Props) {
  const { enqueueSnackbar } = useSnackbar()
  const { data: members, isLoading: rosterLoading } = useTeamRoster(teamId)
  const setLineupMutation = useSetLineupMutation(matchId, tournamentId)

  const [players, setPlayers] = useState<LineupPlayer[] | null>(null)
  const [dragOver, setDragOver] = useState<Section | null>(null)
  const dragRef = useRef<{ userId: string; fromSection: Section } | null>(null)
  const submittedStateRef = useRef<string | null>(null)

  useEffect(() => {
    if (players !== null || !members || lineupLoading) return
    setPlayers(initPlayers(members, existingLineup, playingMembers, maxSubstitutes))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [members, lineupLoading])

  const playing = (players ?? []).filter((p) => p.section === 'playing')
  const bench = (players ?? []).filter((p) => p.section === 'bench')
  const notPlaying = (players ?? []).filter((p) => p.section === 'none')
  const isDirty = players !== null && (submittedStateRef.current === null || JSON.stringify(players) !== submittedStateRef.current)

  function updatePlayer(userId: string, field: 'jerseyNumber' | 'position', value: string) {
    setPlayers((prev) =>
      (prev ?? []).map((p) =>
        p.userId === userId ? { ...p, [field]: field === 'jerseyNumber' ? Number(value) : (value as Position) } : p
      )
    )
  }

  function handleDrop(toSection: Section) {
    setDragOver(null)
    if (!dragRef.current) return
    const { userId, fromSection } = dragRef.current
    dragRef.current = null
    if (fromSection === toSection) return

    if (toSection === 'playing') {
      const currentCount = (players ?? []).filter((p) => p.section === 'playing').length
      if (currentCount >= playingMembers) {
        enqueueSnackbar(`Playing section is full (max ${playingMembers})`, { variant: 'warning' })
        return
      }
    }

    setPlayers((prev) => (prev ?? []).map((p) => (p.userId === userId ? { ...p, section: toSection } : p)))
  }

  function submitLineup() {
    if (playing.length !== playingMembers) {
      enqueueSnackbar(`Need exactly ${playingMembers} starters (currently ${playing.length})`, { variant: 'error' })
      return
    }
    const submitting = (players ?? []).filter((p) => p.section !== 'none')
    setLineupMutation.mutate(
      {
        teamId,
        players: submitting.map((p) => ({
          userId: p.userId,
          jerseyNumber: p.jerseyNumber,
          position: p.position,
          isSubstitute: p.section === 'bench',
        })),
      },
      {
        onSuccess: () => {
          enqueueSnackbar(`${teamName} lineup submitted!`, { variant: 'success' })
          submittedStateRef.current = JSON.stringify(players)
        },
        onError: (err: unknown) => {
          const message =
            (err as { response?: { data?: { error?: string } } })?.response?.data?.error ?? 'Failed to submit lineup'
          enqueueSnackbar(message, { variant: 'error' })
        },
      }
    )
  }

  if (rosterLoading || players === null) {
    return (
      <div className={styles.card}>
        <Box className={styles.loading}>
          <CircularProgress size={22} />
        </Box>
      </div>
    )
  }

  function renderSection(title: string, section: Section, items: LineupPlayer[], dimCount = false) {
    const isOver = dragOver === section
    const countLabel =
      section === 'playing'
        ? `${items.length}/${playingMembers}`
        : section === 'bench'
          ? `${items.length}/${maxSubstitutes}`
          : String(items.length)
    const isShort = section === 'playing' && items.length < playingMembers

    return (
      <div
        className={`${styles.section} ${isOver ? styles.sectionOver : ''}`}
        onDragOver={(e) => {
          e.preventDefault()
          setDragOver(section)
        }}
        onDragLeave={() => setDragOver(null)}
        onDrop={() => handleDrop(section)}
      >
        <div className={styles.sectionHead}>
          <span className={`${styles.sectionTitle} ${isShort ? styles.sectionTitleWarn : ''}`}>{title}</span>
          <span className={`${styles.sectionCount} ${!dimCount && isShort ? styles.sectionTitleWarn : ''}`}>{countLabel}</span>
        </div>

        {items.map((p) => (
          <div
            key={p.userId}
            draggable={!disabled}
            onDragStart={() => {
              dragRef.current = { userId: p.userId, fromSection: section }
            }}
            className={styles.playerRow}
          >
            <DragIndicatorIcon className={styles.gripIcon} />

            {disabled ? (
              <span className={styles.readOnlyJersey}>#{p.jerseyNumber}</span>
            ) : (
              <TextField
                type="number"
                size="small"
                value={p.jerseyNumber}
                onChange={(e) => updatePlayer(p.userId, 'jerseyNumber', e.target.value)}
                onClick={(e) => e.stopPropagation()}
                className={styles.jerseyInput}
                slotProps={{ htmlInput: { min: 1, max: 99 } }}
              />
            )}

            <span className={styles.playerName}>{p.displayName}</span>

            {disabled ? (
              <span className={styles.readOnlyPos}>{p.position}</span>
            ) : (
              <TextField
                select
                size="small"
                value={p.position}
                onChange={(e) => updatePlayer(p.userId, 'position', e.target.value)}
                onClick={(e) => e.stopPropagation()}
                className={styles.posInput}
              >
                {POSITIONS.map((pos) => (
                  <MenuItem key={pos} value={pos}>
                    {pos}
                  </MenuItem>
                ))}
              </TextField>
            )}
          </div>
        ))}

        {items.length === 0 && <p className={styles.dropHint}>Drag players here</p>}
      </div>
    )
  }

  return (
    <div className={styles.card}>
      <div className={styles.cardHead}>
        <span className={styles.cardTitle}>{teamName} Lineup</span>
        <span className={styles.memberCount}>{members?.length ?? 0} members</span>
      </div>

      {renderSection('Playing', 'playing', playing)}
      {renderSection('Substitutes', 'bench', bench, true)}
      {renderSection('Not Playing', 'none', notPlaying, true)}

      {!disabled && (
        <Button
          fullWidth
          size="small"
          variant="contained"
          onClick={submitLineup}
          disabled={playing.length !== playingMembers || setLineupMutation.isPending || !isDirty}
        >
          {setLineupMutation.isPending ? 'Submitting…' : `Submit Lineup (${playing.length}/${playingMembers} starters)`}
        </Button>
      )}
    </div>
  )
}
