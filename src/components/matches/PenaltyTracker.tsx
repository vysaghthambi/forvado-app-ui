import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Button, IconButton, MenuItem, TextField } from '@mui/material'
import CheckIcon from '@mui/icons-material/Check'
import CloseIcon from '@mui/icons-material/Close'
import DeleteIcon from '@mui/icons-material/Delete'
import { useSnackbar } from 'notistack'
import {
  useCreatePenaltyMutation,
  useDeletePenaltyMutation,
  type MatchStatus,
  type PenaltyKick,
} from '@/hooks/queries/matches'
import styles from './PenaltyTracker.module.scss'

interface Player {
  id: string
  displayName: string
  jerseyNumber: number
  teamId: string
}
interface Team {
  id: string
  name: string
}

interface Props {
  matchId: string
  tournamentId?: string
  status: MatchStatus
  homeTeam: Team
  awayTeam: Team
  players: Player[]
  kicks: PenaltyKick[]
  canEdit?: boolean
}

const schema = z.object({
  teamId: z.string().min(1, 'Required'),
  userId: z.string().optional(),
  scored: z.enum(['true', 'false'], { error: 'Required' }),
})
type FormValues = z.infer<typeof schema>

function KickList({ team, teamKicks, canEdit, onRemove }: { team: Team; teamKicks: PenaltyKick[]; canEdit: boolean; onRemove: (id: string) => void }) {
  return (
    <div>
      <div className={styles.teamLabel}>{team.name}</div>
      {teamKicks.length === 0 ? (
        <p className={styles.emptyKicks}>No kicks yet</p>
      ) : (
        teamKicks.map((k) => (
          <div key={k.id} className={styles.kickRow}>
            <div className={`${styles.kickIcon} ${k.scored ? styles.kickIconScored : styles.kickIconMissed}`}>
              {k.scored ? <CheckIcon sx={{ fontSize: 12 }} /> : <CloseIcon sx={{ fontSize: 12 }} />}
            </div>
            <span className={styles.kickName}>{k.user?.displayName ?? 'Unknown'}</span>
            {canEdit && (
              <IconButton size="small" onClick={() => onRemove(k.id)}>
                <DeleteIcon sx={{ fontSize: 14 }} />
              </IconButton>
            )}
          </div>
        ))
      )}
    </div>
  )
}

export function PenaltyTracker({ matchId, tournamentId, status, homeTeam, awayTeam, players, kicks, canEdit = false }: Props) {
  const { enqueueSnackbar } = useSnackbar()
  const createMutation = useCreatePenaltyMutation(matchId, tournamentId)
  const deleteMutation = useDeletePenaltyMutation(matchId, tournamentId)

  const { control, handleSubmit, watch, reset } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { teamId: '', userId: '', scored: undefined },
  })

  const homeKicks = kicks.filter((k) => k.team.id === homeTeam.id)
  const awayKicks = kicks.filter((k) => k.team.id === awayTeam.id)
  const homeGoals = homeKicks.filter((k) => k.scored).length
  const awayGoals = awayKicks.filter((k) => k.scored).length

  const watchTeamId = watch('teamId')
  const teamPlayers = players.filter((p) => p.teamId === watchTeamId)

  function onSubmit(values: FormValues) {
    const teamKicks = kicks.filter((k) => k.team.id === values.teamId)
    createMutation.mutate(
      { teamId: values.teamId, userId: values.userId || undefined, kickOrder: teamKicks.length + 1, scored: values.scored === 'true' },
      {
        onSuccess: () => {
          enqueueSnackbar('Penalty kick logged', { variant: 'success' })
          reset({ teamId: '', userId: '', scored: undefined })
        },
        onError: (err: unknown) => {
          const message = (err as { response?: { data?: { error?: string } } })?.response?.data?.error ?? 'Failed'
          enqueueSnackbar(message, { variant: 'error' })
        },
      }
    )
  }

  function removeKick(kickId: string) {
    deleteMutation.mutate(kickId, {
      onError: () => enqueueSnackbar('Failed to remove kick', { variant: 'error' }),
    })
  }

  return (
    <div className={styles.card}>
      <div className={styles.header}>
        <span className={styles.title}>Penalty Shootout</span>
        <span className={styles.score}>
          {homeGoals} – {awayGoals}
        </span>
      </div>

      <div className={styles.body}>
        <div className={styles.lists}>
          <KickList team={homeTeam} teamKicks={homeKicks} canEdit={canEdit} onRemove={removeKick} />
          <KickList team={awayTeam} teamKicks={awayKicks} canEdit={canEdit} onRemove={removeKick} />
        </div>

        {canEdit && status === 'PENALTY_SHOOTOUT' && (
          <form className={styles.formSection} onSubmit={handleSubmit(onSubmit)}>
            <span className={styles.formLabel}>Log Kick</span>
            <div className={styles.formRow}>
              <Controller
                name="teamId"
                control={control}
                render={({ field }) => (
                  <TextField {...field} select label="Team" size="small" fullWidth>
                    <MenuItem value="">Team…</MenuItem>
                    <MenuItem value={homeTeam.id}>{homeTeam.name}</MenuItem>
                    <MenuItem value={awayTeam.id}>{awayTeam.name}</MenuItem>
                  </TextField>
                )}
              />
              <Controller
                name="userId"
                control={control}
                render={({ field }) => (
                  <TextField {...field} select label="Player" size="small" fullWidth disabled={!watchTeamId}>
                    <MenuItem value="">Unknown</MenuItem>
                    {teamPlayers.map((p) => (
                      <MenuItem key={p.id} value={p.id}>
                        #{p.jerseyNumber} {p.displayName}
                      </MenuItem>
                    ))}
                  </TextField>
                )}
              />
              <Controller
                name="scored"
                control={control}
                render={({ field }) => (
                  <TextField {...field} select label="Result" size="small" fullWidth>
                    <MenuItem value="">Result…</MenuItem>
                    <MenuItem value="true">✅ Scored</MenuItem>
                    <MenuItem value="false">❌ Missed</MenuItem>
                  </TextField>
                )}
              />
            </div>
            <Button type="submit" variant="contained" disabled={createMutation.isPending}>
              {createMutation.isPending ? 'Logging…' : 'Log Kick'}
            </Button>
          </form>
        )}
      </div>
    </div>
  )
}
