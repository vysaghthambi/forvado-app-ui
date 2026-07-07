import { useEffect, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useSnackbar } from 'notistack'
import {
  Alert,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  MenuItem,
  TextField,
  Typography,
} from '@mui/material'
import CloseIcon from '@mui/icons-material/Close'
import { api } from '@/lib/axios'
import {
  useTournament,
  useTournamentMatches,
  useTournamentGroups,
  useTournamentCoordinators,
  usePublishTournamentMutation,
  useUpdateTournamentStatusMutation,
  useStartKnockoutBracketMutation,
  useCreateGroupMutation,
  useDeleteGroupMutation,
  useAssignTeamToGroupMutation,
  useUnassignTeamFromGroupMutation,
  useRegisterTeamMutation,
  useUnregisterTeamMutation,
  useAddCoordinatorMutation,
  useRemoveCoordinatorMutation,
  type TournamentStatus,
} from '@/hooks/queries/tournaments'
import styles from './TournamentAdminPanel.module.scss'

interface Props {
  tournamentId: string
  isAdmin: boolean
}

const BRACKET_SIZES = [4, 8, 16, 32, 64]

const STATUS_OPTIONS: { value: TournamentStatus; label: string; desc: string }[] = [
  { value: 'DRAFT', label: 'Draft', desc: 'Not published. Only visible to admins.' },
  { value: 'UPCOMING', label: 'Upcoming', desc: 'Tournament is scheduled but not yet started.' },
  { value: 'ONGOING', label: 'Ongoing', desc: 'Tournament is active and matches are being played.' },
  { value: 'COMPLETED', label: 'Completed', desc: 'All matches played and results are final.' },
]

interface AvailableTeam {
  id: string
  name: string
}

interface SearchUser {
  id: string
  displayName: string
  email: string
}

function errMsg(err: unknown, fallback: string) {
  return (err as { response?: { data?: { error?: string } } })?.response?.data?.error ?? fallback
}

function TeamBadge({ name }: { name: string }) {
  return <div className={styles.teamBadge} style={{ background: 'var(--bg3)', border: '1px solid var(--border2)', color: 'var(--text2)' }}>{name.slice(0, 3).toUpperCase()}</div>
}

export function TournamentAdminPanel({ tournamentId, isAdmin }: Props) {
  const { enqueueSnackbar } = useSnackbar()
  const { data: tournament } = useTournament(tournamentId)
  const { data: matches = [] } = useTournamentMatches(tournamentId)
  const { data: groups = [] } = useTournamentGroups(tournamentId)
  const { data: coordinators = [] } = useTournamentCoordinators(isAdmin ? tournamentId : undefined)

  const publishMutation = usePublishTournamentMutation(tournamentId)
  const statusMutation = useUpdateTournamentStatusMutation(tournamentId)
  const bracketMutation = useStartKnockoutBracketMutation(tournamentId)
  const createGroupMutation = useCreateGroupMutation(tournamentId)
  const deleteGroupMutation = useDeleteGroupMutation(tournamentId)
  const assignMutation = useAssignTeamToGroupMutation(tournamentId)
  const unassignMutation = useUnassignTeamFromGroupMutation(tournamentId)
  const registerTeamMutation = useRegisterTeamMutation(tournamentId)
  const unregisterTeamMutation = useUnregisterTeamMutation(tournamentId)
  const addCoordinatorMutation = useAddCoordinatorMutation(tournamentId)
  const removeCoordinatorMutation = useRemoveCoordinatorMutation(tournamentId)

  const [newGroupName, setNewGroupName] = useState('')
  const [confirmDeleteTeam, setConfirmDeleteTeam] = useState<{ teamId: string; name: string } | null>(null)
  const [confirmDeleteGroup, setConfirmDeleteGroup] = useState<{ groupId: string; name: string } | null>(null)
  const [coordSearch, setCoordSearch] = useState('')
  const [coordResults, setCoordResults] = useState<SearchUser[]>([])
  const [coordSearching, setCoordSearching] = useState(false)
  const [selectedCoordUser, setSelectedCoordUser] = useState<SearchUser | null>(null)
  const coordDebounce = useRef<ReturnType<typeof setTimeout> | null>(null)
  const [teamsSearch, setTeamsSearch] = useState('')

  const { data: availableTeams = [] } = useQuery({
    queryKey: ['teams', 'for-tournament-manage'],
    queryFn: async () => {
      const { data } = await api.get<{ teams: AvailableTeam[] }>('/api/teams', { params: { limit: 50 } })
      return data.teams
    },
  })

  if (!tournament) return null

  const teams = tournament.teams
  const registeredIds = new Set(teams.map((t) => t.team.id))
  const unassignedCount = tournament.format === 'GROUP_KNOCKOUT' ? teams.filter((t) => !t.group).length : 0
  const availableBracketSizes = BRACKET_SIZES.filter((n) => n <= teams.length)
  const defaultBracketTeams = String(availableBracketSizes[availableBracketSizes.length - 1] ?? BRACKET_SIZES[0])

  const groupStageComplete = matches.filter((m) => m.groupId && m.status !== 'COMPLETED').length === 0

  const addableTeams = availableTeams.filter((t) => !registeredIds.has(t.id) && t.name.toLowerCase().includes(teamsSearch.toLowerCase()))

  function handleCoordSearch(q: string) {
    setCoordSearch(q)
    setSelectedCoordUser(null)
    if (coordDebounce.current) clearTimeout(coordDebounce.current)
    if (q.length < 2) {
      setCoordResults([])
      return
    }
    coordDebounce.current = setTimeout(async () => {
      setCoordSearching(true)
      try {
        const { data } = await api.get<{ users: SearchUser[] }>('/api/users/search', { params: { q } })
        setCoordResults(data.users ?? [])
      } finally {
        setCoordSearching(false)
      }
    }, 300)
  }

  function addCoordinator() {
    if (!selectedCoordUser) return
    addCoordinatorMutation.mutate(selectedCoordUser.id, {
      onSuccess: () => {
        enqueueSnackbar('Coordinator assigned', { variant: 'success' })
        setSelectedCoordUser(null)
        setCoordSearch('')
        setCoordResults([])
      },
      onError: (err) => enqueueSnackbar(errMsg(err, 'Failed'), { variant: 'error' }),
    })
  }

  function removeCoordinator(userId: string) {
    removeCoordinatorMutation.mutate(userId, {
      onSuccess: () => enqueueSnackbar('Coordinator removed', { variant: 'success' }),
      onError: (err) => enqueueSnackbar(errMsg(err, 'Failed'), { variant: 'error' }),
    })
  }

  function togglePublish() {
    publishMutation.mutate(undefined, {
      onSuccess: (data) => enqueueSnackbar(data.isPublished ? 'Tournament published' : 'Tournament unpublished', { variant: 'success' }),
      onError: (err) => enqueueSnackbar(errMsg(err, 'Failed'), { variant: 'error' }),
    })
  }

  function changeStatus(newStatus: TournamentStatus) {
    statusMutation.mutate(newStatus, {
      onSuccess: () => enqueueSnackbar('Status updated', { variant: 'success' }),
      onError: (err) => enqueueSnackbar(errMsg(err, 'Failed'), { variant: 'error' }),
    })
  }

  function startKnockoutStage(teamsCount: string) {
    const n = parseInt(teamsCount, 10)
    bracketMutation.mutate(n, {
      onSuccess: () => enqueueSnackbar(`Knockout stage started — create ${n / 2} Round 1 fixtures on the Fixtures page`, { variant: 'success' }),
      onError: (err) => enqueueSnackbar(errMsg(err, 'Failed'), { variant: 'error' }),
    })
  }

  function createGroup() {
    if (!newGroupName.trim()) return
    createGroupMutation.mutate(newGroupName.trim(), {
      onSuccess: () => {
        enqueueSnackbar(`Group "${newGroupName}" created`, { variant: 'success' })
        setNewGroupName('')
      },
      onError: (err) => enqueueSnackbar(errMsg(err, 'Failed'), { variant: 'error' }),
    })
  }

  function deleteGroup(groupId: string) {
    setConfirmDeleteGroup(null)
    deleteGroupMutation.mutate(groupId, {
      onSuccess: () => enqueueSnackbar('Group deleted', { variant: 'success' }),
      onError: (err) => enqueueSnackbar(errMsg(err, 'Failed'), { variant: 'error' }),
    })
  }

  function assignToGroup(teamId: string, gid: string) {
    if (!gid) {
      const current = teams.find((t) => t.team.id === teamId)
      if (!current?.group) return
      unassignMutation.mutate({ groupId: current.group.id, teamId })
    } else {
      assignMutation.mutate({ groupId: gid, teamId })
    }
  }

  function addTeam(teamId: string) {
    registerTeamMutation.mutate(teamId, {
      onSuccess: () => {
        enqueueSnackbar('Team added', { variant: 'success' })
        setTeamsSearch('')
      },
      onError: (err) => enqueueSnackbar(errMsg(err, 'Failed'), { variant: 'error' }),
    })
  }

  function removeTeam(teamId: string) {
    setConfirmDeleteTeam(null)
    unregisterTeamMutation.mutate(teamId, {
      onSuccess: () => enqueueSnackbar('Team removed', { variant: 'success' }),
      onError: (err) => enqueueSnackbar(errMsg(err, 'Failed'), { variant: 'error' }),
    })
  }

  return (
    <>
      <div className={styles.grid}>
        {/* Left column */}
        <div className={styles.col}>
          {isAdmin && (
            <div className={styles.card}>
              <div className={styles.cardHead}>
                <span className={styles.cardHeadTitle}>Tournament Status</span>
                <Button
                  size="small"
                  variant="outlined"
                  color={tournament.isPublished ? 'success' : 'inherit'}
                  onClick={!tournament.isPublished ? togglePublish : undefined}
                  disabled={publishMutation.isPending || tournament.isPublished}
                >
                  {publishMutation.isPending ? <CircularProgress size={14} /> : tournament.isPublished ? '✓ Published' : '○ Publish'}
                </Button>
              </div>
              <div className={styles.cardBody}>
                {STATUS_OPTIONS.map((opt) => {
                  const active = tournament.status === opt.value
                  return (
                    <div
                      key={opt.value}
                      className={`${styles.statusOption} ${active ? styles.active : ''}`}
                      onClick={() => !statusMutation.isPending && changeStatus(opt.value)}
                    >
                      <div className={`${styles.radioOuter} ${active ? styles.active : ''}`}>{active && <div className={styles.radioInner} />}</div>
                      <div style={{ flex: 1 }}>
                        <div className={styles.optLabel}>{opt.label}</div>
                        <div className={styles.optDesc}>{opt.desc}</div>
                      </div>
                      {statusMutation.isPending && active && <CircularProgress size={14} />}
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {isAdmin && (
            <div className={styles.card}>
              <div className={styles.cardHead}>
                <span className={styles.cardHeadTitle}>Coordinators</span>
              </div>
              <div className={styles.cardBody}>
                <div style={{ display: 'flex', gap: 8 }}>
                  <TextField
                    size="small"
                    placeholder="Search by name or email…"
                    value={coordSearch}
                    onChange={(e) => handleCoordSearch(e.target.value)}
                    fullWidth
                    slotProps={{ input: { endAdornment: coordSearching ? <CircularProgress size={14} /> : undefined } }}
                  />
                  <Button variant="contained" onClick={addCoordinator} disabled={addCoordinatorMutation.isPending || !selectedCoordUser}>
                    {addCoordinatorMutation.isPending ? <CircularProgress size={14} /> : '+ Add'}
                  </Button>
                </div>

                {coordResults.length > 0 && (
                  <div className={styles.searchResults}>
                    {coordResults.map((u) => (
                      <button
                        key={u.id}
                        type="button"
                        className={styles.searchResultItem}
                        onClick={() => {
                          setSelectedCoordUser(u)
                          setCoordSearch(u.displayName)
                          setCoordResults([])
                        }}
                      >
                        <span className={styles.searchResultName}>{u.displayName}</span>
                        <span className={styles.searchResultSub}>{u.email}</span>
                      </button>
                    ))}
                  </div>
                )}

                {coordinators.length === 0 ? (
                  <div className={styles.muted}>No coordinators assigned yet.</div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    {coordinators.map(({ user }) => (
                      <div key={user.id} className={styles.rowItem}>
                        <div className={styles.avatarCircle}>{user.displayName.charAt(0).toUpperCase()}</div>
                        <div className={styles.rowInfo}>
                          <div className={styles.rowName}>{user.displayName}</div>
                          <div className={styles.rowSub}>{user.email}</div>
                        </div>
                        <Button
                          size="small"
                          color="error"
                          onClick={() => removeCoordinator(user.id)}
                          disabled={removeCoordinatorMutation.isPending}
                        >
                          {removeCoordinatorMutation.isPending ? <CircularProgress size={12} /> : <CloseIcon sx={{ fontSize: 14 }} />}
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Right column */}
        <div className={styles.col}>
          {isAdmin && (
            <div className={styles.card}>
              <div className={styles.cardHead}>
                <span className={styles.cardHeadTitle}>Teams {teams.length}/{tournament.maxTeams}</span>
                {unassignedCount > 0 && (
                  <span style={{ color: 'var(--orange)', background: 'var(--orange-dim)', padding: '2px 7px', borderRadius: 4, fontWeight: 600, fontSize: 10 }}>
                    {unassignedCount} unassigned
                  </span>
                )}
              </div>
              <div className={styles.cardBody}>
                {teams.length > 0 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                    {teams.map(({ team, group }) => (
                      <div key={team.id} className={styles.rowItem}>
                        <TeamBadge name={team.name} />
                        <span className={styles.rowName} style={{ flex: 1 }}>{team.name}</span>
                        {group && <span className={styles.muted}>Grp {group.name}</span>}
                        <Button
                          size="small"
                          color="error"
                          onClick={() => setConfirmDeleteTeam({ teamId: team.id, name: team.name })}
                          disabled={unregisterTeamMutation.isPending}
                        >
                          <CloseIcon sx={{ fontSize: 14 }} />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}

                {teams.length < tournament.maxTeams && (
                  <>
                    <TextField
                      size="small"
                      placeholder="Search teams to add…"
                      value={teamsSearch}
                      onChange={(e) => setTeamsSearch(e.target.value)}
                      fullWidth
                    />
                    {teamsSearch && (
                      <div className={styles.searchResults}>
                        {addableTeams.length === 0 ? (
                          <div style={{ padding: '10px 12px', fontSize: 11, color: 'var(--muted-clr)' }}>No teams found</div>
                        ) : (
                          addableTeams.map((t) => (
                            <div key={t.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 12px', borderBottom: '1px solid rgba(35,38,56,.5)' }}>
                              <span style={{ fontSize: 12, color: 'var(--text)' }}>{t.name}</span>
                              <Button size="small" variant="contained" onClick={() => addTeam(t.id)} disabled={registerTeamMutation.isPending}>
                                + Add
                              </Button>
                            </div>
                          ))
                        )}
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          )}

          <div className={styles.card}>
            <div className={styles.cardHead}>
              <span className={styles.cardHeadTitle}>Groups</span>
              <div style={{ display: 'flex', gap: 6 }}>
                <TextField
                  size="small"
                  placeholder="e.g. A"
                  value={newGroupName}
                  onChange={(e) => setNewGroupName(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && createGroup()}
                  sx={{ width: 100 }}
                />
                <Button variant="contained" onClick={createGroup} disabled={createGroupMutation.isPending || !newGroupName.trim()}>
                  {createGroupMutation.isPending ? <CircularProgress size={14} /> : '+ Add'}
                </Button>
              </div>
            </div>
            <div className={styles.cardBody}>
              {groups.length === 0 ? (
                <div className={styles.muted}>No groups yet.</div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {groups.map((g) => (
                    <div key={g.id} className={styles.groupBlock}>
                      <div className={styles.groupHead}>
                        <span className={styles.groupTitle}>Group {g.name}</span>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <span className={styles.muted}>{g.teams.length} team{g.teams.length !== 1 ? 's' : ''}</span>
                          <Button size="small" color="error" onClick={() => setConfirmDeleteGroup({ groupId: g.id, name: g.name })}>
                            Remove
                          </Button>
                        </div>
                      </div>
                      {g.teams.map(({ team }) => (
                        <div key={team.id} className={styles.groupTeamRow}>
                          <div className={styles.smallBadge}>{team.name.slice(0, 3).toUpperCase()}</div>
                          {team.name}
                        </div>
                      ))}
                      {g.teams.length === 0 && <div style={{ padding: '10px 14px', fontSize: 11, color: 'var(--muted-clr)' }}>No teams assigned</div>}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {tournament.format === 'GROUP_KNOCKOUT' && (
            <div className={styles.card}>
              <div className={styles.cardHead}>
                <span className={styles.cardHeadTitle}>Knockout Bracket</span>
              </div>
              <div className={styles.cardBody}>
                {tournament.knockoutRoundSize ? (
                  <Typography variant="body2" color="text.secondary">
                    Knockout stage started — Round 1 has <strong>{tournament.knockoutRoundSize}</strong> match
                    {tournament.knockoutRoundSize !== 1 ? 'es' : ''}. Create them on the Fixtures page; later rounds are generated
                    automatically once each pair finishes.
                  </Typography>
                ) : !groupStageComplete ? (
                  <Typography variant="body2" color="text.secondary">
                    Complete all group-stage matches before starting the knockout stage.
                  </Typography>
                ) : availableBracketSizes.length === 0 ? (
                  <Typography variant="body2" color="text.secondary">
                    Need at least 4 registered teams to start a knockout bracket.
                  </Typography>
                ) : (
                  <KnockoutStartForm
                    availableBracketSizes={availableBracketSizes}
                    defaultValue={defaultBracketTeams}
                    onStart={startKnockoutStage}
                    loading={bracketMutation.isPending}
                  />
                )}
              </div>
            </div>
          )}

          {groups.length > 0 && teams.length > 0 && (
            <div className={styles.card}>
              <div className={styles.cardHead}>
                <span className={styles.cardHeadTitle}>Assign Teams to Groups</span>
              </div>
              <div className={styles.cardBody}>
                {teams.map(({ team, group }) => (
                  <div key={team.id} className={styles.assignRow}>
                    <span className={styles.assignName}>{team.name}</span>
                    <TextField select size="small" value={group?.id ?? ''} onChange={(e) => assignToGroup(team.id, e.target.value)} sx={{ width: 140 }}>
                      <MenuItem value="">No group</MenuItem>
                      {groups.map((g) => (
                        <MenuItem key={g.id} value={g.id}>
                          Group {g.name}
                        </MenuItem>
                      ))}
                    </TextField>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      <Dialog open={!!confirmDeleteTeam} onClose={() => setConfirmDeleteTeam(null)} maxWidth="xs" fullWidth>
        <DialogTitle>Remove Team</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary">
            Remove <strong style={{ color: 'var(--text)' }}>{confirmDeleteTeam?.name}</strong> from this tournament?
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setConfirmDeleteTeam(null)} color="inherit">
            Cancel
          </Button>
          <Button color="error" variant="contained" onClick={() => confirmDeleteTeam && removeTeam(confirmDeleteTeam.teamId)}>
            Remove
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={!!confirmDeleteGroup} onClose={() => setConfirmDeleteGroup(null)} maxWidth="xs" fullWidth>
        <DialogTitle>Delete Group</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary">
            Delete <strong style={{ color: 'var(--text)' }}>Group {confirmDeleteGroup?.name}</strong>? Teams in this group will be
            unassigned.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setConfirmDeleteGroup(null)} color="inherit">
            Cancel
          </Button>
          <Button color="error" variant="contained" onClick={() => confirmDeleteGroup && deleteGroup(confirmDeleteGroup.groupId)}>
            Delete
          </Button>
        </DialogActions>
      </Dialog>
    </>
  )
}

function KnockoutStartForm({
  availableBracketSizes,
  defaultValue,
  onStart,
  loading,
}: {
  availableBracketSizes: number[]
  defaultValue: string
  onStart: (value: string) => void
  loading: boolean
}) {
  const [value, setValue] = useState(defaultValue)

  useEffect(() => {
    setValue(defaultValue)
  }, [defaultValue])

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <Alert severity="info" sx={{ fontSize: 12 }}>
        Group matches are all complete. Choose how many teams qualify for the knockout stage.
      </Alert>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        <TextField select size="small" value={value} onChange={(e) => setValue(e.target.value)} sx={{ width: 200 }}>
          {availableBracketSizes.map((n) => (
            <MenuItem key={n} value={n}>
              {n} teams ({n / 2} Round 1 matches)
            </MenuItem>
          ))}
        </TextField>
        <Button variant="contained" onClick={() => onStart(value)} disabled={loading}>
          {loading ? <CircularProgress size={14} /> : 'Start Knockout Stage'}
        </Button>
      </div>
    </div>
  )
}
