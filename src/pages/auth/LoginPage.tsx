import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Box, Button, Stack, Typography, Alert } from '@mui/material'
import { supabase } from '@/lib/supabaseClient'
import { useDocumentTitle } from '@/hooks/use-document-title'

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
        fill="#4285F4"
      />
      <path
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
        fill="#34A853"
      />
      <path
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
        fill="#FBBC05"
      />
      <path
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
        fill="#EA4335"
      />
    </svg>
  )
}

export function LoginPage() {
  useDocumentTitle('Sign In — Forvado')
  const [searchParams] = useSearchParams()
  const errorParam = searchParams.get('error')
  const redirectTo = searchParams.get('redirectTo')

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(
    errorParam === 'auth_failed' ? 'Authentication failed. Please try again.' : null
  )

  async function handleGoogle() {
    setLoading(true)
    setError(null)
    const callbackUrl = new URL('/auth/callback', window.location.origin)
    if (redirectTo) callbackUrl.searchParams.set('redirectTo', redirectTo)

    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: callbackUrl.toString() },
    })
    if (error) {
      setError(error.message)
      setLoading(false)
    }
  }

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        px: 2,
      }}
    >
      <Stack spacing={3} sx={{ width: '100%', maxWidth: 360 }}>
        <Stack spacing={0.5} alignItems="center">
          <Typography variant="h4" fontWeight={700}>
            Forvado
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Football Tournament Tracker
          </Typography>
        </Stack>

        <Stack spacing={2}>
          <Button
            variant="outlined"
            size="large"
            startIcon={<GoogleIcon />}
            onClick={handleGoogle}
            disabled={loading}
            fullWidth
          >
            {loading ? 'Redirecting…' : 'Continue with Google'}
          </Button>

          {error && <Alert severity="error">{error}</Alert>}
        </Stack>
      </Stack>
    </Box>
  )
}
