import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/axios'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type Position = 'GK' | 'DEF' | 'MID' | 'FWD'

export interface TeamOwner {
  id: string
  displayName: string
  avatarUrl: string | null
}

export interface TeamSummary {
  id: string
  name: string
  description: string | null
  homeColour: string | null
  shortCode: string | null
  badgeUrl: string | null
  isAcceptingRequests: boolean
  ownerId: string
  createdAt: string
  owner: TeamOwner
  _count: { members: number }
}

export interface TeamMember {
  userId: string
  role: 'CAPTAIN' | 'VICE_CAPTAIN' | 'PLAYER'
  jerseyNumber: number | null
  status: string
  user: {
    id: string
    displayName: string
    avatarUrl: string | null
    position: Position | null
  }
}

export interface TeamDetail {
  id: string
  name: string
  description: string | null
  homeColour: string | null
  shortCode: string | null
  badgeUrl: string | null
  isAcceptingRequests: boolean
  ownerId: string
  createdAt: string
  owner: TeamOwner
  members: TeamMember[]
}

export interface TeamInvitation {
  id: string
  type: 'INVITE' | 'JOIN_REQUEST'
  status: string
  user: {
    id: string
    displayName: string
    avatarUrl: string | null
    position: Position | null
    jerseyNumber: number | null
  }
}

export interface UserSearchResult {
  id: string
  displayName: string
  email: string
  avatarUrl: string | null
  role: string
}

// ---------------------------------------------------------------------------
// Query keys
// ---------------------------------------------------------------------------

export const teamsKeys = {
  all: ['teams'] as const,
  lists: () => [...teamsKeys.all, 'list'] as const,
  list: (params: Record<string, unknown>) => [...teamsKeys.lists(), params] as const,
  detail: (id: string) => [...teamsKeys.all, 'detail', id] as const,
  invitations: (id: string) => [...teamsKeys.all, 'invitations', id] as const,
}

// ---------------------------------------------------------------------------
// Queries
// ---------------------------------------------------------------------------

export function useTeams(params: { q?: string; accepting?: boolean; limit?: number; page?: number } = {}) {
  return useQuery({
    queryKey: teamsKeys.list(params),
    queryFn: async () => {
      const { data } = await api.get<{ teams: TeamSummary[]; total: number; page: number; limit: number }>(
        '/api/teams',
        { params }
      )
      return data
    },
  })
}

export function useTeam(id: string | undefined) {
  return useQuery({
    queryKey: teamsKeys.detail(id ?? ''),
    queryFn: async () => {
      const { data } = await api.get<{ team: TeamDetail }>(`/api/teams/${id}`)
      return data.team
    },
    enabled: !!id,
  })
}

export function useTeamInvitations(id: string | undefined) {
  return useQuery({
    queryKey: teamsKeys.invitations(id ?? ''),
    queryFn: async () => {
      const { data } = await api.get<{ invitations: TeamInvitation[] }>(`/api/teams/${id}/invitations`)
      return data.invitations
    },
    enabled: !!id,
  })
}

export function useUserSearch(query: string) {
  const trimmed = query.trim()
  return useQuery({
    queryKey: ['users', 'search', trimmed],
    queryFn: async () => {
      const { data } = await api.get<{ users: UserSearchResult[] }>('/api/users/search', {
        params: { q: trimmed },
      })
      return data.users
    },
    enabled: trimmed.length >= 2,
  })
}

// ---------------------------------------------------------------------------
// Mutations
// ---------------------------------------------------------------------------

interface CreateTeamPayload {
  name: string
  description?: string | null
  homeColour?: string | null
  shortCode?: string | null
  isAcceptingRequests?: boolean
}

export function useCreateTeamMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (payload: CreateTeamPayload) => {
      const { data } = await api.post<{ team: TeamDetail }>('/api/teams', payload)
      return data.team
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: teamsKeys.lists() })
    },
  })
}

export function useJoinRequestMutation() {
  return useMutation({
    mutationFn: async (teamId: string) => {
      const { data } = await api.post(`/api/teams/${teamId}/request`)
      return data
    },
  })
}

export function useInvitePlayerMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ teamId, userId }: { teamId: string; userId: string }) => {
      const { data } = await api.post(`/api/teams/${teamId}/invite`, { userId })
      return data
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: teamsKeys.invitations(variables.teamId) })
    },
  })
}

export function useRemoveMemberMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ teamId, userId }: { teamId: string; userId: string }) => {
      const { data } = await api.delete(`/api/teams/${teamId}/members/${userId}`)
      return data
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: teamsKeys.detail(variables.teamId) })
      queryClient.invalidateQueries({ queryKey: teamsKeys.lists() })
    },
  })
}

export function useRespondToInvitationMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({
      teamId,
      invId,
      action,
    }: {
      teamId: string
      invId: string
      action: 'ACCEPT' | 'REJECT'
    }) => {
      const { data } = await api.patch(`/api/teams/${teamId}/invitations/${invId}`, { action })
      return data
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: teamsKeys.invitations(variables.teamId) })
      queryClient.invalidateQueries({ queryKey: teamsKeys.detail(variables.teamId) })
      queryClient.invalidateQueries({ queryKey: teamsKeys.lists() })
    },
  })
}
