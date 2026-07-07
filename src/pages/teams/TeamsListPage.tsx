import { Link } from 'react-router-dom'
import { Box, Button } from '@mui/material'
import AddIcon from '@mui/icons-material/Add'
import { useAuth } from '@/hooks/auth/useAuth'
import { TeamJoinSearch } from '@/components/teams/TeamJoinSearch'
import styles from './TeamsListPage.module.scss'

export function TeamsListPage() {
  const { profile } = useAuth()
  const canCreateTeam = profile?.role === 'ADMIN' || profile?.role === 'TEAM_OWNER'

  return (
    <Box className={styles.page}>
      <div className={styles.head}>
        <div>
          <h1 className={styles.title}>Teams</h1>
          <p className={styles.subtitle}>Discover teams, or create your own.</p>
        </div>
        {canCreateTeam && (
          <Button component={Link} to="/teams/new" variant="contained" startIcon={<AddIcon />}>
            Create Team
          </Button>
        )}
      </div>

      <TeamJoinSearch />
    </Box>
  )
}
