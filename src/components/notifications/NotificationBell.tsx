import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  Badge,
  Box,
  IconButton,
  Popover,
  Stack,
  Typography,
  Button,
} from '@mui/material'
import NotificationsIcon from '@mui/icons-material/Notifications'
import { formatDistanceToNow } from 'date-fns'
import { api } from '@/lib/axios'
import { supabase } from '@/lib/supabaseClient'
import { useAuth } from '@/hooks/auth/useAuth'

interface Notification {
  id: string
  title: string
  body: string
  link: string | null
  read: boolean
  createdAt: string
}

export function NotificationBell() {
  const { profile } = useAuth()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null)

  const { data } = useQuery({
    queryKey: ['notifications', 'bell'],
    queryFn: async () => {
      const { data } = await api.get<{ notifications: Notification[]; unreadCount: number }>(
        '/api/notifications?limit=20'
      )
      return data
    },
    enabled: !!profile,
  })

  const notifications = data?.notifications ?? []
  const unread = data?.unreadCount ?? 0

  useEffect(() => {
    if (!profile) return
    const channel = supabase
      .channel(`user:${profile.id}:notifications`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'notifications', filter: `user_id=eq.${profile.id}` },
        () => queryClient.invalidateQueries({ queryKey: ['notifications'] })
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [profile, queryClient])

  const markReadMutation = useMutation({
    mutationFn: (id: string) => api.patch(`/api/notifications/${id}/read`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  })

  const markAllReadMutation = useMutation({
    mutationFn: () => api.post('/api/notifications/read-all'),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  })

  function handleNotificationClick(n: Notification) {
    if (!n.read) markReadMutation.mutate(n.id)
    setAnchorEl(null)
    if (n.link) navigate(n.link)
  }

  return (
    <>
      <IconButton size="small" onClick={(e) => setAnchorEl(e.currentTarget)}>
        <Badge variant="dot" color="error" invisible={unread === 0}>
          <NotificationsIcon fontSize="small" />
        </Badge>
      </IconButton>
      <Popover
        open={!!anchorEl}
        anchorEl={anchorEl}
        onClose={() => setAnchorEl(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
      >
        <Box sx={{ width: 280 }}>
          <Stack
            direction="row"
            justifyContent="space-between"
            alignItems="center"
            sx={{ px: 2, py: 1.5, borderBottom: 1, borderColor: 'divider' }}
          >
            <Typography variant="subtitle2" fontWeight={700}>
              Notifications
            </Typography>
            {unread > 0 && (
              <Button size="small" onClick={() => markAllReadMutation.mutate()}>
                Clear all
              </Button>
            )}
          </Stack>

          <Box sx={{ maxHeight: 340, overflowY: 'auto' }}>
            {notifications.length === 0 ? (
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', textAlign: 'center', py: 5 }}>
                No notifications yet.
              </Typography>
            ) : (
              notifications.map((n) => (
                <Box
                  key={n.id}
                  component="button"
                  onClick={() => handleNotificationClick(n)}
                  sx={{
                    display: 'flex',
                    width: '100%',
                    textAlign: 'left',
                    gap: 1.1,
                    alignItems: 'flex-start',
                    border: 'none',
                    borderBottom: 1,
                    borderColor: 'divider',
                    px: 2,
                    py: 1.25,
                    bgcolor: !n.read ? 'action.hover' : 'transparent',
                    cursor: 'pointer',
                    '&:hover': { bgcolor: 'action.selected' },
                  }}
                >
                  <Box
                    sx={{
                      width: 6,
                      height: 6,
                      borderRadius: '50%',
                      flexShrink: 0,
                      mt: 0.75,
                      bgcolor: !n.read ? 'primary.main' : 'divider',
                    }}
                  />
                  <Box sx={{ minWidth: 0 }}>
                    <Typography variant="caption" color="text.secondary" sx={{ display: 'block', lineHeight: 1.5 }}>
                      <Typography component="span" variant="caption" color="text.primary" fontWeight={600}>
                        {n.title}
                      </Typography>{' '}
                      {n.body}
                    </Typography>
                    <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.25, fontSize: 10 }}>
                      {formatDistanceToNow(new Date(n.createdAt), { addSuffix: true })}
                    </Typography>
                  </Box>
                </Box>
              ))
            )}
          </Box>

          <Box sx={{ borderTop: 1, borderColor: 'divider', px: 2, py: 1 }}>
            <Button
              size="small"
              onClick={() => {
                setAnchorEl(null)
                navigate('/notifications')
              }}
            >
              View all notifications →
            </Button>
          </Box>
        </Box>
      </Popover>
    </>
  )
}
