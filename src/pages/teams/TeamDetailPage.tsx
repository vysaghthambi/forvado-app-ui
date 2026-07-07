import { Link, useParams } from 'react-router-dom'
import { Avatar, Box, Button, Chip, CircularProgress, Typography } from '@mui/material'
import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import GroupsIcon from '@mui/icons-material/Groups'
import MailIcon from '@mui/icons-material/Mail'
import { useAuth } from '@/hooks/auth/useAuth'
import { useTeam } from '@/hooks/queries/teams'
import { TeamRoster } from '@/components/teams/TeamRoster'
import { InvitePlayerDialog } from '@/components/teams/InvitePlayerDialog'
import { JoinRequestButton } from '@/components/teams/JoinRequestButton'
import styles from './TeamDetailPage.module.scss'

function getInitials(name: string) {
  return name
    .split(' ')
    .slice(0, 2)
    .map((w) => w[0] ?? '')
    .join('')
    .toUpperCase()
}

export function TeamDetailPage() {
  const { id } = useParams<{ id: string }>()
  const { profile } = useAuth()
  const { data: team, isLoading, isError } = useTeam(id)

  if (isLoading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
        <CircularProgress />
      </Box>
    )
  }

  if (isError || !team) {
    return (
      <Box sx={{ textAlign: 'center', py: 8 }}>
        <Typography color="text.secondary">Team not found.</Typography>
      </Box>
    )
  }

  const isOwner = profile?.id === team.ownerId || profile?.role === 'ADMIN'
  const isMember = team.members.some((m) => m.userId === profile?.id)
  const memberCount = team.members.length
  const colour = team.homeColour ?? '#2d3050'

  return (
    <div className={styles.page}>
      <Button component={Link} to="/teams" startIcon={<ArrowBackIcon />} color="inherit" size="small" className={styles.backBtn}>
        Back to Teams
      </Button>

      <div className={styles.headerCard}>
        <div className={styles.strip} style={{ background: colour }} />
        <div className={styles.headerBody}>
          <div className={styles.headerRow}>
            <Avatar
              src={team.badgeUrl ?? undefined}
              variant="rounded"
              sx={{
                width: 80,
                height: 80,
                borderRadius: '16px',
                bgcolor: `${colour}33`,
                color: colour,
                fontWeight: 700,
                fontSize: 24,
                border: `1px solid ${colour}55`,
              }}
            >
              {getInitials(team.name)}
            </Avatar>

            <div className={styles.info}>
              <div className={styles.nameRow}>
                <Typography className={styles.name}>{team.name}</Typography>
                {team.isAcceptingRequests && <Chip label="Open to Join" size="small" className={styles.openChip} />}
              </div>
              <Typography className={styles.meta}>
                <GroupsIcon sx={{ fontSize: 14 }} /> {memberCount} member{memberCount !== 1 ? 's' : ''} &nbsp;·&nbsp;
                by {team.owner.displayName}
              </Typography>
              {team.description && <Typography className={styles.desc}>{team.description}</Typography>}
            </div>
          </div>

          <div className={styles.actionsRow}>
            {isOwner && <InvitePlayerDialog teamId={team.id} memberUserIds={team.members.map((m) => m.userId)} />}
            {isOwner && (
              <Button
                component={Link}
                to={`/teams/${team.id}/invitations`}
                variant="outlined"
                size="small"
                startIcon={<MailIcon />}
              >
                Invitations
              </Button>
            )}
            {!isOwner && !isMember && <JoinRequestButton teamId={team.id} isAccepting={team.isAcceptingRequests} />}
          </div>
        </div>
      </div>

      <div className={styles.rosterSection}>
        <Typography className={styles.sectionLabel}>Roster</Typography>
        <TeamRoster teamId={team.id} members={team.members} isOwner={isOwner} ownerId={team.ownerId} />
      </div>
    </div>
  )
}
