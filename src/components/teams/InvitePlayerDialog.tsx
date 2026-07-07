import { useState } from 'react'
import { useSnackbar } from 'notistack'
import {
  Autocomplete,
  Avatar,
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  TextField,
  Typography,
} from '@mui/material'
import PersonAddIcon from '@mui/icons-material/PersonAdd'
import CloseIcon from '@mui/icons-material/Close'
import { useDebounce } from '@/hooks/use-debounce'
import { useUserSearch, useInvitePlayerMutation, type UserSearchResult } from '@/hooks/queries/teams'

interface Props {
  teamId: string
  memberUserIds: string[]
}

export function InvitePlayerDialog({ teamId, memberUserIds }: Props) {
  const { enqueueSnackbar } = useSnackbar()
  const [open, setOpen] = useState(false)
  const [inputValue, setInputValue] = useState('')
  const [selected, setSelected] = useState<UserSearchResult | null>(null)

  const debouncedQuery = useDebounce(inputValue, 350)
  const { data: results, isFetching } = useUserSearch(debouncedQuery)
  const inviteMutation = useInvitePlayerMutation()

  const memberSet = new Set(memberUserIds)

  function handleOpen() {
    setOpen(true)
    setInputValue('')
    setSelected(null)
  }

  function handleClose() {
    setOpen(false)
  }

  function handleInvite() {
    if (!selected) return
    inviteMutation.mutate(
      { teamId, userId: selected.id },
      {
        onSuccess: () => {
          enqueueSnackbar(`Invitation sent to ${selected.displayName}`, { variant: 'success' })
          handleClose()
        },
        onError: (err: unknown) => {
          const message =
            (err as { response?: { data?: { error?: string } } })?.response?.data?.error ??
            'Failed to send invitation'
          enqueueSnackbar(message, { variant: 'error' })
        },
      }
    )
  }

  return (
    <>
      <Button variant="contained" size="small" startIcon={<PersonAddIcon />} onClick={handleOpen}>
        Invite Player
      </Button>

      <Dialog open={open} onClose={handleClose} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          Invite a Player
          <IconButton size="small" onClick={handleClose}>
            <CloseIcon fontSize="small" />
          </IconButton>
        </DialogTitle>
        <DialogContent>
          <Autocomplete
            autoHighlight
            options={results ?? []}
            value={selected}
            inputValue={inputValue}
            onInputChange={(_e, value) => setInputValue(value)}
            onChange={(_e, value) => setSelected(value)}
            getOptionLabel={(option) => option.displayName}
            isOptionEqualToValue={(option, value) => option.id === value.id}
            getOptionDisabled={(option) => memberSet.has(option.id)}
            loading={isFetching}
            noOptionsText={inputValue.trim().length < 2 ? 'Type at least 2 characters to search.' : 'No players found.'}
            filterOptions={(x) => x}
            renderOption={(props, option) => {
              const { key, ...rest } = props
              const isAlreadyMember = memberSet.has(option.id)
              return (
                <Box key={key} component="li" {...rest} sx={{ display: 'flex', gap: 1.5, alignItems: 'center' }}>
                  <Avatar src={option.avatarUrl ?? undefined} sx={{ width: 28, height: 28, fontSize: 12 }}>
                    {option.displayName.charAt(0)}
                  </Avatar>
                  <Box sx={{ minWidth: 0, flex: 1 }}>
                    <Typography variant="body2" noWrap>
                      {option.displayName}
                    </Typography>
                    <Typography variant="caption" color="text.secondary" noWrap component="div">
                      {option.email}
                    </Typography>
                  </Box>
                  {isAlreadyMember && (
                    <Typography variant="caption" color="text.secondary" sx={{ flexShrink: 0 }}>
                      Already a member
                    </Typography>
                  )}
                </Box>
              )
            }}
            renderInput={(params) => (
              <TextField
                {...params}
                autoFocus
                margin="dense"
                placeholder="Search by name or email…"
                slotProps={{
                  input: {
                    ...params.InputProps,
                    endAdornment: (
                      <>
                        {isFetching ? <CircularProgress size={16} /> : null}
                        {params.InputProps.endAdornment}
                      </>
                    ),
                  },
                }}
              />
            )}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={handleClose} color="inherit">
            Cancel
          </Button>
          <Button
            onClick={handleInvite}
            variant="contained"
            disabled={!selected || memberSet.has(selected.id) || inviteMutation.isPending}
          >
            {inviteMutation.isPending ? 'Sending…' : 'Send Invite'}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  )
}
