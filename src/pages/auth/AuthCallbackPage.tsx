import { useEffect, useRef } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Box, CircularProgress } from '@mui/material'
import { useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabaseClient'
import { api } from '@/lib/axios'
import type { Profile } from '@/hooks/auth/useAuth'

export function AuthCallbackPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const queryClient = useQueryClient()
  const ran = useRef(false)

  useEffect(() => {
    if (ran.current) return
    ran.current = true

    async function complete() {
      // supabase-js (detectSessionInUrl) exchanges the OAuth code for a session
      // automatically; just wait for it to land before syncing our profile.
      const { data } = await supabase.auth.getSession()
      if (!data.session) {
        navigate('/login?error=auth_failed', { replace: true })
        return
      }

      try {
        const { data: meData } = await api.get<{ user: Profile }>('/api/users/me')
        queryClient.setQueryData(['me', data.session.user.id], meData.user)

        const redirectTo = searchParams.get('redirectTo')
        if (!meData.user.profileComplete) {
          navigate('/setup', { replace: true })
        } else {
          navigate(redirectTo || '/dashboard', { replace: true })
        }
      } catch {
        navigate('/login?error=auth_failed', { replace: true })
      }
    }

    complete()
  }, [navigate, queryClient, searchParams])

  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <CircularProgress />
    </Box>
  )
}
