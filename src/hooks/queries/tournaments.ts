import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/axios'

// ─────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────

export type TournamentFormat = 'LEAGUE' | 'KNOCKOUT' | 'GROUP_KNOCKOUT'
export type TournamentStatus = 'DRAFT' | 'UPCOMING' | 'ONGOING' | 'COMPLETED'

export interface Tournament {
  id: string
  name: string
  description: string | null
  format: TournamentFormat
  status: TournamentStatus
  startDate: string
  endDate: string
  venue: string | null
  maxTeams: number
  matchTime: number
  playingMembers: number
  maxSubstitutes: number
  isPublished: boolean
  knockoutRoundSize: number | null
  createdById: string
  createdAt: string
  updatedAt: string
  deletedAt: string | null
  createdBy: { id: string; displayName: string }
  _count: { teams: number; matches: number }
}

export interface TournamentFilters {
  status?: string
  format?: string
  q?: string
}

export interface TeamSummary {
  id: string
  name: string
  badgeUrl: string | null
  homeColour?: string | null
  shortCode?: string | null
}

export interface TournamentGroupRef {
  id: string
  name: string
}

export interface TournamentTeamEntry {
  id: string
  tournamentId: string
  teamId: string
  groupId: string | null
  registeredAt: string
  team: TeamSummary
  group: TournamentGroupRef | null
}

export interface CoordinatorUser {
  id: string
  displayName: string
  avatarUrl: string | null
  email: string
}

export interface TournamentCoordinatorEntry {
  id: string
  tournamentId: string
  userId: string
  assignedAt: string
  user: CoordinatorUser
}

export interface TournamentGroup {
  id: string
  tournamentId: string
  name: string
}

export interface TournamentGroupWithTeams extends TournamentGroup {
  teams: { team: TeamSummary }[]
}

export interface TournamentDetail extends Omit<Tournament, '_count'> {
  groups: TournamentGroup[]
  teams: TournamentTeamEntry[]
  coordinators: TournamentCoordinatorEntry[]
  _count: { matches: number }
}

export interface MatchTeam {
  id: string
  name: string
  badgeUrl: string | null
  shortCode: string | null
}

export interface Match {
  id: string
  tournamentId: string
  homeTeamId: string | null
  awayTeamId: string | null
  matchOrder: number
  scheduledAt: string | null
  venue: string | null
  round: string | null
  groupId: string | null
  bracketRoundSize: number | null
  bracketSlot: number | null
  status: string
  homeScore: number
  awayScore: number
  homePenaltyScore: number | null
  awayPenaltyScore: number | null
  matchTime: number
  playingMembers: number
  maxSubstitutes: number
  homeTeam: MatchTeam | null
  awayTeam: MatchTeam | null
  group: TournamentGroupRef | null
}

export interface StandingRow {
  teamId: string
  teamName: string
  badgeUrl: string | null
  played: number
  won: number
  drawn: number
  lost: number
  goalsFor: number
  goalsAgainst: number
  goalDifference: number
  points: number
  form: ('W' | 'D' | 'L')[]
}

export type StandingsResponse =
  | { type: 'league'; rows: StandingRow[] }
  | { type: 'group'; groups: { groupId: string; groupName: string; rows: StandingRow[] }[] }

// ─────────────────────────────────────────────────────────────────────────
// GET / — list, GET /:id — detail
// ─────────────────────────────────────────────────────────────────────────

export function useTournaments(filters: TournamentFilters = {}) {
  return useQuery({
    queryKey: ['tournaments', filters],
    queryFn: async () => {
      const { data } = await api.get<{ tournaments: Tournament[] }>('/api/tournaments', {
        params: filters,
      })
      return data.tournaments
    },
  })
}

export function useTournament(id: string | undefined) {
  return useQuery({
    queryKey: ['tournament', id],
    queryFn: async () => {
      const { data } = await api.get<{ tournament: TournamentDetail }>(`/api/tournaments/${id}`)
      return data.tournament
    },
    enabled: !!id,
  })
}

// ─────────────────────────────────────────────────────────────────────────
// POST / — create
// PATCH /:id — update
// PATCH /:id/status — status change
// POST /:id/publish — publish
// ─────────────────────────────────────────────────────────────────────────

export interface CreateTournamentInput {
  name: string
  description?: string
  format: TournamentFormat
  startDate: string
  endDate: string
  venue?: string
  maxTeams: string
  matchTime?: string
  playingMembers?: string
  maxSubstitutes?: string
  teamIds?: string[]
}

export function useCreateTournamentMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (input: CreateTournamentInput) => {
      const { data } = await api.post<{ tournament: Tournament }>('/api/tournaments', input)
      return data.tournament
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tournaments'] })
    },
  })
}

export interface UpdateTournamentInput {
  name?: string
  description?: string
  venue?: string
  startDate?: string
  endDate?: string
  maxTeams?: string
  matchTime?: string
  playingMembers?: string
  maxSubstitutes?: string
}

export function useUpdateTournamentMutation(tournamentId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (input: UpdateTournamentInput) => {
      const { data } = await api.patch<{ tournament: Tournament }>(`/api/tournaments/${tournamentId}`, input)
      return data.tournament
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tournament', tournamentId] })
      queryClient.invalidateQueries({ queryKey: ['tournaments'] })
    },
  })
}

export function useUpdateTournamentStatusMutation(tournamentId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (status: TournamentStatus) => {
      const { data } = await api.patch<{ tournament: { id: string; status: TournamentStatus } }>(
        `/api/tournaments/${tournamentId}/status`,
        { status }
      )
      return data.tournament
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tournament', tournamentId] })
      queryClient.invalidateQueries({ queryKey: ['tournaments'] })
    },
  })
}

export function usePublishTournamentMutation(tournamentId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async () => {
      const { data } = await api.post<{ isPublished: boolean; status: TournamentStatus }>(
        `/api/tournaments/${tournamentId}/publish`
      )
      return data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tournament', tournamentId] })
      queryClient.invalidateQueries({ queryKey: ['tournaments'] })
    },
  })
}

// ─────────────────────────────────────────────────────────────────────────
// GET /:id/teams — list, POST /:id/teams — register, DELETE /:id/teams/:teamId
// ─────────────────────────────────────────────────────────────────────────

export function useTournamentTeams(tournamentId: string | undefined) {
  return useQuery({
    queryKey: ['tournament', tournamentId, 'teams'],
    queryFn: async () => {
      const { data } = await api.get<{ teams: TournamentTeamEntry[] }>(`/api/tournaments/${tournamentId}/teams`)
      return data.teams
    },
    enabled: !!tournamentId,
  })
}

export function useRegisterTeamMutation(tournamentId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (teamId: string) => {
      const { data } = await api.post(`/api/tournaments/${tournamentId}/teams`, { teamId })
      return data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tournament', tournamentId] })
      queryClient.invalidateQueries({ queryKey: ['tournament', tournamentId, 'teams'] })
    },
  })
}

export function useUnregisterTeamMutation(tournamentId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (teamId: string) => {
      const { data } = await api.delete(`/api/tournaments/${tournamentId}/teams/${teamId}`)
      return data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tournament', tournamentId] })
      queryClient.invalidateQueries({ queryKey: ['tournament', tournamentId, 'teams'] })
      queryClient.invalidateQueries({ queryKey: ['tournament', tournamentId, 'groups'] })
    },
  })
}

// ─────────────────────────────────────────────────────────────────────────
// GET /:id/groups — list, POST /:id/groups — create, DELETE /:id/groups/:groupId
// POST/DELETE /:id/groups/:groupId/teams — assign / unassign a team
// ─────────────────────────────────────────────────────────────────────────

export function useTournamentGroups(tournamentId: string | undefined) {
  return useQuery({
    queryKey: ['tournament', tournamentId, 'groups'],
    queryFn: async () => {
      const { data } = await api.get<{ groups: TournamentGroupWithTeams[] }>(`/api/tournaments/${tournamentId}/groups`)
      return data.groups
    },
    enabled: !!tournamentId,
  })
}

export function useCreateGroupMutation(tournamentId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (name: string) => {
      const { data } = await api.post<{ group: TournamentGroup }>(`/api/tournaments/${tournamentId}/groups`, { name })
      return data.group
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tournament', tournamentId, 'groups'] })
      queryClient.invalidateQueries({ queryKey: ['tournament', tournamentId] })
    },
  })
}

export function useDeleteGroupMutation(tournamentId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (groupId: string) => {
      const { data } = await api.delete(`/api/tournaments/${tournamentId}/groups/${groupId}`)
      return data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tournament', tournamentId, 'groups'] })
      queryClient.invalidateQueries({ queryKey: ['tournament', tournamentId, 'teams'] })
      queryClient.invalidateQueries({ queryKey: ['tournament', tournamentId] })
    },
  })
}

export function useAssignTeamToGroupMutation(tournamentId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ groupId, teamId }: { groupId: string; teamId: string }) => {
      const { data } = await api.post(`/api/tournaments/${tournamentId}/groups/${groupId}/teams`, { teamId })
      return data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tournament', tournamentId, 'groups'] })
      queryClient.invalidateQueries({ queryKey: ['tournament', tournamentId, 'teams'] })
      queryClient.invalidateQueries({ queryKey: ['tournament', tournamentId, 'standings'] })
    },
  })
}

export function useUnassignTeamFromGroupMutation(tournamentId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ groupId, teamId }: { groupId: string; teamId: string }) => {
      const { data } = await api.delete(`/api/tournaments/${tournamentId}/groups/${groupId}/teams`, { data: { teamId } })
      return data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tournament', tournamentId, 'groups'] })
      queryClient.invalidateQueries({ queryKey: ['tournament', tournamentId, 'teams'] })
      queryClient.invalidateQueries({ queryKey: ['tournament', tournamentId, 'standings'] })
    },
  })
}

// ─────────────────────────────────────────────────────────────────────────
// GET /:id/coordinators, POST /:id/coordinators, DELETE /:id/coordinators/:userId
// ─────────────────────────────────────────────────────────────────────────

export function useTournamentCoordinators(tournamentId: string | undefined) {
  return useQuery({
    queryKey: ['tournament', tournamentId, 'coordinators'],
    queryFn: async () => {
      const { data } = await api.get<{ coordinators: TournamentCoordinatorEntry[] }>(
        `/api/tournaments/${tournamentId}/coordinators`
      )
      return data.coordinators
    },
    enabled: !!tournamentId,
  })
}

export function useAddCoordinatorMutation(tournamentId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (userId: string) => {
      const { data } = await api.post<{ coordinator: TournamentCoordinatorEntry }>(
        `/api/tournaments/${tournamentId}/coordinators`,
        { userId }
      )
      return data.coordinator
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tournament', tournamentId, 'coordinators'] })
      queryClient.invalidateQueries({ queryKey: ['tournament', tournamentId] })
    },
  })
}

export function useRemoveCoordinatorMutation(tournamentId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (userId: string) => {
      const { data } = await api.delete(`/api/tournaments/${tournamentId}/coordinators/${userId}`)
      return data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tournament', tournamentId, 'coordinators'] })
      queryClient.invalidateQueries({ queryKey: ['tournament', tournamentId] })
    },
  })
}

// ─────────────────────────────────────────────────────────────────────────
// GET /:id/matches — list, POST /:id/matches — create fixture
// POST /:id/knockout-bracket/start
// ─────────────────────────────────────────────────────────────────────────

export interface MatchFilters {
  groupId?: string
  round?: string
}

export function useTournamentMatches(tournamentId: string | undefined, filters: MatchFilters = {}) {
  return useQuery({
    queryKey: ['tournament', tournamentId, 'matches', filters],
    queryFn: async () => {
      const { data } = await api.get<{ matches: Match[] }>(`/api/tournaments/${tournamentId}/matches`, {
        params: filters,
      })
      return data.matches
    },
    enabled: !!tournamentId,
  })
}

export interface CreateFixtureInput {
  homeTeamId: string
  awayTeamId: string
  scheduledAt: string
  venue?: string
  groupId?: string
  round?: string
  bracketSlot?: number
  matchOrder?: number
  matchTime?: string
  playingMembers?: string
  maxSubstitutes?: string
}

export function useCreateFixtureMutation(tournamentId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (input: CreateFixtureInput) => {
      const { data } = await api.post<{ match: Match }>(`/api/tournaments/${tournamentId}/matches`, input)
      return data.match
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tournament', tournamentId, 'matches'] })
      queryClient.invalidateQueries({ queryKey: ['tournament', tournamentId] })
      queryClient.invalidateQueries({ queryKey: ['tournament', tournamentId, 'standings'] })
    },
  })
}

export function useStartKnockoutBracketMutation(tournamentId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (teams: number) => {
      const { data } = await api.post<{ knockoutRoundSize: number }>(
        `/api/tournaments/${tournamentId}/knockout-bracket/start`,
        { teams }
      )
      return data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tournament', tournamentId] })
      queryClient.invalidateQueries({ queryKey: ['tournament', tournamentId, 'matches'] })
    },
  })
}

// Note: PATCH /api/matches/:id lives on the *matches* router, not tournaments —
// but it's only ever driven from this domain's Edit Fixture dialog, so the
// mutation lives here rather than in hooks/queries/matches.ts (owned by the
// matches domain) to avoid cross-domain file conflicts. It takes the owning
// tournamentId explicitly so it can invalidate that tournament's fixture list.
export interface UpdateFixtureInput {
  tournamentId: string
  matchId: string
  scheduledAt?: string
  venue?: string | null
  round?: string | null
}

export function useUpdateFixtureMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ tournamentId: _tournamentId, matchId, ...body }: UpdateFixtureInput) => {
      const { data } = await api.patch<{ match: Match }>(`/api/matches/${matchId}`, body)
      return data.match
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['tournament', variables.tournamentId, 'matches'] })
      queryClient.invalidateQueries({ queryKey: ['tournament', variables.tournamentId, 'standings'] })
    },
  })
}

// ─────────────────────────────────────────────────────────────────────────
// GET /:id/standings
// ─────────────────────────────────────────────────────────────────────────

export function useTournamentStandings(tournamentId: string | undefined) {
  return useQuery({
    queryKey: ['tournament', tournamentId, 'standings'],
    queryFn: async () => {
      const { data } = await api.get<StandingsResponse>(`/api/tournaments/${tournamentId}/standings`)
      return data
    },
    enabled: !!tournamentId,
  })
}
