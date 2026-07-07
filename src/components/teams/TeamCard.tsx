import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Avatar, Chip, Typography } from '@mui/material'
import GroupsIcon from '@mui/icons-material/Groups'
import type { TeamSummary } from '@/hooks/queries/teams'
import styles from './TeamCard.module.scss'

function getInitials(name: string) {
  return name
    .split(' ')
    .slice(0, 2)
    .map((w) => w[0] ?? '')
    .join('')
    .toUpperCase()
}

interface TeamCardProps {
  team: TeamSummary
  /** Optional slot rendered in the footer (e.g. a "Request to Join" button). */
  footerAction?: ReactNode
}

export function TeamCard({ team, footerAction }: TeamCardProps) {
  const colour = team.homeColour ?? '#2d3050'

  return (
    <Link to={`/teams/${team.id}`} className={styles.card}>
      <div className={styles.strip} style={{ background: colour }} />

      <div className={styles.body}>
        <div className={styles.headerRow}>
          <Avatar
            src={team.badgeUrl ?? undefined}
            variant="rounded"
            sx={{
              width: 48,
              height: 48,
              borderRadius: '12px',
              bgcolor: `${colour}33`,
              color: colour,
              fontWeight: 700,
              fontSize: 15,
              border: `1px solid ${colour}55`,
            }}
          >
            {getInitials(team.name)}
          </Avatar>
          <div className={styles.info}>
            <Typography className={styles.name} noWrap>
              {team.name}
            </Typography>
            <Typography className={styles.owner} noWrap>
              by {team.owner.displayName}
            </Typography>
          </div>
        </div>

        {team.description && <Typography className={styles.desc}>{team.description}</Typography>}

        <div className={styles.footer}>
          <span className={styles.members}>
            <GroupsIcon sx={{ fontSize: 14 }} />
            {team._count.members} member{team._count.members !== 1 ? 's' : ''}
          </span>
          {team.isAcceptingRequests && <Chip label="Open" size="small" className={styles.openChip} />}
        </div>

        {footerAction && <div className={styles.actionRow}>{footerAction}</div>}
      </div>
    </Link>
  )
}
