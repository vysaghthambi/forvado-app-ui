import { useState } from 'react'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  TextField,
  MenuItem,
  IconButton,
  Stack,
} from '@mui/material'
import EditIcon from '@mui/icons-material/Edit'
import DeleteIcon from '@mui/icons-material/Delete'
import { useSnackbar } from 'notistack'
import { useDeleteEventMutation, useUpdateEventMutation, type MatchEvent, type MatchEventType } from '@/hooks/queries/matches'
import styles from './MatchTimeline.module.scss'

const EVENT_ICONS: Record<MatchEventType, string> = {
  GOAL: '⚽',
  OWN_GOAL: '⚽',
  EXTRA_TIME_GOAL: '⚽',
  YELLOW_CARD: '🟨',
  RED_CARD: '🟥',
  SECOND_YELLOW: '🟨🟥',
  SUBSTITUTION: '🔄',
}

const EVENT_LABELS: Record<MatchEventType, string> = {
  GOAL: 'Goal',
  OWN_GOAL: 'Own Goal',
  EXTRA_TIME_GOAL: 'Goal (ET)',
  YELLOW_CARD: 'Yellow Card',
  RED_CARD: 'Red Card',
  SECOND_YELLOW: '2nd Yellow',
  SUBSTITUTION: 'Substitution',
}

const EVENT_TYPES: { value: MatchEventType; label: string }[] = [
  { value: 'GOAL', label: '⚽ Goal' },
  { value: 'OWN_GOAL', label: '⚽ Own Goal' },
  { value: 'EXTRA_TIME_GOAL', label: '⚽ ET Goal' },
  { value: 'YELLOW_CARD', label: '🟨 Yellow Card' },
  { value: 'RED_CARD', label: '🟥 Red Card' },
  { value: 'SECOND_YELLOW', label: '🟨🟥 2nd Yellow' },
  { value: 'SUBSTITUTION', label: '🔄 Substitution' },
]

function getPhase(minute: number): string {
  if (minute <= 45) return 'First Half'
  if (minute <= 90) return 'Second Half'
  return 'Extra Time'
}

const editSchema = z.object({
  type: z.enum(['GOAL', 'OWN_GOAL', 'EXTRA_TIME_GOAL', 'YELLOW_CARD', 'RED_CARD', 'SECOND_YELLOW', 'SUBSTITUTION']),
  minute: z
    .string()
    .min(1, 'Required')
    .refine((v) => !isNaN(parseInt(v, 10)) && parseInt(v, 10) >= 0 && parseInt(v, 10) <= 200, {
      message: 'Must be 0-200',
    }),
  teamId: z.string().min(1, 'Required'),
  primaryUserId: z.string().optional(),
  secondaryUserId: z.string().optional(),
})
type EditForm = z.infer<typeof editSchema>

interface Player {
  id: string
  displayName: string
  jerseyNumber: number
  teamId: string
}

interface Props {
  matchId: string
  tournamentId?: string
  homeTeamId: string
  events: MatchEvent[]
  canEdit?: boolean
  canDelete?: boolean
  homeTeam?: { id: string; name: string }
  awayTeam?: { id: string; name: string }
  players?: Player[]
}

export function MatchTimeline({
  matchId,
  tournamentId,
  homeTeamId,
  events,
  canEdit = false,
  canDelete = false,
  homeTeam,
  awayTeam,
  players = [],
}: Props) {
  const { enqueueSnackbar } = useSnackbar()
  const [editEvent, setEditEvent] = useState<MatchEvent | null>(null)
  const [deleteEvent, setDeleteEvent] = useState<MatchEvent | null>(null)

  const updateMutation = useUpdateEventMutation(matchId, tournamentId)
  const deleteMutation = useDeleteEventMutation(matchId, tournamentId)

  const { control, handleSubmit, watch, reset } = useForm<EditForm>({
    resolver: zodResolver(editSchema),
    defaultValues: { type: 'GOAL', minute: '0', teamId: '', primaryUserId: '', secondaryUserId: '' },
  })

  function openEdit(e: MatchEvent) {
    setEditEvent(e)
    reset({
      type: e.type,
      minute: String(e.minute),
      teamId: e.team.id,
      primaryUserId: e.primaryUser?.id ?? '',
      secondaryUserId: e.secondaryUser?.id ?? '',
    })
  }

  function onSubmitEdit(values: EditForm) {
    if (!editEvent) return
    updateMutation.mutate(
      {
        eventId: editEvent.id,
        type: values.type,
        minute: parseInt(values.minute, 10),
        teamId: values.teamId,
        primaryUserId: values.primaryUserId || null,
        secondaryUserId: values.secondaryUserId || null,
      },
      {
        onSuccess: () => {
          enqueueSnackbar('Event updated', { variant: 'success' })
          setEditEvent(null)
        },
        onError: (err: unknown) => {
          const message = (err as { response?: { data?: { error?: string } } })?.response?.data?.error ?? 'Failed to update event'
          enqueueSnackbar(message, { variant: 'error' })
        },
      }
    )
  }

  function confirmDelete() {
    if (!deleteEvent) return
    deleteMutation.mutate(deleteEvent.id, {
      onSuccess: () => {
        enqueueSnackbar('Event deleted', { variant: 'success' })
        setDeleteEvent(null)
      },
      onError: () => {
        enqueueSnackbar('Delete failed', { variant: 'error' })
      },
    })
  }

  const watchType = watch('type')
  const watchTeamId = watch('teamId')
  const needsSecondary = watchType === 'GOAL' || watchType === 'EXTRA_TIME_GOAL' || watchType === 'SUBSTITUTION'
  const editTeamPlayers = players.filter((p) => p.teamId === watchTeamId)

  if (events.length === 0) {
    return <p className={styles.empty}>No events yet.</p>
  }

  let lastPhase = ''
  const rows: React.ReactNode[] = []

  events.forEach((e) => {
    const phase = getPhase(e.minute)
    if (phase !== lastPhase) {
      rows.push(
        <div key={`divider-${phase}-${e.id}`} className={styles.divider}>
          <div className={styles.dividerLine} />
          <span className={styles.dividerLabel}>{phase}</span>
          <div className={styles.dividerLine} />
        </div>
      )
      lastPhase = phase
    }

    const isHome = e.team.id === homeTeamId
    rows.push(
      <div key={e.id} className={`${styles.row} ${isHome ? styles.rowReverse : ''}`}>
        <span className={styles.icon}>{EVENT_ICONS[e.type] ?? '•'}</span>
        <div className={`${styles.body} ${!isHome ? styles.bodyRight : ''}`}>
          <p className={styles.primary}>
            {e.primaryUser?.displayName ?? '—'}
            {e.type === 'OWN_GOAL' && <span className={styles.ownGoal}> (OG)</span>}
          </p>
          {e.type === 'SUBSTITUTION' && e.secondaryUser ? (
            <p className={styles.secondary}>↑ {e.secondaryUser.displayName} · {e.team.name}</p>
          ) : (e.type === 'GOAL' || e.type === 'EXTRA_TIME_GOAL') && e.secondaryUser ? (
            <p className={styles.secondary}>assist: {e.secondaryUser.displayName} · {e.team.name}</p>
          ) : (
            <p className={styles.secondary}>{e.team.name}</p>
          )}
        </div>
        <span className={styles.minute}>{e.minute}&apos;</span>
        {(canEdit || canDelete) && (
          <div className={`${styles.actions} ${!isHome ? styles.actionsReverse : ''}`}>
            {canEdit && (
              <IconButton size="small" onClick={() => openEdit(e)} title="Edit event">
                <EditIcon fontSize="inherit" />
              </IconButton>
            )}
            {canDelete && (
              <IconButton size="small" onClick={() => setDeleteEvent(e)} title="Delete event" color="error">
                <DeleteIcon fontSize="inherit" />
              </IconButton>
            )}
          </div>
        )}
      </div>
    )
  })

  return (
    <>
      <div>{rows}</div>

      {/* Delete confirmation */}
      <Dialog open={!!deleteEvent} onClose={() => setDeleteEvent(null)} maxWidth="xs" fullWidth>
        <DialogTitle>Delete Event</DialogTitle>
        <DialogContent>
          {deleteEvent && (
            <p>
              Delete <strong>{EVENT_LABELS[deleteEvent.type] ?? deleteEvent.type}</strong> at{' '}
              <strong>{deleteEvent.minute}&apos;</strong>
              {deleteEvent.primaryUser && (
                <>
                  {' '}
                  by <strong>{deleteEvent.primaryUser.displayName}</strong>
                </>
              )}
              ? This cannot be undone.
            </p>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteEvent(null)}>Cancel</Button>
          <Button color="error" variant="contained" onClick={confirmDelete} disabled={deleteMutation.isPending}>
            {deleteMutation.isPending ? 'Deleting…' : 'Delete Event'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Edit event */}
      <Dialog open={!!editEvent} onClose={() => setEditEvent(null)} maxWidth="xs" fullWidth>
        <DialogTitle>Edit Event</DialogTitle>
        <form onSubmit={handleSubmit(onSubmitEdit)}>
          <DialogContent>
            <Stack spacing={2}>
              <Stack direction="row" spacing={2}>
                <Controller
                  name="type"
                  control={control}
                  render={({ field }) => (
                    <TextField {...field} select label="Event Type" fullWidth size="small">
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

              {homeTeam && awayTeam && (
                <Controller
                  name="teamId"
                  control={control}
                  render={({ field }) => (
                    <TextField {...field} select label="Team" fullWidth size="small">
                      <MenuItem value="">Select team…</MenuItem>
                      <MenuItem value={homeTeam.id}>{homeTeam.name}</MenuItem>
                      <MenuItem value={awayTeam.id}>{awayTeam.name}</MenuItem>
                    </TextField>
                  )}
                />
              )}

              {watchTeamId && editTeamPlayers.length > 0 && (
                <Controller
                  name="primaryUserId"
                  control={control}
                  render={({ field }) => (
                    <TextField
                      {...field}
                      select
                      fullWidth
                      size="small"
                      label={
                        watchType === 'SUBSTITUTION' ? 'Player Out' : watchType.includes('GOAL') ? 'Scorer' : 'Player'
                      }
                    >
                      <MenuItem value="">— None —</MenuItem>
                      {editTeamPlayers.map((p) => (
                        <MenuItem key={p.id} value={p.id}>
                          #{p.jerseyNumber} {p.displayName}
                        </MenuItem>
                      ))}
                    </TextField>
                  )}
                />
              )}

              {watchTeamId && needsSecondary && editTeamPlayers.length > 0 && (
                <Controller
                  name="secondaryUserId"
                  control={control}
                  render={({ field }) => (
                    <TextField
                      {...field}
                      select
                      fullWidth
                      size="small"
                      label={watchType === 'SUBSTITUTION' ? 'Player In' : 'Assist (optional)'}
                    >
                      <MenuItem value="">— None —</MenuItem>
                      {editTeamPlayers.map((p) => (
                        <MenuItem key={p.id} value={p.id}>
                          #{p.jerseyNumber} {p.displayName}
                        </MenuItem>
                      ))}
                    </TextField>
                  )}
                />
              )}
            </Stack>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setEditEvent(null)}>Cancel</Button>
            <Button type="submit" variant="contained" disabled={updateMutation.isPending}>
              {updateMutation.isPending ? 'Saving…' : 'Save Changes'}
            </Button>
          </DialogActions>
        </form>
      </Dialog>
    </>
  )
}
