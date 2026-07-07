import { useMemo, useState } from 'react'
import { useSnackbar } from 'notistack'
import { Box, Button, CircularProgress, InputAdornment, TextField, Typography } from '@mui/material'
import SearchIcon from '@mui/icons-material/Search'
import GroupsIcon from '@mui/icons-material/Groups'
import { useDebounce } from '@/hooks/use-debounce'
import { useAuth } from '@/hooks/auth/useAuth'
import { useTeams, useJoinRequestMutation } from '@/hooks/queries/teams'
import { TeamCard } from './TeamCard'
import styles from './TeamJoinSearch.module.scss'

export function TeamJoinSearch() {
  const { profile } = useAuth()
  const { enqueueSnackbar } = useSnackbar()
  const [search, setSearch] = useState('')
  const debouncedSearch = useDebounce(search, 300)
  const [requestedIds, setRequestedIds] = useState<Set<string>>(new Set())

  const { data, isLoading } = useTeams({ q: debouncedSearch || undefined, limit: 40 })
  const joinMutation = useJoinRequestMutation()

  const teams = useMemo(() => data?.teams ?? [], [data])

  function handleRequestJoin(teamId: string, teamName: string) {
    joinMutation.mutate(teamId, {
      onSuccess: () => {
        enqueueSnackbar(`Join request sent to ${teamName}`, { variant: 'success' })
        setRequestedIds((prev) => new Set(prev).add(teamId))
      },
      onError: (err: unknown) => {
        const message =
          (err as { response?: { data?: { error?: string } } })?.response?.data?.error ??
          'Failed to send request'
        enqueueSnackbar(message, { variant: 'error' })
      },
    })
  }

  return (
    <Box className={styles.wrapper}>
      <div className={styles.headerRow}>
        <Typography className={styles.headerLabel}>Search &amp; Request to Join</Typography>
        <Typography className={styles.headerHint}>Request sent to team owner for approval</Typography>
      </div>

      <div className={styles.body}>
        <TextField
          fullWidth
          size="small"
          placeholder="Search by team name…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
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

        {isLoading ? (
          <div className={styles.centered}>
            <CircularProgress size={22} />
          </div>
        ) : teams.length === 0 ? (
          <div className={styles.empty}>
            <GroupsIcon sx={{ fontSize: 28, opacity: 0.35 }} />
            <Typography variant="body2" color="text.secondary">
              No teams found.
            </Typography>
          </div>
        ) : (
          <div className={styles.grid}>
            {teams.map((team) => {
              const isOwnTeam = team.ownerId === profile?.id
              const alreadyRequested = requestedIds.has(team.id)
              const isPending = joinMutation.isPending && joinMutation.variables === team.id

              const action =
                !isOwnTeam && team.isAcceptingRequests ? (
                  <Button
                    size="small"
                    variant={alreadyRequested ? 'outlined' : 'contained'}
                    fullWidth
                    disabled={alreadyRequested || isPending}
                    onClick={(e) => {
                      e.preventDefault()
                      handleRequestJoin(team.id, team.name)
                    }}
                  >
                    {isPending ? 'Sending…' : alreadyRequested ? 'Request Sent' : 'Request to Join'}
                  </Button>
                ) : undefined

              return <TeamCard key={team.id} team={team} footerAction={action} />
            })}
          </div>
        )}
      </div>
    </Box>
  )
}
