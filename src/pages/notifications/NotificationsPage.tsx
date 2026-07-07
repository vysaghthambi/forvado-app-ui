import { useNavigate } from 'react-router-dom'
import {
  Box,
  Button,
  CircularProgress,
  Divider,
  List,
  ListItemButton,
  ListItemText,
  Paper,
  Stack,
  Typography,
} from '@mui/material'
import NotificationsNoneIcon from '@mui/icons-material/NotificationsNone'
import { formatDistanceToNow } from 'date-fns'
import {
  useMarkAllNotificationsReadMutation,
  useMarkNotificationReadMutation,
  useNotifications,
  type Notification,
} from '@/hooks/queries/notifications'
import styles from './NotificationsPage.module.scss'

export function NotificationsPage() {
  const navigate = useNavigate()
  const { data, isLoading } = useNotifications(1, 50)
  const markRead = useMarkNotificationReadMutation()
  const markAllRead = useMarkAllNotificationsReadMutation()

  const notifications = data?.notifications ?? []
  const unreadCount = data?.unreadCount ?? 0

  function handleClick(n: Notification) {
    if (!n.read) markRead.mutate(n.id)
    if (n.link) navigate(n.link)
  }

  return (
    <Box sx={{ maxWidth: 640, mx: 'auto' }}>
      <Stack spacing={3}>
        <Stack direction="row" alignItems="center" justifyContent="space-between">
          <Typography variant="h5" fontWeight={700}>
            Notifications
          </Typography>
          {unreadCount > 0 && (
            <Button size="small" onClick={() => markAllRead.mutate()} disabled={markAllRead.isPending}>
              Mark all as read
            </Button>
          )}
        </Stack>

        {isLoading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
            <CircularProgress size={24} />
          </Box>
        ) : notifications.length === 0 ? (
          <Paper variant="outlined" className={styles.empty} sx={{ borderRadius: 3 }}>
            <NotificationsNoneIcon sx={{ fontSize: 40, opacity: 0.3 }} />
            <Typography variant="body2" color="text.secondary">
              You have no notifications yet.
            </Typography>
          </Paper>
        ) : (
          <Paper variant="outlined" className={styles.list}>
            <List disablePadding>
              {notifications.map((n, i) => (
                <Box key={n.id}>
                  <ListItemButton
                    onClick={() => handleClick(n)}
                    className={`${styles.item} ${!n.read ? styles.itemUnread : ''}`}
                    sx={{ alignItems: 'flex-start', px: 2.5, py: 2 }}
                  >
                    {!n.read ? <span className={styles.dot} /> : <span className={styles.dotSpacer} />}
                    <ListItemText
                      sx={{ ml: 1.5 }}
                      primary={
                        <Typography className={styles.title} component="span">
                          {n.title}
                        </Typography>
                      }
                      secondary={
                        <>
                          <Typography className={styles.body} component="span" display="block">
                            {n.body}
                          </Typography>
                          <Typography className={styles.time} component="span" display="block">
                            {formatDistanceToNow(new Date(n.createdAt), { addSuffix: true })}
                          </Typography>
                        </>
                      }
                    />
                  </ListItemButton>
                  {i < notifications.length - 1 && <Divider component="li" sx={{ listStyle: 'none' }} />}
                </Box>
              ))}
            </List>
          </Paper>
        )}
      </Stack>
    </Box>
  )
}
