import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/axios'
import type { Profile } from '@/hooks/auth/useAuth'

export interface UpdateProfileInput {
  displayName?: string
  // Note: the backend's PATCH /api/users/me schema only accepts these as a
  // present enum/number value or omitted entirely — it does not accept
  // `null` for position/jerseyNumber (unlike dateOfBirth/avatarUrl, which
  // are nullable). So there is currently no way to *clear* a previously-set
  // position or jersey number via this endpoint.
  position?: 'GK' | 'DEF' | 'MID' | 'FWD'
  jerseyNumber?: number
  dateOfBirth?: string | null
}

/** PATCH /api/users/me — update the current user's own profile. */
export function useUpdateProfileMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (input: UpdateProfileInput) => {
      const { data } = await api.patch<{ user: Profile }>('/api/users/me', input)
      return data.user
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['me'] })
    },
  })
}

export type Role = 'PLAYER' | 'TEAM_OWNER' | 'ADMIN'

export interface AdminUser {
  id: string
  displayName: string
  email: string
  role: Role
  position: 'GK' | 'DEF' | 'MID' | 'FWD' | null
  jerseyNumber: number | null
  avatarUrl: string | null
  profileComplete: boolean
  createdAt: string
  _count: { teamMemberships: number }
}

export interface AdminUsersResponse {
  users: AdminUser[]
  total: number
  page: number
  limit: number
}

/** GET /api/users — admin-only list of all users. */
export function useAdminUsers(params: { page?: number; limit?: number; q?: string; role?: Role | '' } = {}) {
  return useQuery({
    queryKey: ['users', 'admin-list', params],
    queryFn: async () => {
      const { data } = await api.get<AdminUsersResponse>('/api/users', {
        params: { page: params.page ?? 1, limit: params.limit ?? 200, q: params.q || undefined, role: params.role || undefined },
      })
      return data
    },
  })
}

/** PATCH /api/users/:id/role — admin changes a user's role. */
export function useUpdateUserRoleMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, role }: { id: string; role: Role }) => {
      const { data } = await api.patch<{ user: AdminUser }>(`/api/users/${id}/role`, { role })
      return data.user
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users', 'admin-list'] })
    },
  })
}
