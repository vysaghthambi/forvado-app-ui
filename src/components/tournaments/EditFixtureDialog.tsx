import { useState } from 'react'
import { useSnackbar } from 'notistack'
import { Dialog, DialogTitle, DialogContent, DialogActions, Button, TextField, MenuItem, IconButton, Stack } from '@mui/material'
import EditIcon from '@mui/icons-material/Edit'
import { useUpdateFixtureMutation } from '@/hooks/queries/tournaments'

const ROUND_OPTIONS = ['GROUP', 'ROUND OF 32', 'PRE-QUARTER FINAL', 'QUARTER FINAL', 'SEMI-FINAL', 'FINAL']

interface Props {
  tournamentId: string
  matchId: string
  scheduledAt: string | null
  venue: string | null
  round: string | null
}

function toDatetimeLocal(iso: string | null) {
  if (!iso) return ''
  const d = new Date(iso)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

export function EditFixtureDialog({ tournamentId, matchId, scheduledAt: initialScheduledAt, venue: initialVenue, round: initialRound }: Props) {
  const { enqueueSnackbar } = useSnackbar()
  const [open, setOpen] = useState(false)
  const [scheduledAt, setScheduledAt] = useState(toDatetimeLocal(initialScheduledAt))
  const [venue, setVenue] = useState(initialVenue ?? '')
  const [round, setRound] = useState(initialRound ?? '')

  const updateFixture = useUpdateFixtureMutation()

  function handleOpen() {
    setScheduledAt(toDatetimeLocal(initialScheduledAt))
    setVenue(initialVenue ?? '')
    setRound(initialRound ?? '')
    setOpen(true)
  }

  function handleSubmit() {
    if (!scheduledAt) {
      enqueueSnackbar('Date & time is required', { variant: 'error' })
      return
    }
    updateFixture.mutate(
      {
        tournamentId,
        matchId,
        scheduledAt: new Date(scheduledAt).toISOString(),
        venue: venue || null,
        round: round || null,
      },
      {
        onSuccess: () => {
          enqueueSnackbar('Fixture updated!', { variant: 'success' })
          setOpen(false)
        },
        onError: (err: unknown) => {
          const message = (err as { response?: { data?: { error?: string } } })?.response?.data?.error ?? 'Failed to update fixture'
          enqueueSnackbar(message, { variant: 'error' })
        },
      }
    )
  }

  return (
    <>
      <IconButton
        size="small"
        title="Edit fixture"
        onClick={(e) => {
          e.preventDefault()
          e.stopPropagation()
          handleOpen()
        }}
        sx={{
          width: 28,
          height: 28,
          borderRadius: '6px',
          bgcolor: 'var(--bg2)',
          border: '1px solid var(--border)',
          color: 'var(--muted-clr)',
        }}
      >
        <EditIcon sx={{ fontSize: 14 }} />
      </IconButton>

      <Dialog open={open} onClose={() => setOpen(false)} maxWidth="xs" fullWidth onClick={(e) => e.stopPropagation()}>
        <DialogTitle>Edit Fixture</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField
              type="datetime-local"
              label="Date & Time"
              value={scheduledAt}
              onChange={(e) => setScheduledAt(e.target.value)}
              slotProps={{ inputLabel: { shrink: true } }}
              fullWidth
            />
            <TextField label="Venue" placeholder="Optional" value={venue} onChange={(e) => setVenue(e.target.value)} fullWidth />
            <TextField select label="Round" value={round} onChange={(e) => setRound(e.target.value)} fullWidth>
              <MenuItem value="">None</MenuItem>
              {ROUND_OPTIONS.map((r) => (
                <MenuItem key={r} value={r}>
                  {r}
                </MenuItem>
              ))}
            </TextField>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpen(false)} color="inherit">
            Cancel
          </Button>
          <Button onClick={handleSubmit} variant="contained" disabled={updateFixture.isPending}>
            {updateFixture.isPending ? 'Saving…' : 'Save Changes'}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  )
}
