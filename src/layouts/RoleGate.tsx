import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '@/hooks/auth/useAuth'

const ROLE_HIERARCHY = { PLAYER: 0, TEAM_OWNER: 1, ADMIN: 2 } as const

interface RoleGateProps {
  minimumRole: keyof typeof ROLE_HIERARCHY
  redirectTo?: string
}

export function RoleGate({ minimumRole, redirectTo = '/dashboard' }: RoleGateProps) {
  const { profile } = useAuth()

  if (!profile || ROLE_HIERARCHY[profile.role] < ROLE_HIERARCHY[minimumRole]) {
    return <Navigate to={redirectTo} replace />
  }

  return <Outlet />
}
