import { useState } from 'react'
import { Button, MenuItem, TextField } from '@mui/material'
import StarIcon from '@mui/icons-material/Star'
import { useSnackbar } from 'notistack'
import { useSetPlayerOfMatchMutation } from '@/hooks/queries/matches'
import styles from './PlayerOfMatchCard.module.scss'

interface Player {
  id: string
  displayName: string
  jerseyNumber: number
  teamId: string
}

interface Props {
  matchId: string
  tournamentId?: string
  currentPlayerId: string | null
  currentPlayerName?: string | null
  players?: Player[]
  homeTeam?: { id: string; name: string }
  awayTeam?: { id: string; name: string }
  /** Editable form (control page, once match is COMPLETED) vs. read-only banner (match detail page). */
  editable?: boolean
}

/** Read-only "⭐ Player of the Match" banner, shown on the match detail page. */
function PlayerOfMatchBanner({ name }: { name: string }) {
  return (
    <div className={styles.banner}>
      <span className={styles.bannerIcon}>⭐</span>
      <div>
        <div className={styles.bannerLabel}>Player of the Match</div>
        <div className={styles.bannerName}>{name}</div>
      </div>
    </div>
  )
}

export function PlayerOfMatchCard({
  matchId,
  tournamentId,
  currentPlayerId,
  currentPlayerName,
  players = [],
  homeTeam,
  awayTeam,
  editable = false,
}: Props) {
  const { enqueueSnackbar } = useSnackbar()
  const [selected, setSelected] = useState(currentPlayerId ?? '')
  const mutation = useSetPlayerOfMatchMutation(matchId, tournamentId)

  if (!editable) {
    if (!currentPlayerName) return null
    return <PlayerOfMatchBanner name={currentPlayerName} />
  }

  const home = homeTeam ? players.filter((p) => p.teamId === homeTeam.id) : []
  const away = awayTeam ? players.filter((p) => p.teamId === awayTeam.id) : []

  function save() {
    mutation.mutate(selected || null, {
      onSuccess: () => enqueueSnackbar('Player of the match saved', { variant: 'success' }),
      onError: (err: unknown) => {
        const message =
          (err as { response?: { data?: { error?: string } } })?.response?.data?.error ?? 'Failed to save';
        enqueueSnackbar(message, { variant: 'error' })
      },
    })
  }

  return (
    <div className={styles.card}>
      <div className={styles.cardHead}>
        <StarIcon fontSize="small" sx={{ color: 'var(--accent-clr)' }} />
        <span className={styles.cardTitle}>Player of the Match</span>
      </div>
      <div className={styles.row}>
        <TextField select size="small" fullWidth value={selected} onChange={(e) => setSelected(e.target.value)}>
          <MenuItem value="">— None —</MenuItem>
          {home.length > 0 && [
            <MenuItem key="home-label" disabled sx={{ opacity: 0.6, fontSize: 12 }}>
              {homeTeam?.name}
            </MenuItem>,
            ...home.map((p) => (
              <MenuItem key={p.id} value={p.id}>
                #{p.jerseyNumber} {p.displayName}
              </MenuItem>
            )),
          ]}
          {away.length > 0 && [
            <MenuItem key="away-label" disabled sx={{ opacity: 0.6, fontSize: 12 }}>
              {awayTeam?.name}
            </MenuItem>,
            ...away.map((p) => (
              <MenuItem key={p.id} value={p.id}>
                #{p.jerseyNumber} {p.displayName}
              </MenuItem>
            )),
          ]}
        </TextField>
        <Button
          variant="contained"
          size="small"
          onClick={save}
          disabled={mutation.isPending || selected === (currentPlayerId ?? '')}
        >
          Save
        </Button>
      </div>
    </div>
  )
}
