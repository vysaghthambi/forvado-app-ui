import { Link } from 'react-router-dom'
import { format } from 'date-fns'
import { FORMAT_LABEL, TOURNAMENT_STATUS_TAG } from '@/lib/labels'
import type { Tournament } from '@/hooks/queries/tournaments'
import styles from './TournamentCard.module.scss'

interface Props {
  tournament: Pick<
    Tournament,
    'id' | 'name' | 'format' | 'status' | 'startDate' | 'endDate' | 'venue' | 'maxTeams' | 'isPublished'
  > & { _count?: { teams: number; matches: number } }
}

export function TournamentCard({ tournament: t }: Props) {
  const tag = TOURNAMENT_STATUS_TAG[t.status]
  const isDraft = t.status === 'DRAFT'
  const isCompleted = t.status === 'COMPLETED'

  const dateRange = `${format(new Date(t.startDate), 'MMM d')} – ${format(new Date(t.endDate), 'MMM d, yyyy')}`

  return (
    <Link
      to={`/tournaments/${t.id}`}
      className={`${styles.card} ${isDraft ? styles.draft : ''} ${isCompleted ? styles.completed : ''}`}
    >
      <div className={styles.head}>
        <div style={{ minWidth: 0 }}>
          <div className={styles.name}>{t.name}</div>
          <div className={styles.meta}>
            {FORMAT_LABEL[t.format] ?? t.format}
            {t._count ? ` · ${t._count.teams}/${t.maxTeams} teams` : ''}
          </div>
        </div>
        {tag && (
          <span className={styles.tag} style={{ color: tag.color, background: tag.bg }}>
            {tag.label}
          </span>
        )}
      </div>

      {isDraft && <div className={styles.draftNotice}>Setup incomplete &mdash; add teams &amp; schedule to publish.</div>}

      <div className={styles.footer}>
        <span>{dateRange}</span>
        {t.venue && <span className={styles.venue}>{t.venue}</span>}
      </div>
    </Link>
  )
}
