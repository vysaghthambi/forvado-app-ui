import { useState } from 'react'
import { useSnackbar } from 'notistack'
import {
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  MenuItem,
  Stack,
  ToggleButton,
  ToggleButtonGroup,
  Alert,
} from '@mui/material'
import AddIcon from '@mui/icons-material/Add'
import { useCreateFixtureMutation, type TournamentTeamEntry, type TournamentGroup } from '@/hooks/queries/tournaments'

type MatchType = 'group' | 'knockout'

/** Mirrors services/knockout.ts `roundLabel()` on the backend. */
function roundLabel(matchesInRound: number): string {
  switch (matchesInRound) {
    case 1: return 'FINAL'
    case 2: return 'SEMI-FINAL'
    case 4: return 'QUARTER FINAL'
    case 8: return 'PRE-QUARTER FINAL'
    case 16: return 'ROUND OF 32'
    case 32: return 'ROUND OF 64'
    case 64: return 'ROUND OF 128'
    default: return `ROUND OF ${matchesInRound * 2}`
  }
}

const MANUAL_ROUND_OPTIONS = [16, 8, 4, 2, 1].map(roundLabel)

interface Props {
  tournamentId: string
  format: string
  teams: TournamentTeamEntry[]
  groups: TournamentGroup[]
  matchCount: number
  matchTime: number
  playingMembers: number
  maxSubstitutes: number
  venue: string
  knockoutRoundSize: number | null
  takenBracketSlots: number[]
}

export function CreateFixtureDialog({
  tournamentId, format, teams, groups, matchCount, matchTime, playingMembers, maxSubstitutes, venue: defaultVenue,
  knockoutRoundSize, takenBracketSlots,
}: Props) {
  const { enqueueSnackbar } = useSnackbar()
  const [open, setOpen] = useState(false)
  const createFixture = useCreateFixtureMutation(tournamentId)

  const isGroupKnockout = format === 'GROUP_KNOCKOUT'
  const availableSlots = knockoutRoundSize
    ? Array.from({ length: knockoutRoundSize }, (_, i) => i + 1).filter((s) => !takenBracketSlots.includes(s))
    : []

  const [matchType, setMatchType] = useState<MatchType>('group')
  const [matchNumber, setMatchNumber] = useState(String(matchCount + 1))
  const [selectedGroupId, setSelectedGroupId] = useState('')
  const [homeTeamId, setHomeTeamId] = useState('')
  const [awayTeamId, setAwayTeamId] = useState('')
  const [scheduledAt, setScheduledAt] = useState('')
  const [venue, setVenue] = useState(defaultVenue)
  const [round, setRound] = useState(isGroupKnockout ? 'GROUP' : '')
  const [bracketSlot, setBracketSlot] = useState(String(availableSlots[0] ?? ''))
  const [matchTimeVal, setMatchTimeVal] = useState(String(matchTime))
  const [playingCount, setPlayingCount] = useState(String(playingMembers))
  const [subsCount, setSubsCount] = useState(String(maxSubstitutes))

  const isGroupMatch = isGroupKnockout && matchType === 'group'
  const isKnockoutMatch = isGroupKnockout && matchType === 'knockout'

  const availableTeams = isGroupMatch && selectedGroupId ? teams.filter((t) => t.group?.id === selectedGroupId) : teams

  function reset() {
    setMatchType('group')
    setMatchNumber(String(matchCount + 1))
    setSelectedGroupId('')
    setHomeTeamId('')
    setAwayTeamId('')
    setScheduledAt('')
    setVenue(defaultVenue)
    setRound(isGroupKnockout ? 'GROUP' : '')
    setBracketSlot(String(availableSlots[0] ?? ''))
    setMatchTimeVal(String(matchTime))
    setPlayingCount(String(playingMembers))
    setSubsCount(String(maxSubstitutes))
  }

  function handleOpen(v: boolean) {
    setOpen(v)
    if (v) reset()
  }

  function handleMatchTypeChange(t: MatchType) {
    setMatchType(t)
    setSelectedGroupId('')
    setHomeTeamId('')
    setAwayTeamId('')
    setRound(t === 'group' ? 'GROUP' : '')
    setBracketSlot(String(availableSlots[0] ?? ''))
  }

  function handleGroupChange(gid: string) {
    setSelectedGroupId(gid)
    setHomeTeamId('')
    setAwayTeamId('')
  }

  function handleSubmit() {
    if (!homeTeamId || !awayTeamId || !scheduledAt) {
      enqueueSnackbar('Home team, away team, and date/time are required', { variant: 'error' })
      return
    }
    if (homeTeamId === awayTeamId) {
      enqueueSnackbar('Home and away teams must be different', { variant: 'error' })
      return
    }
    if (isGroupMatch && !selectedGroupId) {
      enqueueSnackbar('Select a group for this match', { variant: 'error' })
      return
    }
    if (isKnockoutMatch && !bracketSlot) {
      enqueueSnackbar('Select a bracket slot for this match', { variant: 'error' })
      return
    }

    createFixture.mutate(
      {
        homeTeamId,
        awayTeamId,
        scheduledAt,
        venue: venue || undefined,
        groupId: isGroupMatch ? selectedGroupId : undefined,
        round: isKnockoutMatch ? undefined : round || undefined,
        bracketSlot: isKnockoutMatch ? parseInt(bracketSlot, 10) : undefined,
        matchOrder: matchNumber ? parseInt(matchNumber, 10) : undefined,
        matchTime: matchTimeVal,
        playingMembers: playingCount,
        maxSubstitutes: subsCount,
      },
      {
        onSuccess: () => {
          enqueueSnackbar('Fixture created!', { variant: 'success' })
          setOpen(false)
        },
        onError: (err: unknown) => {
          const message = (err as { response?: { data?: { error?: string } } })?.response?.data?.error ?? 'Failed to create fixture'
          enqueueSnackbar(message, { variant: 'error' })
        },
      }
    )
  }

  const teamDisabled = isGroupMatch && !selectedGroupId

  return (
    <>
      <Button variant="contained" startIcon={<AddIcon />} onClick={() => handleOpen(true)}>
        Add Fixture
      </Button>

      <Dialog open={open} onClose={() => handleOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Create Fixture</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField
              type="number"
              label="Match #"
              value={matchNumber}
              onChange={(e) => setMatchNumber(e.target.value)}
              slotProps={{ htmlInput: { min: 1 } }}
              sx={{ width: 140 }}
            />

            {isGroupKnockout && (
              <ToggleButtonGroup
                value={matchType}
                exclusive
                size="small"
                onChange={(_e, v) => v && handleMatchTypeChange(v)}
              >
                <ToggleButton value="group">Group</ToggleButton>
                <ToggleButton value="knockout">Knockout</ToggleButton>
              </ToggleButtonGroup>
            )}

            {isGroupMatch && (
              <TextField select label="Group *" value={selectedGroupId} onChange={(e) => handleGroupChange(e.target.value)} fullWidth>
                <MenuItem value="">Select group…</MenuItem>
                {groups.map((g) => (
                  <MenuItem key={g.id} value={g.id}>
                    Group {g.name}
                  </MenuItem>
                ))}
              </TextField>
            )}
            {isGroupMatch && selectedGroupId && availableTeams.length === 0 && (
              <Alert severity="warning">No teams assigned to this group yet.</Alert>
            )}

            {isKnockoutMatch ? (
              knockoutRoundSize ? (
                availableSlots.length === 0 ? (
                  <Alert severity="warning">All {knockoutRoundSize} Round 1 slots are filled.</Alert>
                ) : (
                  <TextField
                    select
                    label={`Bracket Slot — ${roundLabel(knockoutRoundSize)} *`}
                    value={bracketSlot}
                    onChange={(e) => setBracketSlot(e.target.value)}
                    fullWidth
                  >
                    {availableSlots.map((s) => (
                      <MenuItem key={s} value={s}>
                        Slot {s} of {knockoutRoundSize}
                      </MenuItem>
                    ))}
                  </TextField>
                )
              ) : (
                <Alert severity="warning">Start the knockout stage from the Manage page before creating knockout fixtures.</Alert>
              )
            ) : isGroupMatch ? (
              <TextField select label="Round" value="GROUP" disabled fullWidth>
                <MenuItem value="GROUP">Group</MenuItem>
              </TextField>
            ) : (
              <TextField select label="Round" value={round} onChange={(e) => setRound(e.target.value)} fullWidth>
                <MenuItem value="">None</MenuItem>
                {MANUAL_ROUND_OPTIONS.map((r) => (
                  <MenuItem key={r} value={r}>
                    {r}
                  </MenuItem>
                ))}
              </TextField>
            )}

            <Stack direction="row" spacing={2}>
              <TextField
                select
                label="Home Team *"
                value={homeTeamId}
                onChange={(e) => setHomeTeamId(e.target.value)}
                disabled={teamDisabled}
                fullWidth
              >
                <MenuItem value="">{teamDisabled ? 'Pick group first' : 'Select team…'}</MenuItem>
                {availableTeams.map(({ team }) => (
                  <MenuItem key={team.id} value={team.id} disabled={team.id === awayTeamId}>
                    {team.name}
                  </MenuItem>
                ))}
              </TextField>
              <TextField
                select
                label="Away Team *"
                value={awayTeamId}
                onChange={(e) => setAwayTeamId(e.target.value)}
                disabled={teamDisabled}
                fullWidth
              >
                <MenuItem value="">{teamDisabled ? 'Pick group first' : 'Select team…'}</MenuItem>
                {availableTeams.map(({ team }) => (
                  <MenuItem key={team.id} value={team.id} disabled={team.id === homeTeamId}>
                    {team.name}
                  </MenuItem>
                ))}
              </TextField>
            </Stack>

            <Stack direction="row" spacing={2}>
              <TextField
                type="datetime-local"
                label="Date & Time *"
                value={scheduledAt}
                onChange={(e) => setScheduledAt(e.target.value)}
                slotProps={{ inputLabel: { shrink: true } }}
                fullWidth
              />
              <TextField label="Venue" placeholder="Optional" value={venue} onChange={(e) => setVenue(e.target.value)} fullWidth />
            </Stack>

            <Stack spacing={1}>
              <div style={{ fontSize: 11, color: 'var(--muted-clr)' }}>
                Match settings <em>(prefilled from tournament config)</em>
              </div>
              <Stack direction="row" spacing={2}>
                <TextField
                  type="number"
                  label="Match Time (min)"
                  value={matchTimeVal}
                  onChange={(e) => setMatchTimeVal(e.target.value)}
                  slotProps={{ htmlInput: { min: 10, max: 120 } }}
                  fullWidth
                />
                <TextField
                  type="number"
                  label="Players"
                  value={playingCount}
                  onChange={(e) => setPlayingCount(e.target.value)}
                  slotProps={{ htmlInput: { min: 5, max: 15 } }}
                  fullWidth
                />
                <TextField
                  type="number"
                  label="Substitutes"
                  value={subsCount}
                  onChange={(e) => setSubsCount(e.target.value)}
                  slotProps={{ htmlInput: { min: 0, max: 10 } }}
                  fullWidth
                />
              </Stack>
            </Stack>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => handleOpen(false)} color="inherit">
            Cancel
          </Button>
          <Button onClick={handleSubmit} variant="contained" disabled={createFixture.isPending}>
            {createFixture.isPending ? 'Creating…' : 'Create Fixture'}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  )
}
