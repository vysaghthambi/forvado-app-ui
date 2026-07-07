import { Button, Stack } from '@mui/material'
import { useSnackbar } from 'notistack'
import {
  useAdvancePhaseMutation,
  useExtraTimeMutation,
  usePenaltyShootoutMutation,
  type MatchStatus,
} from '@/hooks/queries/matches'
import styles from './PhaseControl.module.scss'

const NEXT_LABEL: Partial<Record<MatchStatus, string>> = {
  SCHEDULED: 'Start Match (Kick Off)',
  FIRST_HALF: 'Half Time',
  HALF_TIME: 'Second Half',
  SECOND_HALF: 'Full Time',
  FULL_TIME: 'Complete Match (Normal Time)',
  EXTRA_TIME_FIRST_HALF: 'Extra Time Half Time',
  EXTRA_TIME_HALF_TIME: 'Extra Time Second Half',
  EXTRA_TIME_SECOND_HALF: 'Extra Time Full Time',
  EXTRA_TIME_FULL_TIME: 'Complete Match (After Extra Time)',
  PENALTY_SHOOTOUT: 'Complete Match (After Penalties)',
}

const CAN_GO_EXTRA: MatchStatus[] = ['FULL_TIME']
const CAN_GO_PENALTIES: MatchStatus[] = ['FULL_TIME', 'EXTRA_TIME_FULL_TIME']
const TERMINAL: MatchStatus[] = ['COMPLETED', 'CANCELLED', 'POSTPONED']

interface Props {
  matchId: string
  tournamentId?: string
  status: MatchStatus
  /**
   * Judgment call: the backend rejects "Start Match" from SCHEDULED unless the tournament is
   * ONGOING and both sides have a full lineup — the original Next.js UI just fired the request
   * and surfaced the resulting error toast. We additionally know lineup completeness client-side
   * (already fetched for the lineup panels), so we proactively disable the button and explain why,
   * to save a round trip. The backend remains the source of truth either way.
   */
  canStart?: boolean
  startBlockedReason?: string
}

function errorMessage(err: unknown, fallback: string) {
  return (err as { response?: { data?: { error?: string } } })?.response?.data?.error ?? fallback
}

export function PhaseControl({ matchId, tournamentId, status, canStart = true, startBlockedReason }: Props) {
  const { enqueueSnackbar } = useSnackbar()
  const advanceMutation = useAdvancePhaseMutation(matchId, tournamentId)
  const extraTimeMutation = useExtraTimeMutation(matchId, tournamentId)
  const penaltiesMutation = usePenaltyShootoutMutation(matchId, tournamentId)

  const anyPending = advanceMutation.isPending || extraTimeMutation.isPending || penaltiesMutation.isPending

  function advance() {
    advanceMutation.mutate(undefined, {
      onSuccess: () => enqueueSnackbar('Phase updated', { variant: 'success' }),
      onError: (err) => enqueueSnackbar(errorMessage(err, 'Failed to advance phase'), { variant: 'error' }),
    })
  }

  function goExtraTime() {
    extraTimeMutation.mutate(undefined, {
      onSuccess: () => enqueueSnackbar('Extra time started', { variant: 'success' }),
      onError: (err) => enqueueSnackbar(errorMessage(err, 'Failed to start extra time'), { variant: 'error' }),
    })
  }

  function goPenalties() {
    penaltiesMutation.mutate(undefined, {
      onSuccess: () => enqueueSnackbar('Penalty shootout started', { variant: 'success' }),
      onError: (err) => enqueueSnackbar(errorMessage(err, 'Failed to start penalty shootout'), { variant: 'error' }),
    })
  }

  if (TERMINAL.includes(status)) {
    return (
      <div className={styles.terminal}>
        <p className={styles.terminalText}>Match is {status.toLowerCase()}.</p>
      </div>
    )
  }

  const nextLabel = NEXT_LABEL[status]
  const startDisabled = status === 'SCHEDULED' && !canStart

  return (
    <div className={styles.card}>
      <span className={styles.title}>Phase Control</span>

      <Stack spacing={1.25}>
        {nextLabel && (
          <Button variant="contained" fullWidth onClick={advance} disabled={anyPending || startDisabled}>
            {advanceMutation.isPending ? 'Updating…' : `→ ${nextLabel}`}
          </Button>
        )}
        {startDisabled && startBlockedReason && <span className={styles.note}>{startBlockedReason}</span>}

        {CAN_GO_EXTRA.includes(status) && (
          <Button variant="outlined" fullWidth onClick={goExtraTime} disabled={anyPending}>
            {extraTimeMutation.isPending ? 'Updating…' : '→ Extra Time'}
          </Button>
        )}

        {CAN_GO_PENALTIES.includes(status) && (
          <Button
            variant="outlined"
            fullWidth
            color="warning"
            onClick={goPenalties}
            disabled={anyPending}
          >
            {penaltiesMutation.isPending ? 'Updating…' : '→ Penalty Shootout'}
          </Button>
        )}
      </Stack>
    </div>
  )
}
