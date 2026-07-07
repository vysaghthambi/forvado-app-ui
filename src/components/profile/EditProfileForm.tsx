import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useSnackbar } from 'notistack'
import { Avatar, Badge, Box, Button, MenuItem, Stack, TextField, Typography } from '@mui/material'
import type { Profile } from '@/hooks/auth/useAuth'
import { useUpdateProfileMutation } from '@/hooks/queries/users'

const POSITION_LABELS: Record<string, string> = {
  GK: 'Goalkeeper',
  DEF: 'Defender',
  MID: 'Midfielder',
  FWD: 'Forward',
}

const ROLE_LABELS: Record<string, string> = {
  PLAYER: 'Player',
  TEAM_OWNER: 'Team Owner',
  ADMIN: 'Administrator',
}

const schema = z
  .object({
    displayName: z.string().min(2, 'Display name must be at least 2 characters').max(50, 'Maximum 50 characters'),
    position: z.union([z.enum(['GK', 'DEF', 'MID', 'FWD']), z.literal('')]),
    jerseyNumber: z.string(),
    dateOfBirth: z.string(),
  })
  .refine(
    (v) => v.jerseyNumber === '' || (!isNaN(parseInt(v.jerseyNumber, 10)) && parseInt(v.jerseyNumber, 10) >= 1 && parseInt(v.jerseyNumber, 10) <= 99),
    { message: 'Must be between 1 and 99', path: ['jerseyNumber'] }
  )

type FormValues = z.infer<typeof schema>

interface Props {
  user: Profile
}

export function EditProfileForm({ user }: Props) {
  const { enqueueSnackbar } = useSnackbar()
  const updateProfile = useUpdateProfileMutation()

  const { control, handleSubmit } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      displayName: user.displayName,
      position: user.position ?? '',
      jerseyNumber: user.jerseyNumber?.toString() ?? '',
      dateOfBirth: user.dateOfBirth ? new Date(user.dateOfBirth).toISOString().split('T')[0] : '',
    },
    mode: 'onTouched',
  })

  function onSubmit(values: FormValues) {
    updateProfile.mutate(
      {
        displayName: values.displayName.trim(),
        ...(values.position ? { position: values.position } : {}),
        ...(values.jerseyNumber ? { jerseyNumber: parseInt(values.jerseyNumber, 10) } : {}),
        dateOfBirth: values.dateOfBirth ? new Date(values.dateOfBirth).toISOString() : null,
      },
      {
        onSuccess: () => enqueueSnackbar('Profile updated!', { variant: 'success' }),
        onError: (err: unknown) => {
          const message =
            (err as { response?: { data?: { error?: string } } })?.response?.data?.error ??
            'Failed to update profile'
          enqueueSnackbar(message, { variant: 'error' })
        },
      }
    )
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      <Stack spacing={3}>
        <Stack direction="row" spacing={2} alignItems="center">
          <Avatar src={user.avatarUrl ?? undefined} sx={{ width: 64, height: 64, fontSize: 24 }}>
            {user.displayName.charAt(0).toUpperCase()}
          </Avatar>
          <Box>
            <Typography fontWeight={600}>{user.displayName}</Typography>
            <Typography variant="body2" color="text.secondary">
              {user.email}
            </Typography>
            <Badge
              component="span"
              sx={{
                display: 'inline-block',
                mt: 0.5,
                px: 1,
                py: 0.25,
                borderRadius: 1,
                fontSize: 11,
                bgcolor: 'action.selected',
              }}
            >
              {ROLE_LABELS[user.role] ?? user.role}
            </Badge>
          </Box>
        </Stack>

        <Controller
          name="displayName"
          control={control}
          render={({ field, fieldState }) => (
            <TextField
              {...field}
              label="Display Name *"
              placeholder="Your name"
              slotProps={{ htmlInput: { maxLength: 50 } }}
              error={!!fieldState.error}
              helperText={fieldState.error?.message}
              fullWidth
            />
          )}
        />

        <Stack direction="row" spacing={2}>
          <Controller
            name="position"
            control={control}
            render={({ field, fieldState }) => (
              <TextField
                {...field}
                select
                label="Position"
                error={!!fieldState.error}
                helperText={fieldState.error?.message}
                fullWidth
              >
                <MenuItem value="">— None —</MenuItem>
                {Object.entries(POSITION_LABELS).map(([value, label]) => (
                  <MenuItem key={value} value={value}>
                    {label}
                  </MenuItem>
                ))}
              </TextField>
            )}
          />

          <Controller
            name="jerseyNumber"
            control={control}
            render={({ field, fieldState }) => (
              <TextField
                {...field}
                type="number"
                label="Preferred Jersey #"
                placeholder="e.g. 10"
                slotProps={{ htmlInput: { min: 1, max: 99 } }}
                error={!!fieldState.error}
                helperText={fieldState.error?.message}
                fullWidth
              />
            )}
          />
        </Stack>

        <Controller
          name="dateOfBirth"
          control={control}
          render={({ field, fieldState }) => (
            <TextField
              {...field}
              type="date"
              label="Date of Birth"
              slotProps={{ inputLabel: { shrink: true }, htmlInput: { max: new Date().toISOString().split('T')[0] } }}
              error={!!fieldState.error}
              helperText={fieldState.error?.message}
              fullWidth
            />
          )}
        />

        <Button type="submit" variant="contained" fullWidth disabled={updateProfile.isPending}>
          {updateProfile.isPending ? 'Saving…' : 'Save Changes'}
        </Button>
      </Stack>
    </form>
  )
}
