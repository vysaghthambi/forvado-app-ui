import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useQuery } from '@tanstack/react-query'
import { useSnackbar } from 'notistack'
import { Button, InputAdornment, MenuItem, TextField } from '@mui/material'
import SearchIcon from '@mui/icons-material/Search'
import { api } from '@/lib/axios'
import { useCreateTournamentMutation } from '@/hooks/queries/tournaments'
import styles from './CreateTournamentForm.module.scss'

const schema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(100),
  description: z.string().optional(),
  format: z.enum(['LEAGUE', 'KNOCKOUT', 'GROUP_KNOCKOUT'], { error: 'Select a format' }),
  startDate: z.string().min(1, 'Start date required'),
  endDate: z.string().min(1, 'End date required'),
  venue: z.string().optional(),
  maxTeams: z
    .string()
    .min(1, 'Max teams required')
    .refine((v) => !isNaN(parseInt(v, 10)) && parseInt(v, 10) >= 2, { message: 'Must be at least 2' }),
  matchTime: z.string().optional(),
  playingMembers: z.string().optional(),
  maxSubstitutes: z.string().optional(),
})

type FormValues = z.infer<typeof schema>

interface TeamOption {
  id: string
  name: string
  badgeUrl: string | null
  homeColour?: string | null
}

function StepIndicator({ num, label, state }: { num: number; label: string; state: 'idle' | 'active' | 'done' }) {
  return (
    <div className={styles.stepIndicator}>
      <div className={`${styles.stepNum} ${state === 'active' ? styles.active : ''} ${state === 'done' ? styles.done : ''}`}>
        {state === 'done' ? '✓' : num}
      </div>
      <div className={`${styles.stepLabel} ${state === 'active' ? styles.active : ''} ${state === 'done' ? styles.done : ''}`}>
        {label}
      </div>
    </div>
  )
}

export function CreateTournamentForm() {
  const navigate = useNavigate()
  const { enqueueSnackbar } = useSnackbar()
  const [step, setStep] = useState(1)
  const [step1Data, setStep1Data] = useState<FormValues | null>(null)
  const [selectedTeams, setSelectedTeams] = useState<string[]>([])
  const [search, setSearch] = useState('')

  const createTournament = useCreateTournamentMutation()

  const { control, handleSubmit, watch } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: '',
      description: '',
      venue: '',
      startDate: '',
      endDate: '',
      maxTeams: '',
      matchTime: '90',
      playingMembers: '11',
      maxSubstitutes: '5',
    },
  })

  const maxTeams = parseInt(watch('maxTeams') || '0', 10)

  const { data: teams = [], isLoading: teamsLoading } = useQuery({
    queryKey: ['teams', 'for-tournament-create'],
    queryFn: async () => {
      const { data } = await api.get<{ teams: TeamOption[] }>('/api/teams', { params: { limit: 50 } })
      return data.teams
    },
    enabled: step === 2,
  })

  function onStep1Submit(values: FormValues) {
    setStep1Data(values)
    setStep(2)
  }

  function toggleTeam(teamId: string) {
    setSelectedTeams((prev) => {
      if (prev.includes(teamId)) return prev.filter((id) => id !== teamId)
      if (prev.length >= maxTeams) return prev
      return [...prev, teamId]
    })
  }

  function onFinalSubmit() {
    if (!step1Data) return
    if (selectedTeams.length !== maxTeams) {
      enqueueSnackbar(`Select exactly ${maxTeams} teams`, { variant: 'error' })
      return
    }
    createTournament.mutate(
      { ...step1Data, teamIds: selectedTeams },
      {
        onSuccess: (tournament) => {
          enqueueSnackbar('Tournament created!', { variant: 'success' })
          navigate(`/tournaments/${tournament.id}`)
        },
        onError: (err: unknown) => {
          const message =
            (err as { response?: { data?: { error?: string } } })?.response?.data?.error ?? 'Failed to create tournament'
          enqueueSnackbar(message, { variant: 'error' })
        },
      }
    )
  }

  const filteredTeams = teams.filter((t) => t.name.toLowerCase().includes(search.toLowerCase()))

  return (
    <div>
      <div className={styles.stepper}>
        <StepIndicator num={1} label="Configuration" state={step === 1 ? 'active' : 'done'} />
        <div className={`${styles.stepConnector} ${step > 1 ? styles.done : ''}`} />
        <StepIndicator num={2} label="Team Selection" state={step === 2 ? 'active' : 'idle'} />
      </div>

      {step === 1 && (
        <form onSubmit={handleSubmit(onStep1Submit)}>
          <div className={styles.card}>
            <div className={styles.cardHead}>
              <span className={styles.cardHeadTitle}>Tournament Configuration</span>
            </div>
            <div className={styles.cardBody}>
              <div className={styles.row2}>
                <Controller
                  name="name"
                  control={control}
                  render={({ field, fieldState }) => (
                    <TextField
                      {...field}
                      label="Tournament Title *"
                      placeholder="e.g. Spring Cup 2025"
                      error={!!fieldState.error}
                      helperText={fieldState.error?.message}
                      fullWidth
                    />
                  )}
                />
                <Controller
                  name="format"
                  control={control}
                  render={({ field, fieldState }) => (
                    <TextField
                      {...field}
                      select
                      label="Format *"
                      error={!!fieldState.error}
                      helperText={fieldState.error?.message}
                      fullWidth
                    >
                      <MenuItem value="LEAGUE">League (Round Robin)</MenuItem>
                      <MenuItem value="KNOCKOUT">Knockout</MenuItem>
                      <MenuItem value="GROUP_KNOCKOUT">Group + Knockout</MenuItem>
                    </TextField>
                  )}
                />
              </div>

              <Controller
                name="description"
                control={control}
                render={({ field }) => (
                  <TextField {...field} label="Description" placeholder="Brief description of this tournament…" multiline rows={3} fullWidth />
                )}
              />

              <div className={styles.row2}>
                <Controller
                  name="startDate"
                  control={control}
                  render={({ field, fieldState }) => (
                    <TextField
                      {...field}
                      type="date"
                      label="Start Date *"
                      slotProps={{ inputLabel: { shrink: true } }}
                      error={!!fieldState.error}
                      helperText={fieldState.error?.message}
                      fullWidth
                    />
                  )}
                />
                <Controller
                  name="endDate"
                  control={control}
                  render={({ field, fieldState }) => (
                    <TextField
                      {...field}
                      type="date"
                      label="End Date *"
                      slotProps={{ inputLabel: { shrink: true } }}
                      error={!!fieldState.error}
                      helperText={fieldState.error?.message}
                      fullWidth
                    />
                  )}
                />
              </div>

              <div className={styles.row2}>
                <Controller
                  name="maxTeams"
                  control={control}
                  render={({ field, fieldState }) => (
                    <TextField
                      {...field}
                      type="number"
                      label="Max Teams *"
                      placeholder="e.g. 8, 12, 16"
                      slotProps={{ htmlInput: { min: 2, max: 128 } }}
                      error={!!fieldState.error}
                      helperText={fieldState.error?.message ?? 'Must be a power of 2 for knockout formats.'}
                      fullWidth
                    />
                  )}
                />
                <Controller
                  name="venue"
                  control={control}
                  render={({ field }) => <TextField {...field} label="Venue / Ground" placeholder="e.g. City Stadium" fullWidth />}
                />
              </div>

              <div className={styles.divider} />
              <div className={styles.sectionLabel}>Match Rules</div>

              <div className={styles.row3}>
                <Controller
                  name="matchTime"
                  control={control}
                  render={({ field }) => (
                    <TextField {...field} type="number" label="Match Duration (min)" slotProps={{ htmlInput: { min: 1 } }} fullWidth />
                  )}
                />
                <Controller
                  name="playingMembers"
                  control={control}
                  render={({ field }) => (
                    <TextField
                      {...field}
                      type="number"
                      label="Playing Members"
                      slotProps={{ htmlInput: { min: 1, max: 11 } }}
                      helperText="Players on pitch per team."
                      fullWidth
                    />
                  )}
                />
                <Controller
                  name="maxSubstitutes"
                  control={control}
                  render={({ field }) => (
                    <TextField {...field} type="number" label="Max Substitutes" slotProps={{ htmlInput: { min: 0, max: 11 } }} fullWidth />
                  )}
                />
              </div>

              <div className={styles.actions}>
                <Button component={Link} to="/tournaments" variant="outlined" color="inherit">
                  Cancel
                </Button>
                <Button type="submit" variant="contained">
                  Next: Select Teams →
                </Button>
              </div>
            </div>
          </div>
        </form>
      )}

      {step === 2 && (
        <div className={styles.card}>
          <div className={styles.cardHead}>
            <span className={styles.cardHeadTitle}>Select Teams</span>
            <span style={{ fontSize: 11, color: 'var(--muted-clr)' }}>
              {selectedTeams.length} / {maxTeams} teams selected
            </span>
          </div>
          <div className={styles.cardBody}>
            <TextField
              size="small"
              placeholder="Search teams to add…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              fullWidth
              slotProps={{
                input: {
                  startAdornment: (
                    <InputAdornment position="start">
                      <SearchIcon sx={{ fontSize: 16 }} />
                    </InputAdornment>
                  ),
                },
              }}
            />

            {teamsLoading ? (
              <div style={{ display: 'flex', justifyContent: 'center', padding: '32px 0' }}>Loading teams…</div>
            ) : filteredTeams.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '32px 0', fontSize: 12, color: 'var(--muted-clr)' }}>No teams found.</div>
            ) : (
              <div className={styles.teamList}>
                {filteredTeams.map((team) => {
                  const selected = selectedTeams.includes(team.id)
                  const disabled = !selected && selectedTeams.length >= maxTeams
                  const colour = team.homeColour ?? '#2d3050'

                  return (
                    <div
                      key={team.id}
                      className={`${styles.teamRow} ${selected ? styles.selected : ''} ${disabled ? styles.disabled : ''}`}
                      onClick={() => !disabled && toggleTeam(team.id)}
                    >
                      <div className={styles.teamBadge} style={{ background: `${colour}33`, border: `1px solid ${colour}55`, color: colour }}>
                        {team.name.slice(0, 3).toUpperCase()}
                      </div>
                      <div className={styles.teamName}>{team.name}</div>
                      <div className={`${styles.checkbox} ${selected ? styles.checked : ''}`}>{selected && '✓'}</div>
                    </div>
                  )
                })}
              </div>
            )}

            <div className={styles.stepFooter}>
              <Button variant="outlined" color="inherit" onClick={() => setStep(1)}>
                ← Back
              </Button>
              <Button
                variant="contained"
                onClick={onFinalSubmit}
                disabled={createTournament.isPending || selectedTeams.length !== maxTeams}
              >
                {createTournament.isPending ? 'Creating…' : `Create Tournament (${selectedTeams.length}/${maxTeams} teams)`}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
