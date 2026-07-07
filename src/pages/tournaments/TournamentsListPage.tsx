import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { useSearchParams } from 'react-router-dom'
import { Box, CircularProgress, Skeleton, Stack } from '@mui/material'
import AddIcon from '@mui/icons-material/Add'
import { useAuth } from '@/hooks/auth/useAuth'
import { useTournaments } from '@/hooks/queries/tournaments'
import { TournamentsList } from '@/components/tournaments/TournamentsList'
import type { FilterTab } from '@/components/tournaments/TournamentFilterTabs'
import styles from './TournamentsListPage.module.scss'

const TAB_VALUES = ['all', 'ongoing', 'upcoming', 'completed', 'draft']

export function TournamentsListPage() {
  const { profile } = useAuth()
  const { data: tournaments, isPending, isError } = useTournaments()
  const [searchParams, setSearchParams] = useSearchParams()

  const isAdmin = profile?.role === 'ADMIN'

  const { tabs, defaultTab } = useMemo(() => {
    const list = tournaments ?? []
    const counts = {
      all: list.length,
      ongoing: list.filter((t) => t.status === 'ONGOING').length,
      upcoming: list.filter((t) => t.status === 'UPCOMING').length,
      completed: list.filter((t) => t.status === 'COMPLETED').length,
      draft: list.filter((t) => t.status === 'DRAFT').length,
    }

    const builtTabs: FilterTab[] = [
      { value: 'all', label: 'All', count: counts.all },
      { value: 'ongoing', label: 'Ongoing', count: counts.ongoing },
      { value: 'upcoming', label: 'Upcoming', count: counts.upcoming },
      { value: 'completed', label: 'Completed', count: counts.completed },
      ...(isAdmin ? [{ value: 'draft', label: 'Draft', count: counts.draft }] : []),
    ]

    const computedDefault =
      counts.ongoing > 0 ? 'ongoing' : counts.upcoming > 0 ? 'upcoming' : counts.completed > 0 ? 'completed' : 'all'

    return { tabs: builtTabs, defaultTab: computedDefault }
  }, [tournaments, isAdmin])

  const tabParam = searchParams.get('tab')
  const activeTab = tabParam && TAB_VALUES.includes(tabParam) ? tabParam : defaultTab

  function handleTabChange(value: string) {
    const next = new URLSearchParams(searchParams)
    next.set('tab', value)
    setSearchParams(next)
  }

  return (
    <div className={styles.page}>
      <div className={styles.headRow}>
        <div>
          <h1 className={styles.title}>Tournaments</h1>
          <p className={styles.subtitle}>All tournaments across the platform.</p>
        </div>

        {isAdmin && (
          <Link to="/tournaments/new" className={styles.createBtn}>
            <AddIcon sx={{ fontSize: 16 }} /> Create Tournament
          </Link>
        )}
      </div>

      {isPending ? (
        <Stack spacing={2}>
          <Skeleton variant="rounded" width={280} height={38} />
          <Box
            sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: '13px' }}
          >
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} variant="rounded" height={120} />
            ))}
          </Box>
        </Stack>
      ) : isError ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
          <CircularProgress size={20} />
        </Box>
      ) : (tournaments ?? []).length === 0 ? (
        <div className={styles.empty}>
          <span style={{ fontSize: 36, opacity: 0.3 }}>🏆</span>
          <span className={styles.emptyText}>No tournaments available yet.</span>
          {isAdmin && (
            <Link to="/tournaments/new" className={styles.emptyLink}>
              Create your first tournament
            </Link>
          )}
        </div>
      ) : (
        <TournamentsList tournaments={tournaments ?? []} tabs={tabs} activeTab={activeTab} onTabChange={handleTabChange} />
      )}
    </div>
  )
}
