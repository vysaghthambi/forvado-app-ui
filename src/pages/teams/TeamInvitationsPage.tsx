import { Link, useParams } from 'react-router-dom'
import { Box, CircularProgress, IconButton, Typography } from '@mui/material'
import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import { useTeam } from '@/hooks/queries/teams'
import { InvitationsList } from '@/components/teams/InvitationsList'
import styles from './TeamInvitationsPage.module.scss'

export function TeamInvitationsPage() {
  const { id } = useParams<{ id: string }>()
  const { data: team, isLoading, isError } = useTeam(id)

  if (isLoading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
        <CircularProgress />
      </Box>
    )
  }

  if (isError || !team || !id) {
    return (
      <Box sx={{ textAlign: 'center', py: 8 }}>
        <Typography color="text.secondary">Team not found.</Typography>
      </Box>
    )
  }

  return (
    <div className={styles.page}>
      <div className={styles.head}>
        <IconButton component={Link} to={`/teams/${id}`} size="small">
          <ArrowBackIcon fontSize="small" />
        </IconButton>
        <div>
          <Typography className={styles.title}>Invitations & Requests</Typography>
          <Typography className={styles.subtitle}>{team.name}</Typography>
        </div>
      </div>

      <InvitationsList teamId={id} />
    </div>
  )
}
