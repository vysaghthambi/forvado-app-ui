import { useMemo } from 'react'
import { Box, CircularProgress } from '@mui/material'
import { useAuth } from '@/hooks/auth/useAuth'
import { useAdminUsers } from '@/hooks/queries/users'
import { AdminUsersTable } from '@/components/admin/AdminUsersTable'
import styles from './AdminPage.module.scss'

export function AdminPage() {
  const { profile } = useAuth()
  // Note: the ported backend has no dedicated "user stats" endpoint (the
  // original Next.js page ran four separate prisma.user.count() queries
  // across the *entire* users table). We approximate the KPI counts here by
  // tallying role values from the fetched user list (limit 200, mirroring
  // the original page's `take: 200` for the table) — accurate as long as
  // total users <= 200.
  const { data, isLoading } = useAdminUsers({ limit: 200 })
  const users = data?.users ?? []

  const kpis = useMemo(() => {
    const adminCount = users.filter((u) => u.role === 'ADMIN').length
    const ownerCount = users.filter((u) => u.role === 'TEAM_OWNER').length
    const playerCount = users.filter((u) => u.role === 'PLAYER').length
    return [
      { label: 'Total Users', value: data?.total ?? users.length, sub: 'Across all roles', accent: 'var(--accent-clr)' },
      { label: 'Admins', value: adminCount, sub: 'Full platform access', accent: 'var(--blue)' },
      { label: 'Team Owners', value: ownerCount, sub: 'Own and manage teams', accent: 'var(--green)' },
      { label: 'Players', value: playerCount, sub: 'Active participants', accent: 'var(--muted-clr)' },
    ]
  }, [users, data?.total])

  return (
    <div className={styles.page}>
      <div>
        <h1 className={styles.headTitle}>Admin Panel</h1>
        <p className={styles.headSub}>Manage all users and their roles across the platform.</p>
      </div>

      <div className={styles.kpiGrid}>
        {kpis.map((k) => (
          <div key={k.label} className={styles.kpiCard}>
            <div className={styles.kpiStrip} style={{ background: k.accent }} />
            <div className={styles.kpiLabel}>{k.label}</div>
            <div className={styles.kpiValue}>{k.value}</div>
            <div className={styles.kpiSub}>{k.sub}</div>
          </div>
        ))}
      </div>

      {isLoading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
          <CircularProgress size={24} />
        </Box>
      ) : (
        <AdminUsersTable users={users} currentUserId={profile?.id ?? ''} />
      )}
    </div>
  )
}
