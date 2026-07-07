import { Link } from 'react-router-dom'
import { Box, Typography } from '@mui/material'
import { CreateTeamForm } from '@/components/teams/CreateTeamForm'
import styles from './TeamNewPage.module.scss'

export function TeamNewPage() {
  return (
    <Box className={styles.page}>
      <div className={styles.breadcrumb}>
        <Link to="/teams" className={styles.breadcrumbLink}>
          Teams
        </Link>
        <span className={styles.breadcrumbSep}>/</span>
        <span className={styles.breadcrumbCurrent}>Create Team</span>
      </div>

      <div>
        <Typography className={styles.title}>Create Team</Typography>
        <Typography className={styles.subtitle}>Set up your team profile, banner and home colour.</Typography>
      </div>

      <CreateTeamForm />
    </Box>
  )
}
