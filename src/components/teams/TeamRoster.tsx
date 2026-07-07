import { useState } from 'react'
import { useSnackbar } from 'notistack'
import {
  Avatar,
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  Typography,
} from '@mui/material'
import PersonRemoveIcon from '@mui/icons-material/PersonRemove'
import StarIcon from '@mui/icons-material/Star'
import { useRemoveMemberMutation, type TeamMember } from '@/hooks/queries/teams'
import styles from './TeamRoster.module.scss'

const POSITION_LABELS: Record<string, string> = { GK: 'GK', DEF: 'DEF', MID: 'MID', FWD: 'FWD' }
const POS_ORDER = ['GK', 'DEF', 'MID', 'FWD']

interface Props {
  teamId: string
  members: TeamMember[]
  isOwner: boolean
  ownerId: string
}

export function TeamRoster({ teamId, members, isOwner, ownerId }: Props) {
  const { enqueueSnackbar } = useSnackbar()
  const [confirmRemove, setConfirmRemove] = useState<{ userId: string; name: string } | null>(null)
  const removeMutation = useRemoveMemberMutation()

  function handleRemove() {
    if (!confirmRemove) return
    const { userId, name } = confirmRemove
    removeMutation.mutate(
      { teamId, userId },
      {
        onSuccess: () => {
          enqueueSnackbar(`${name} removed`, { variant: 'success' })
          setConfirmRemove(null)
        },
        onError: (err: unknown) => {
          const message =
            (err as { response?: { data?: { error?: string } } })?.response?.data?.error ??
            'Failed to remove member'
          enqueueSnackbar(message, { variant: 'error' })
        },
      }
    )
  }

  const sorted = [...members].sort((a, b) => {
    if (a.role === 'CAPTAIN') return -1
    if (b.role === 'CAPTAIN') return 1
    if (a.role === 'VICE_CAPTAIN') return -1
    if (b.role === 'VICE_CAPTAIN') return 1
    const pa = POS_ORDER.indexOf(a.user.position ?? '')
    const pb = POS_ORDER.indexOf(b.user.position ?? '')
    if (pa !== pb) return (pa === -1 ? 99 : pa) - (pb === -1 ? 99 : pb)
    return (a.jerseyNumber ?? 99) - (b.jerseyNumber ?? 99)
  })

  if (members.length === 0) {
    return (
      <Box className={styles.empty}>
        <Typography variant="body2" color="text.secondary">
          No members yet.
        </Typography>
      </Box>
    )
  }

  return (
    <div className={styles.roster}>
      {sorted.map((m) => (
        <div key={m.userId} className={styles.row}>
          <div
            className={styles.jersey}
            data-role={m.role === 'CAPTAIN' ? 'captain' : m.role === 'VICE_CAPTAIN' ? 'vice' : 'player'}
          >
            {m.jerseyNumber ?? '—'}
          </div>

          <Avatar src={m.user.avatarUrl ?? undefined} sx={{ width: 32, height: 32, fontSize: 13 }}>
            {m.user.displayName.charAt(0)}
          </Avatar>

          <div className={styles.info}>
            <span className={styles.name}>{m.user.displayName}</span>
            {m.user.position && <span className={styles.position}>{POSITION_LABELS[m.user.position]}</span>}
          </div>

          {m.role === 'CAPTAIN' && (
            <Chip
              icon={<StarIcon sx={{ fontSize: 13 }} />}
              label="Captain"
              size="small"
              className={styles.captainChip}
            />
          )}
          {m.role === 'VICE_CAPTAIN' && (
            <Chip
              icon={<StarIcon sx={{ fontSize: 13 }} />}
              label="Vice Cap"
              size="small"
              variant="outlined"
              className={styles.viceChip}
            />
          )}

          {isOwner && m.userId !== ownerId && (
            <IconButton
              size="small"
              className={styles.removeBtn}
              onClick={() => setConfirmRemove({ userId: m.userId, name: m.user.displayName })}
            >
              <PersonRemoveIcon sx={{ fontSize: 16 }} />
            </IconButton>
          )}
        </div>
      ))}

      <Dialog open={!!confirmRemove} onClose={() => setConfirmRemove(null)} maxWidth="xs" fullWidth>
        <DialogTitle>Remove Player</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary">
            Remove <strong>{confirmRemove?.name}</strong> from the team?
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setConfirmRemove(null)} color="inherit">
            Cancel
          </Button>
          <Button onClick={handleRemove} color="error" variant="contained" disabled={removeMutation.isPending}>
            {removeMutation.isPending ? 'Removing…' : 'Remove'}
          </Button>
        </DialogActions>
      </Dialog>
    </div>
  )
}
