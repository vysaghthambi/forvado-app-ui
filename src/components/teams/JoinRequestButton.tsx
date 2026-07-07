import { useState } from 'react'
import { useSnackbar } from 'notistack'
import { Button } from '@mui/material'
import { useJoinRequestMutation } from '@/hooks/queries/teams'

interface Props {
  teamId: string
  isAccepting: boolean
}

export function JoinRequestButton({ teamId, isAccepting }: Props) {
  const { enqueueSnackbar } = useSnackbar()
  const [requested, setRequested] = useState(false)
  const joinMutation = useJoinRequestMutation()

  if (!isAccepting) return null

  if (requested) {
    return (
      <Button variant="outlined" size="small" disabled>
        Request Pending
      </Button>
    )
  }

  function handleRequest() {
    joinMutation.mutate(teamId, {
      onSuccess: () => {
        enqueueSnackbar('Join request sent!', { variant: 'success' })
        setRequested(true)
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
    <Button variant="contained" size="small" onClick={handleRequest} disabled={joinMutation.isPending}>
      {joinMutation.isPending ? 'Sending…' : 'Request to Join'}
    </Button>
  )
}
