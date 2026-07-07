import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useSnackbar } from 'notistack'
import { Button, Dialog, DialogTitle, DialogContent, DialogActions, MenuItem, TextField } from '@mui/material'
import PersonAddIcon from '@mui/icons-material/PersonAdd'
import { api } from '@/lib/axios'
import { useAuth } from '@/hooks/auth/useAuth'
import { useRegisterTeamMutation } from '@/hooks/queries/tournaments'

interface OwnedTeam {
  id: string
  name: string
  owner: { id: string }
}

interface Props {
  tournamentId: string
  registeredTeamIds: string[]
  disabled?: boolean
}

export function RegisterTeamButton({ tournamentId, registeredTeamIds, disabled }: Props) {
  const { profile } = useAuth()
  const { enqueueSnackbar } = useSnackbar()
  const [open, setOpen] = useState(false)
  const [teamId, setTeamId] = useState('')
  const registerTeam = useRegisterTeamMutation(tournamentId)

  const { data: myTeams = [] } = useQuery({
    queryKey: ['teams', 'owned-by-me', profile?.id],
    queryFn: async () => {
      const { data } = await api.get<{ teams: OwnedTeam[] }>('/api/teams', { params: { limit: 50 } })
      return data.teams
    },
    enabled: open && !!profile,
  })

  const eligibleTeams = myTeams.filter((t) => t.owner.id === profile?.id && !registeredTeamIds.includes(t.id))

  if (profile?.role !== 'TEAM_OWNER' && profile?.role !== 'ADMIN') return null

  function handleRegister() {
    if (!teamId) {
      enqueueSnackbar('Select a team', { variant: 'error' })
      return
    }
    registerTeam.mutate(teamId, {
      onSuccess: () => {
        enqueueSnackbar('Team registered!', { variant: 'success' })
        setOpen(false)
        setTeamId('')
      },
      onError: (err: unknown) => {
        const message = (err as { response?: { data?: { error?: string } } })?.response?.data?.error ?? 'Failed to register'
        enqueueSnackbar(message, { variant: 'error' })
      },
    })
  }

  return (
    <>
      <Button
        size="small"
        variant="outlined"
        color="inherit"
        startIcon={<PersonAddIcon sx={{ fontSize: 16 }} />}
        onClick={() => setOpen(true)}
        disabled={disabled}
      >
        Register Team
      </Button>

      <Dialog open={open} onClose={() => setOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle>Register Team</DialogTitle>
        <DialogContent>
          <TextField
            select
            label="Select your team"
            value={teamId}
            onChange={(e) => setTeamId(e.target.value)}
            fullWidth
            sx={{ mt: 1 }}
            helperText={eligibleTeams.length === 0 ? 'No eligible teams to register.' : undefined}
          >
            {eligibleTeams.map((t) => (
              <MenuItem key={t.id} value={t.id}>
                {t.name}
              </MenuItem>
            ))}
          </TextField>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpen(false)} color="inherit">
            Cancel
          </Button>
          <Button onClick={handleRegister} variant="contained" disabled={registerTeam.isPending || !teamId}>
            {registerTeam.isPending ? 'Registering…' : 'Register'}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  )
}
