import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import {
  Box,
  Stack,
  Typography,
  TextField,
  MenuItem,
  Button,
  LinearProgress,
  Avatar,
  Alert,
  Paper,
} from '@mui/material'
import { api } from '@/lib/axios'
import { useAuth } from '@/hooks/auth/useAuth'

const STEPS = ['Profile', 'Position', 'Confirm'] as const

const schema = z.object({
  displayName: z.string().min(2, 'Minimum 2 characters').max(50, 'Maximum 50 characters'),
  position: z.enum(['GK', 'DEF', 'MID', 'FWD'], { error: 'Select a position' }),
  jerseyNumber: z
    .string()
    .min(1, 'Required')
    .refine((v) => !isNaN(parseInt(v, 10)) && parseInt(v, 10) >= 1 && parseInt(v, 10) <= 99, {
      message: 'Must be between 1 and 99',
    }),
  dateOfBirth: z.string().optional(),
})

type FormValues = z.infer<typeof schema>

const POSITION_LABELS: Record<string, string> = {
  GK: 'Goalkeeper',
  DEF: 'Defender',
  MID: 'Midfielder',
  FWD: 'Forward',
}

function getInitials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('')
}

export function SetupPage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { session } = useAuth()
  const [step, setStep] = useState(0)
  const [error, setError] = useState<string | null>(null)

  const {
    control,
    handleSubmit,
    trigger,
    watch,
    getValues,
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { displayName: '', position: undefined, jerseyNumber: '', dateOfBirth: '' },
    mode: 'onTouched',
  })

  const setupMutation = useMutation({
    mutationFn: async (values: FormValues) => {
      const { data } = await api.post('/api/users/setup', {
        displayName: values.displayName,
        position: values.position,
        jerseyNumber: parseInt(values.jerseyNumber, 10),
        dateOfBirth: values.dateOfBirth ? new Date(values.dateOfBirth).toISOString() : null,
        avatarUrl: null,
      })
      return data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['me', session?.user.id] })
      navigate('/dashboard', { replace: true })
    },
    onError: (err: unknown) => {
      const message =
        (err as { response?: { data?: { error?: string } } })?.response?.data?.error ??
        'Something went wrong. Please try again.'
      setError(message)
    },
  })

  async function nextStep() {
    const fieldsPerStep: (keyof FormValues)[][] = [
      ['displayName', 'dateOfBirth'],
      ['position', 'jerseyNumber'],
      [],
    ]
    const valid = await trigger(fieldsPerStep[step])
    if (!valid) return
    setStep((s) => Math.min(s + 1, STEPS.length - 1))
  }

  const displayName = watch('displayName')
  const progressValue = ((step + 1) / STEPS.length) * 100

  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', px: 2, py: 6 }}>
      <Stack spacing={4} sx={{ width: '100%', maxWidth: 420 }}>
        <Stack spacing={0.5} alignItems="center">
          <Typography variant="h4" fontWeight={700}>
            Welcome to Forvado
          </Typography>
          <Typography variant="body2" color="text.secondary" textAlign="center">
            Let's set up your player profile before you get started.
          </Typography>
        </Stack>

        <Stack spacing={1}>
          <Stack direction="row" justifyContent="space-between">
            {STEPS.map((s, i) => (
              <Typography
                key={s}
                variant="caption"
                fontWeight={i <= step ? 600 : 400}
                color={i <= step ? 'text.primary' : 'text.secondary'}
              >
                {s}
              </Typography>
            ))}
          </Stack>
          <LinearProgress variant="determinate" value={progressValue} sx={{ height: 6, borderRadius: 3 }} />
        </Stack>

        <form onSubmit={handleSubmit((values) => setupMutation.mutate(values))}>
          <Stack spacing={3}>
            {step === 0 && (
              <Stack spacing={2}>
                <Box display="flex" justifyContent="center">
                  <Avatar sx={{ width: 80, height: 80, fontSize: 24 }}>
                    {displayName ? getInitials(displayName) : '?'}
                  </Avatar>
                </Box>
                <Controller
                  name="displayName"
                  control={control}
                  render={({ field, fieldState }) => (
                    <TextField
                      {...field}
                      label="Display Name"
                      placeholder="e.g. Cristiano R."
                      error={!!fieldState.error}
                      helperText={fieldState.error?.message}
                      fullWidth
                    />
                  )}
                />
                <Controller
                  name="dateOfBirth"
                  control={control}
                  render={({ field, fieldState }) => (
                    <TextField
                      {...field}
                      type="date"
                      label="Date of Birth (optional)"
                      slotProps={{ inputLabel: { shrink: true } }}
                      error={!!fieldState.error}
                      helperText={fieldState.error?.message}
                      fullWidth
                    />
                  )}
                />
              </Stack>
            )}

            {step === 1 && (
              <Stack spacing={2}>
                <Controller
                  name="position"
                  control={control}
                  render={({ field, fieldState }) => (
                    <TextField
                      {...field}
                      select
                      label="Preferred Position"
                      error={!!fieldState.error}
                      helperText={fieldState.error?.message}
                      fullWidth
                    >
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
                      label="Jersey Number"
                      placeholder="e.g. 10"
                      slotProps={{ htmlInput: { min: 1, max: 99 } }}
                      error={!!fieldState.error}
                      helperText={fieldState.error?.message}
                      fullWidth
                    />
                  )}
                />
              </Stack>
            )}

            {step === 2 && (
              <Paper variant="outlined" sx={{ p: 2 }}>
                <Stack spacing={2}>
                  <Typography variant="subtitle2">Review your profile</Typography>
                  <Stack direction="row" spacing={2} alignItems="center">
                    <Avatar sx={{ width: 56, height: 56 }}>{getInitials(getValues('displayName'))}</Avatar>
                    <Stack spacing={0.25}>
                      <Typography variant="body2" fontWeight={600}>
                        {getValues('displayName')}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        #{getValues('jerseyNumber')} · {POSITION_LABELS[getValues('position')]}
                      </Typography>
                      {getValues('dateOfBirth') && (
                        <Typography variant="body2" color="text.secondary">
                          {new Date(getValues('dateOfBirth')!).toLocaleDateString()}
                        </Typography>
                      )}
                    </Stack>
                  </Stack>
                  {error && <Alert severity="error">{error}</Alert>}
                </Stack>
              </Paper>
            )}

            <Stack direction="row" spacing={2}>
              {step > 0 && (
                <Button
                  type="button"
                  variant="outlined"
                  fullWidth
                  onClick={() => setStep((s) => s - 1)}
                  disabled={setupMutation.isPending}
                >
                  Back
                </Button>
              )}
              {step < STEPS.length - 1 ? (
                <Button type="button" variant="contained" fullWidth onClick={nextStep}>
                  Next
                </Button>
              ) : (
                <Button type="submit" variant="contained" fullWidth disabled={setupMutation.isPending}>
                  {setupMutation.isPending ? 'Saving…' : 'Complete Setup'}
                </Button>
              )}
            </Stack>
          </Stack>
        </form>
      </Stack>
    </Box>
  )
}
