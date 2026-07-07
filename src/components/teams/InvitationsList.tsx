import { useSnackbar } from 'notistack'
import { Avatar, Box, Chip, CircularProgress, IconButton, Typography } from '@mui/material'
import CheckIcon from '@mui/icons-material/Check'
import CloseIcon from '@mui/icons-material/Close'
import { useTeamInvitations, useRespondToInvitationMutation, type TeamInvitation } from '@/hooks/queries/teams'
import styles from './InvitationsList.module.scss'

const POSITION_LABELS: Record<string, string> = { GK: 'GK', DEF: 'DEF', MID: 'MID', FWD: 'FWD' }

interface Props {
  teamId: string
}

export function InvitationsList({ teamId }: Props) {
  const { enqueueSnackbar } = useSnackbar()
  const { data: invitations, isLoading } = useTeamInvitations(teamId)
  const respondMutation = useRespondToInvitationMutation()

  function respond(invId: string, action: 'ACCEPT' | 'REJECT') {
    respondMutation.mutate(
      { teamId, invId, action },
      {
        onSuccess: () => {
          enqueueSnackbar(action === 'ACCEPT' ? 'Player added to team!' : 'Request declined', {
            variant: 'success',
          })
        },
        onError: (err: unknown) => {
          const message =
            (err as { response?: { data?: { error?: string } } })?.response?.data?.error ?? 'Action failed'
          enqueueSnackbar(message, { variant: 'error' })
        },
      }
    )
  }

  if (isLoading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
        <CircularProgress size={24} />
      </Box>
    )
  }

  const items = invitations ?? []
  const joinRequests = items.filter((i) => i.type === 'JOIN_REQUEST')
  const sentInvites = items.filter((i) => i.type === 'INVITE')
  const acting = respondMutation.isPending ? respondMutation.variables?.invId : undefined

  function Section({ title, list }: { title: string; list: TeamInvitation[] }) {
    if (list.length === 0) return null
    return (
      <div className={styles.section}>
        <Typography className={styles.sectionLabel}>{title}</Typography>
        <div className={styles.list}>
          {list.map((inv) => (
            <div key={inv.id} className={styles.row}>
              <Avatar src={inv.user.avatarUrl ?? undefined} sx={{ width: 40, height: 40 }}>
                {inv.user.displayName.charAt(0)}
              </Avatar>
              <div className={styles.info}>
                <Typography className={styles.name} noWrap>
                  {inv.user.displayName}
                </Typography>
                <div className={styles.badges}>
                  {inv.user.jerseyNumber && (
                    <Typography variant="caption" color="text.secondary">
                      #{inv.user.jerseyNumber}
                    </Typography>
                  )}
                  {inv.user.position && (
                    <Chip label={POSITION_LABELS[inv.user.position]} size="small" className={styles.posChip} />
                  )}
                </div>
              </div>
              <div className={styles.actions}>
                <IconButton
                  size="small"
                  className={styles.rejectBtn}
                  onClick={() => respond(inv.id, 'REJECT')}
                  disabled={acting === inv.id}
                >
                  <CloseIcon fontSize="small" />
                </IconButton>
                <IconButton
                  size="small"
                  className={styles.acceptBtn}
                  onClick={() => respond(inv.id, 'ACCEPT')}
                  disabled={acting === inv.id}
                >
                  <CheckIcon fontSize="small" />
                </IconButton>
              </div>
            </div>
          ))}
        </div>
      </div>
    )
  }

  if (items.length === 0) {
    return (
      <Box sx={{ textAlign: 'center', py: 8 }}>
        <Typography color="text.secondary" variant="body2">
          No pending invitations or requests.
        </Typography>
      </Box>
    )
  }

  return (
    <div className={styles.wrapper}>
      <Section title="Join Requests" list={joinRequests} />
      <Section title="Sent Invitations (Pending)" list={sentInvites} />
    </div>
  )
}
