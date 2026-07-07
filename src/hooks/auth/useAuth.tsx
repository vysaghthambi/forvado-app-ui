import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabaseClient'
import { api } from '@/lib/axios'

export interface Profile {
  id: string
  authId: string
  email: string
  displayName: string
  avatarUrl: string | null
  position: 'GK' | 'DEF' | 'MID' | 'FWD' | null
  jerseyNumber: number | null
  dateOfBirth: string | null
  role: 'PLAYER' | 'TEAM_OWNER' | 'ADMIN'
  profileComplete: boolean
}

interface AuthContextValue {
  session: Session | null
  profile: Profile | null
  isLoading: boolean
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [sessionLoading, setSessionLoading] = useState(true)
  const queryClient = useQueryClient()

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setSessionLoading(false)
    })

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession)
      queryClient.invalidateQueries({ queryKey: ['me'] })
    })

    return () => subscription.unsubscribe()
  }, [queryClient])

  const {
    data: profile,
    isLoading: profileLoading,
  } = useQuery({
    queryKey: ['me', session?.user.id],
    queryFn: async () => {
      const { data } = await api.get<{ user: Profile }>('/api/users/me')
      return data.user
    },
    enabled: !!session,
    staleTime: 60 * 1000,
  })

  async function signOut() {
    await supabase.auth.signOut()
    queryClient.clear()
  }

  return (
    <AuthContext.Provider
      value={{
        session,
        profile: profile ?? null,
        isLoading: sessionLoading || (!!session && profileLoading),
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
