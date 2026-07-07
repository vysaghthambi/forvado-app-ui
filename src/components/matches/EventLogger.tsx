import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Stack, TextField, MenuItem, Button } from '@mui/material'
import AddIcon from '@mui/icons-material/Add'
import { useSnackbar } from 'notistack'
import { computeElapsedMinutes } from '@/hooks/use-match-timer'
import { useCreateEventMutation, type MatchEventType, type MatchStatus } from '@/hooks/queries/matches'
import styles from './EventLogger.module.scss'

const EVENT_TYPES: { value: MatchEventType; label: string }[] = [
  { value: 'GOAL', label: '⚽ Goal' },
  { value: 'OWN_GOAL', label: '⚽ Own Goal' },
  { value: 'YELLOW_CARD', label: '🟨 Yellow Card' },
  { value: 'RED_CARD', label: '🟥 Red Card' },
  { value: 'SECOND_YELLOW', label: '🟨🟥 2nd Yellow' },
  { value: 'SUBSTITUTION', label: '🔄 Substitution' },
]

const ACTIVE_PHASES: MatchStatus[] = ['FIRST_HALF', 'SECOND_HALF', 'EXTRA_TIME_FIRST_HALF', 'EXTRA_TIME_SECOND_HALF']

const schema = z.object({
  type: z.enum(['GOAL', 'OWN_GOAL', 'YELLOW_CARD', 'RED_CARD', 'SECOND_YELLOW', 'SUBSTITUTION']),
  minute: z
    .string()
    .min(1, 'Required')
    .refine((v) => !isNaN(parseInt(v, 10)) && parseInt(v, 10) >= 0 && parseInt(v, 10) <= 200, {
      message: 'Must be 0-200',
    }),
  teamId: z.string().min(1, 'Team is required'),
  primaryUserId: z.string().optional(),
  secondaryUserId: z.string().optional(),
})
type FormValues = z.infer<typeof schema>

interface Player {
  id: string
  displayName: string
  jerseyNumber: number
  teamId: string
  position?: string
}

interface Props {
  matchId: string
  tournamentId?: string
  status: MatchStatus
  homeTeam: { id: string; name: string }
  awayTeam: { id: string; name: string }
  players: Player[]
  matchTime: number
  firstHalfStartedAt: string | null
  secondHalfStartedAt: string | null
  etFirstHalfStartedAt: string | null
  etSecondHalfStartedAt: string | null
}

export function EventLogger({
  matchId,
  tournamentId,
  status,
  homeTeam,
  awayTeam,
  players,
  matchTime,
  firstHalfStartedAt,
  secondHalfStartedAt,
  etFirstHalfStartedAt,
  etSecondHalfStartedAt,
}: Props) {
  const { enqueueSnackbar } = useSnackbar()
  const createMutation = useCreateEventMutation(matchId, tournamentId)

  const elapsedArgs = { status, matchTime, firstHalfStartedAt, secondHalfStartedAt, etFirstHalfStartedAt, etSecondHalfStartedAt }

  const { control, handleSubmit, watch, reset } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      type: 'GOAL',
      minute: String(computeElapsedMinutes(elapsedArgs)),
      teamId: '',
      primaryUserId: '',
      secondaryUserId: '',
    },
  })

  const isActive = ACTIVE_PHASES.includes(status)
  const isPenalty = status === 'PENALTY_SHOOTOUT'

  const watchType = watch('type')
  const watchTeamId = watch('teamId')
  const teamPlayers = players.filter((p) => p.teamId === watchTeamId)
  const needsSecondary = watchType === 'GOAL' || watchType === 'SUBSTITUTION'
  const playerLabel = watchType === 'SUBSTITUTION' ? 'Player Out' : watchType === 'GOAL' || watchType === 'OWN_GOAL' ? 'Scorer' : 'Player'
  const secondaryLabel = watchType === 'SUBSTITUTION' ? 'Player In' : 'Assist (optional)'

  function onSubmit(values: FormValues) {
    createMutation.mutate(
      {
        type: values.type,
        teamId: values.teamId,
        minute: parseInt(values.minute, 10),
        primaryUserId: values.primaryUserId || undefined,
        secondaryUserId: values.secondaryUserId || undefined,
      },
      {
        onSuccess: () => {
          enqueueSnackbar('Event logged', { variant: 'success' })
          reset({
            type: 'GOAL',
            minute: String(computeElapsedMinutes(elapsedArgs)),
            teamId: '',
            primaryUserId: '',
            secondaryUserId: '',
          })
        },
        onError: (err: unknown) => {
          const message = (err as { response?: { data?: { error?: string } } })?.response?.data?.error ?? 'Failed to log event'
          enqueueSnackbar(message, { variant: 'error' })
        },
      }
    )
  }

  // During penalty shootout, PenaltyTracker handles input — hide this section entirely.
  if (isPenalty) return null

  if (!isActive) {
    return (
      <div className={styles.card}>
        <div className={styles.inactive}>
          <p className={styles.inactiveText}>Events can only be logged during active phases.</p>
        </div>
      </div>
    )
  }

  return (
    <div className={styles.card}>
      <div className={styles.header}>
        <span className={styles.title}>Log Event</span>
      </div>
      <form className={styles.form} onSubmit={handleSubmit(onSubmit)}>
        <Stack spacing={1.5}>
          <Stack direction="row" spacing={1.5}>
            <Controller
              name="type"
              control={control}
              render={({ field }) => (
                <TextField {...field} select label="Event Type" size="small" fullWidth>
                  {EVENT_TYPES.map((t) => (
                    <MenuItem key={t.value} value={t.value}>
                      {t.label}
                    </MenuItem>
                  ))}
                </TextField>
              )}
            />
            <Controller
              name="minute"
              control={control}
              render={({ field, fieldState }) => (
                <TextField
                  {...field}
                  type="number"
                  label="Minute"
                  size="small"
                  fullWidth
                  error={!!fieldState.error}
                  helperText={fieldState.error?.message}
                  slotProps={{ htmlInput: { min: 0, max: 200 } }}
                />
              )}
            />
          </Stack>

          <Controller
            name="teamId"
            control={control}
            render={({ field, fieldState }) => (
              <TextField {...field} select label="Team" size="small" fullWidth error={!!fieldState.error} helperText={fieldState.error?.message}>
                <MenuItem value="">Select team…</MenuItem>
                <MenuItem value={homeTeam.id}>{homeTeam.name}</MenuItem>
                <MenuItem value={awayTeam.id}>{awayTeam.name}</MenuItem>
              </TextField>
            )}
          />

          {watchTeamId && (
            <Controller
              name="primaryUserId"
              control={control}
              render={({ field }) => (
                <TextField {...field} select label={playerLabel} size="small" fullWidth>
                  <MenuItem value="">— None —</MenuItem>
                  {teamPlayers.map((p) => (
                    <MenuItem key={p.id} value={p.id}>
                      #{p.jerseyNumber} {p.displayName}
                      {p.position ? ` (${p.position})` : ''}
                    </MenuItem>
                  ))}
                </TextField>
              )}
            />
          )}

          {watchTeamId && needsSecondary && (
            <Controller
              name="secondaryUserId"
              control={control}
              render={({ field }) => (
                <TextField {...field} select label={secondaryLabel} size="small" fullWidth>
                  <MenuItem value="">— None —</MenuItem>
                  {teamPlayers.map((p) => (
                    <MenuItem key={p.id} value={p.id}>
                      #{p.jerseyNumber} {p.displayName}
                      {p.position ? ` (${p.position})` : ''}
                    </MenuItem>
                  ))}
                </TextField>
              )}
            />
          )}

          <Button type="submit" variant="contained" startIcon={<AddIcon />} disabled={createMutation.isPending}>
            {createMutation.isPending ? 'Logging…' : 'Log Event'}
          </Button>
        </Stack>
      </form>
    </div>
  )
}
