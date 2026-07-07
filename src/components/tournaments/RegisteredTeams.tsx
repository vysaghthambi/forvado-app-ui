import { Link } from 'react-router-dom'
import type { TournamentTeamEntry } from '@/hooks/queries/tournaments'
import styles from './RegisteredTeams.module.scss'

interface Props {
  teams: TournamentTeamEntry[]
}

export function RegisteredTeams({ teams }: Props) {
  if (teams.length === 0) {
    return (
      <div className={styles.empty}>
        <span style={{ fontSize: 28, opacity: 0.35 }}>👥</span>
        <span>No teams registered yet.</span>
      </div>
    )
  }

  return (
    <div className={styles.grid}>
      {teams.map(({ team, group }) => {
        const colour = team.homeColour ?? '#2d3050'
        const initials = team.name.slice(0, 3).toUpperCase()

        return (
          <Link key={team.id} to={`/teams/${team.id}`} className={styles.row}>
            <div className={styles.badge} style={{ background: `${colour}33`, border: `1px solid ${colour}55`, color: colour }}>
              {initials}
            </div>
            <div className={styles.info}>
              <div className={styles.name}>{team.name}</div>
              {group && <div className={styles.group}>Group {group.name}</div>}
            </div>
          </Link>
        )
      })}
    </div>
  )
}
