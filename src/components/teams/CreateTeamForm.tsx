import { useNavigate, Link } from 'react-router-dom'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useSnackbar } from 'notistack'
import {
  Box,
  Stack,
  TextField,
  Button,
  Typography,
  Switch,
  FormControlLabel,
} from '@mui/material'
import { useCreateTeamMutation } from '@/hooks/queries/teams'
import styles from './CreateTeamForm.module.scss'

const schema = z.object({
  name: z.string().min(2, 'Min 2 characters').max(60, 'Max 60 characters'),
  description: z.string().max(500, 'Max 500 characters').optional(),
  homeColour: z
    .string()
    .regex(/^#[0-9A-Fa-f]{6}$/, 'Invalid hex colour')
    .optional()
    .or(z.literal('')),
  shortCode: z
    .string()
    .min(2, 'Min 2 letters')
    .max(3, 'Max 3 letters')
    .regex(/^[A-Z]+$/, 'Must be 2-3 uppercase letters')
    .optional()
    .or(z.literal('')),
  isAcceptingRequests: z.boolean(),
})

type FormValues = z.infer<typeof schema>

// Preset colour pairs: [bgDark, fgBright]
const COLOUR_PRESETS: [string, string][] = [
  ['#1a3a7a', '#7ab4ff'],
  ['#7a1a1a', '#ff7a7a'],
  ['#1a5c1a', '#2ddb7f'],
  ['#5c3d00', '#f5c842'],
  ['#3d1a5c', '#c87aff'],
  ['#1a4a5c', '#2ddbbe'],
  ['#5c1a3d', '#ff7ab4'],
  ['#2a2a2a', '#b0b0b0'],
]

function getInitials(name: string) {
  return name
    .split(' ')
    .slice(0, 2)
    .map((w) => w[0] ?? '')
    .join('')
    .toUpperCase()
}

export function CreateTeamForm() {
  const navigate = useNavigate()
  const { enqueueSnackbar } = useSnackbar()
  const createTeamMutation = useCreateTeamMutation()

  const { control, handleSubmit, watch, setValue, register } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { name: '', description: '', homeColour: '#1a3a7a', shortCode: '', isAcceptingRequests: true },
  })

  const teamName = watch('name')
  const homeColour = watch('homeColour') || '#1a3a7a'
  const shortCode = watch('shortCode')

  const preset = COLOUR_PRESETS.find(([bg]) => bg === homeColour)
  const fgColour = preset ? preset[1] : '#ffffff'
  const initials = teamName ? getInitials(teamName) : 'TM'

  function onSubmit(values: FormValues) {
    createTeamMutation.mutate(
      {
        name: values.name,
        description: values.description || null,
        homeColour: values.homeColour || null,
        shortCode: values.shortCode || null,
        isAcceptingRequests: values.isAcceptingRequests,
      },
      {
        onSuccess: (team) => {
          enqueueSnackbar('Team created!', { variant: 'success' })
          navigate(`/teams/${team.id}`)
        },
        onError: (err: unknown) => {
          const message =
            (err as { response?: { data?: { error?: string } } })?.response?.data?.error ??
            'Failed to create team'
          enqueueSnackbar(message, { variant: 'error' })
        },
      }
    )
  }

  return (
    <Box component="form" onSubmit={handleSubmit(onSubmit)} className={styles.form}>
      <Box className={styles.card}>
        <div className={styles.cardHeader}>
          <Typography className={styles.cardHeaderLabel}>Team Identity</Typography>
        </div>

        <Stack spacing={2.5} className={styles.cardBody}>
          {/* Banner preview */}
          <div className={styles.banner} style={{ background: homeColour, borderColor: `${homeColour}66` }}>
            <div className={styles.bannerContent}>
              <div className={styles.bannerCode} style={{ color: fgColour }}>
                {shortCode || initials}
              </div>
              {teamName && (
                <div className={styles.bannerName} style={{ color: fgColour }}>
                  {teamName}
                </div>
              )}
            </div>
          </div>

          {/* Colour swatches */}
          <div>
            <Typography variant="caption" color="text.secondary" gutterBottom display="block">
              Team Colour
            </Typography>
            <div className={styles.swatches}>
              {COLOUR_PRESETS.map(([bg]) => {
                const isSelected = homeColour === bg
                return (
                  <button
                    key={bg}
                    type="button"
                    className={styles.swatch}
                    data-selected={isSelected}
                    style={{ background: bg }}
                    onClick={() => setValue('homeColour', bg)}
                  />
                )
              })}
              <input
                type="color"
                className={styles.colourPicker}
                value={homeColour}
                onChange={(e) => setValue('homeColour', e.target.value)}
                title="Custom colour"
              />
              <input type="hidden" {...register('homeColour')} />
            </div>
          </div>

          <Stack direction="row" spacing={2}>
            <Controller
              name="name"
              control={control}
              render={({ field, fieldState }) => (
                <TextField
                  {...field}
                  label="Team Name"
                  placeholder="e.g. Phoenix FC"
                  error={!!fieldState.error}
                  helperText={fieldState.error?.message}
                  fullWidth
                />
              )}
            />
            <Controller
              name="shortCode"
              control={control}
              render={({ field, fieldState }) => (
                <TextField
                  {...field}
                  label="Short Code"
                  placeholder="e.g. FCB"
                  slotProps={{ htmlInput: { maxLength: 3 } }}
                  onChange={(e) => field.onChange(e.target.value.toUpperCase().replace(/[^A-Z]/g, ''))}
                  error={!!fieldState.error}
                  helperText={fieldState.error?.message}
                  fullWidth
                />
              )}
            />
          </Stack>

          <Controller
            name="description"
            control={control}
            render={({ field, fieldState }) => (
              <TextField
                {...field}
                label="Description"
                placeholder="Brief description of your team…"
                multiline
                rows={3}
                error={!!fieldState.error}
                helperText={fieldState.error?.message}
                fullWidth
              />
            )}
          />

          <Controller
            name="isAcceptingRequests"
            control={control}
            render={({ field }) => (
              <FormControlLabel
                control={<Switch checked={field.value} onChange={(e) => field.onChange(e.target.checked)} />}
                label="Accept join requests from players"
              />
            )}
          />
        </Stack>
      </Box>

      <Stack direction="row" justifyContent="flex-end" spacing={1.5}>
        <Button component={Link} to="/teams" variant="outlined" color="inherit">
          Cancel
        </Button>
        <Button type="submit" variant="contained" disabled={createTeamMutation.isPending}>
          {createTeamMutation.isPending ? 'Creating…' : 'Create Team'}
        </Button>
      </Stack>
    </Box>
  )
}
