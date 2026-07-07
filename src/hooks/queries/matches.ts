import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query'
import { api } from '@/lib/axios'
import { useAuth } from '@/hooks/auth/useAuth'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type MatchStatus =
  | 'SCHEDULED'
  | 'FIRST_HALF'
  | 'HALF_TIME'
  | 'SECOND_HALF'
  | 'FULL_TIME'
  | 'EXTRA_TIME_FIRST_HALF'
  | 'EXTRA_TIME_HALF_TIME'
  | 'EXTRA_TIME_SECOND_HALF'
  | 'EXTRA_TIME_FULL_TIME'
  | 'PENALTY_SHOOTOUT'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'POSTPONED'

export type MatchEventType =
  | 'GOAL'
  | 'OWN_GOAL'
  | 'EXTRA_TIME_GOAL'
  | 'YELLOW_CARD'
  | 'RED_CARD'
  | 'SECOND_YELLOW'
  | 'SUBSTITUTION'

export type Position = 'GK' | 'DEF' | 'MID' | 'FWD'

export interface MatchTeamRef {
  id: string
  name: string
  homeColour: string | null
  badgeUrl: string | null
  shortCode: string | null
}

export interface MatchUserRef {
  id: string
  displayName: string
}

export interface MatchEvent {
  id: string
  type: MatchEventType
  minute: number
  notes: string | null
  team: { id: string; name: string }
  primaryUser: MatchUserRef | null
  secondaryUser: MatchUserRef | null
}

export interface Match {
  id: string
  tournamentId: string
  homeTeamId: string | null
  awayTeamId: string | null
  matchOrder: number
  groupId: string | null
  round: string | null
  scheduledAt: string | null
  venue: string | null
  matchTime: number
  playingMembers: number
  maxSubstitutes: number
  status: MatchStatus
  homeScore: number
  awayScore: number
  homePenaltyScore: number | null
  awayPenaltyScore: number | null
  bracketRoundSize: number | null
  firstHalfStartedAt: string | null
  halfTimeAt: string | null
  secondHalfStartedAt: string | null
  fullTimeAt: string | null
  etFirstHalfStartedAt: string | null
  etHalfTimeAt: string | null
  etSecondHalfStartedAt: string | null
  etFullTimeAt: string | null
  penaltyStartedAt: string | null
  completedAt: string | null
  playerOfMatchId: string | null
  homeTeam: MatchTeamRef | null
  awayTeam: MatchTeamRef | null
  tournament: { id: string; name: string }
  group: { id: string; name: string } | null
  events: MatchEvent[]
}

export interface LiveMatch {
  id: string
  status: MatchStatus
  homeScore: number
  awayScore: number
  matchTime: number
  firstHalfStartedAt: string | null
  halfTimeAt: string | null
  secondHalfStartedAt: string | null
  fullTimeAt: string | null
  etFirstHalfStartedAt: string | null
  etHalfTimeAt: string | null
  etSecondHalfStartedAt: string | null
  etFullTimeAt: string | null
  penaltyStartedAt: string | null
  completedAt: string | null
  round: string | null
  homeTeam: MatchTeamRef
  awayTeam: MatchTeamRef
  tournament: { id: string; name: string }
}

export interface UpcomingMatch {
  id: string
  scheduledAt: string
  homeTeam: { id: string; name: string }
  awayTeam: { id: string; name: string }
  tournament: { id: string; name: string }
}

export interface MatchLineupEntry {
  id: string
  matchId: string
  teamId: string
  userId: string
  jerseyNumber: number
  position: Position
  isSubstitute: boolean
  user: { id: string; displayName: string; avatarUrl: string | null }
  team: { id: string; name: string }
}

export interface PenaltyKick {
  id: string
  matchId: string
  teamId: string
  userId: string | null
  kickOrder: number
  scored: boolean
  user: { id: string; displayName: string } | null
  team: { id: string; name: string }
}

export interface TeamRosterMember {
  userId: string
  displayName: string
  avatarUrl: string | null
  position: Position | null
  jerseyNumber: number | null
}

export const LIVE_STATUSES = [
  'FIRST_HALF',
  'HALF_TIME',
  'SECOND_HALF',
  'EXTRA_TIME_FIRST_HALF',
  'EXTRA_TIME_HALF_TIME',
  'EXTRA_TIME_SECOND_HALF',
  'PENALTY_SHOOTOUT',
] as const

// ---------------------------------------------------------------------------
// Queries
// ---------------------------------------------------------------------------

/** All currently-live matches — backs the dashboard's "Live Matches" widget. */
export function useLiveMatches() {
  return useQuery({
    queryKey: ['matches', 'live'],
    queryFn: async () => {
      const { data } = await api.get<{ matches: LiveMatch[] }>('/api/matches/live')
      return data.matches
    },
  })
}

/** Next 6 scheduled matches across all published tournaments — backs the dashboard's "Upcoming Fixtures" widget. */
export function useUpcomingMatches() {
  return useQuery({
    queryKey: ['matches', 'upcoming'],
    queryFn: async () => {
      const { data } = await api.get<{ matches: UpcomingMatch[] }>('/api/matches/upcoming')
      return data.matches
    },
  })
}

export function useMatch(matchId: string | undefined) {
  return useQuery({
    queryKey: ['matches', matchId],
    queryFn: async () => {
      const { data } = await api.get<{ match: Match }>(`/api/matches/${matchId}`)
      return data.match
    },
    enabled: !!matchId,
  })
}

export function useMatchEvents(matchId: string | undefined) {
  return useQuery({
    queryKey: ['matches', matchId, 'events'],
    queryFn: async () => {
      const { data } = await api.get<{ events: MatchEvent[] }>(`/api/matches/${matchId}/events`)
      return data.events
    },
    enabled: !!matchId,
  })
}

export function useMatchLineup(matchId: string | undefined) {
  return useQuery({
    queryKey: ['matches', matchId, 'lineup'],
    queryFn: async () => {
      const { data } = await api.get<{ lineups: MatchLineupEntry[] }>(`/api/matches/${matchId}/lineup`)
      return data.lineups
    },
    enabled: !!matchId,
  })
}

export function useMatchPenalties(matchId: string | undefined) {
  return useQuery({
    queryKey: ['matches', matchId, 'penalties'],
    queryFn: async () => {
      const { data } = await api.get<{ penalties: PenaltyKick[] }>(`/api/matches/${matchId}/penalties`)
      return data.penalties
    },
    enabled: !!matchId,
  })
}

/**
 * Roster (active members) of a team — used by LineupPanel to build the pool of
 * selectable players. Hits the teams API (owned by the teams domain) rather than
 * duplicating a matches-only endpoint, since none exists for this.
 */
export function useTeamRoster(teamId: string | undefined | null) {
  return useQuery({
    queryKey: ['team', teamId, 'roster'],
    queryFn: async () => {
      const { data } = await api.get<{
        team: {
          members: {
            userId: string
            jerseyNumber: number | null
            user: { id: string; displayName: string; avatarUrl: string | null; position: Position | null }
          }[]
        }
      }>(`/api/teams/${teamId}`)
      return data.team.members.map(
        (m): TeamRosterMember => ({
          userId: m.userId,
          displayName: m.user.displayName,
          avatarUrl: m.user.avatarUrl,
          position: m.user.position,
          jerseyNumber: m.jerseyNumber,
        })
      )
    },
    enabled: !!teamId,
  })
}

/**
 * Judgment call: there's no "can I manage this match" endpoint. The match-control
 * gate is "ADMIN, or a coordinator of the match's tournament" (per canManageTournament
 * on the backend). GET /api/tournaments/:id/coordinators is ADMIN-only, so instead we
 * fetch the tournament itself (GET /api/tournaments/:id, open to any authenticated user
 * for published tournaments) which already embeds `coordinators` via getTournamentWithDetails,
 * and check the current profile against it client-side.
 */
export function useCanManageMatch(tournamentId: string | undefined) {
  const { profile } = useAuth()
  const { data: tournament, isLoading } = useQuery({
    queryKey: ['tournament', tournamentId, 'manage-check'],
    queryFn: async () => {
      const { data } = await api.get<{ tournament: { id: string; coordinators: { user: { id: string } }[] } }>(
        `/api/tournaments/${tournamentId}`
      )
      return data.tournament
    },
    enabled: !!tournamentId,
    staleTime: 60 * 1000,
  })

  const canManage =
    !!profile &&
    !!tournament &&
    (profile.role === 'ADMIN' || tournament.coordinators.some((c) => c.user.id === profile.id))

  return { canManage, isLoading }
}

// ---------------------------------------------------------------------------
// Mutations
// ---------------------------------------------------------------------------

/**
 * A match action can affect: the match itself + its events/lineup/penalties (all keyed
 * under ['matches', matchId, ...]), the live/upcoming widgets, and — because completing a
 * match recalculates standings/advances knockout brackets — the owning tournament's detail,
 * standings and fixtures views. We don't know the exact query-key shape the tournaments
 * domain settled on for standings/fixtures, so we invalidate a few plausible prefixes;
 * harmless if some don't match anything cached yet.
 */
function invalidateMatchQueries(queryClient: QueryClient, matchId: string, tournamentId?: string) {
  queryClient.invalidateQueries({ queryKey: ['matches', matchId] })
  queryClient.invalidateQueries({ queryKey: ['matches', 'live'] })
  queryClient.invalidateQueries({ queryKey: ['matches', 'upcoming'] })
  if (tournamentId) {
    queryClient.invalidateQueries({ queryKey: ['tournament', tournamentId] })
    queryClient.invalidateQueries({ queryKey: ['tournaments'] })
    queryClient.invalidateQueries({ queryKey: ['standings', tournamentId] })
    queryClient.invalidateQueries({ queryKey: ['fixtures', tournamentId] })
  }
}

export interface LineupPlayerInput {
  userId: string
  jerseyNumber: number
  position: Position
  isSubstitute: boolean
}

export function useSetLineupMutation(matchId: string, tournamentId?: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (payload: { teamId: string; players: LineupPlayerInput[] }) => {
      await api.post(`/api/matches/${matchId}/lineup`, payload)
    },
    onSuccess: () => invalidateMatchQueries(queryClient, matchId, tournamentId),
  })
}

export interface CreateEventPayload {
  type: MatchEventType
  minute: number
  teamId: string
  primaryUserId?: string
  secondaryUserId?: string
  notes?: string
}

export function useCreateEventMutation(matchId: string, tournamentId?: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (payload: CreateEventPayload) => {
      const { data } = await api.post<{ event: MatchEvent }>(`/api/matches/${matchId}/events`, payload)
      return data.event
    },
    onSuccess: () => invalidateMatchQueries(queryClient, matchId, tournamentId),
  })
}

export interface UpdateEventPayload {
  eventId: string
  type: MatchEventType
  minute: number
  teamId: string
  primaryUserId?: string | null
  secondaryUserId?: string | null
}

export function useUpdateEventMutation(matchId: string, tournamentId?: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ eventId, ...payload }: UpdateEventPayload) => {
      const { data } = await api.patch<{ event: MatchEvent }>(`/api/matches/${matchId}/events/${eventId}`, payload)
      return data.event
    },
    onSuccess: () => invalidateMatchQueries(queryClient, matchId, tournamentId),
  })
}

export function useDeleteEventMutation(matchId: string, tournamentId?: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (eventId: string) => {
      await api.delete(`/api/matches/${matchId}/events/${eventId}`)
    },
    onSuccess: () => invalidateMatchQueries(queryClient, matchId, tournamentId),
  })
}

export interface CreatePenaltyPayload {
  teamId: string
  userId?: string
  kickOrder: number
  scored: boolean
}

export function useCreatePenaltyMutation(matchId: string, tournamentId?: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (payload: CreatePenaltyPayload) => {
      const { data } = await api.post<{ penalty: PenaltyKick }>(`/api/matches/${matchId}/penalties`, payload)
      return data.penalty
    },
    onSuccess: () => invalidateMatchQueries(queryClient, matchId, tournamentId),
  })
}

export function useDeletePenaltyMutation(matchId: string, tournamentId?: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (kickId: string) => {
      await api.delete(`/api/matches/${matchId}/penalties/${kickId}`)
    },
    onSuccess: () => invalidateMatchQueries(queryClient, matchId, tournamentId),
  })
}

export function useAdvancePhaseMutation(matchId: string, tournamentId?: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async () => {
      const { data } = await api.post<{ match: Partial<Match> }>(`/api/matches/${matchId}/phase/next`)
      return data.match
    },
    onSuccess: () => invalidateMatchQueries(queryClient, matchId, tournamentId),
  })
}

export function useExtraTimeMutation(matchId: string, tournamentId?: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async () => {
      const { data } = await api.post<{ match: Partial<Match> }>(`/api/matches/${matchId}/phase/extra-time`)
      return data.match
    },
    onSuccess: () => invalidateMatchQueries(queryClient, matchId, tournamentId),
  })
}

export function usePenaltyShootoutMutation(matchId: string, tournamentId?: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async () => {
      const { data } = await api.post<{ match: Partial<Match> }>(`/api/matches/${matchId}/phase/penalties`)
      return data.match
    },
    onSuccess: () => invalidateMatchQueries(queryClient, matchId, tournamentId),
  })
}

export function useSetPlayerOfMatchMutation(matchId: string, tournamentId?: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (playerOfMatchId: string | null) => {
      const { data } = await api.post<{ match: Partial<Match> }>(`/api/matches/${matchId}/player-of-match`, {
        playerOfMatchId,
      })
      return data.match
    },
    onSuccess: () => invalidateMatchQueries(queryClient, matchId, tournamentId),
  })
}
