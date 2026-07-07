import { Link } from 'react-router-dom'
import { Box, CircularProgress, IconButton, Paper, Stack, Typography } from '@mui/material'
import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import { useAuth } from '@/hooks/auth/useAuth'
import { EditProfileForm } from '@/components/profile/EditProfileForm'

export function ProfilePage() {
  const { profile, isLoading } = useAuth()

  return (
    <Box sx={{ maxWidth: 480, mx: 'auto' }}>
      <Stack spacing={3}>
        <Stack direction="row" spacing={1.5} alignItems="center">
          <IconButton component={Link} to="/dashboard" size="small">
            <ArrowBackIcon fontSize="small" />
          </IconButton>
          <Typography variant="h5" fontWeight={700}>
            Profile
          </Typography>
        </Stack>

        <Paper variant="outlined" sx={{ p: 3, borderRadius: 3 }}>
          {isLoading || !profile ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
              <CircularProgress size={24} />
            </Box>
          ) : (
            <EditProfileForm user={profile} />
          )}
        </Paper>
      </Stack>
    </Box>
  )
}
