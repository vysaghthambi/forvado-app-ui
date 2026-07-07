import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/axios'

export interface Notification {
  id: string
  userId: string
  title: string
  body: string
  link: string | null
  read: boolean
  createdAt: string
}

export interface NotificationsResponse {
  notifications: Notification[]
  total: number
  unreadCount: number
  page: number
  limit: number
}

export function useNotifications(page = 1, limit = 20) {
  return useQuery({
    queryKey: ['notifications', 'list', page, limit],
    queryFn: async () => {
      const { data } = await api.get<NotificationsResponse>('/api/notifications', {
        params: { page, limit },
      })
      return data
    },
  })
}

export function useMarkNotificationReadMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => api.patch(`/api/notifications/${id}/read`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] })
    },
  })
}

export function useMarkAllNotificationsReadMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => api.post('/api/notifications/read-all'),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] })
    },
  })
}
