import { useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  Menu,
  MenuItem,
  Divider,
  ListItemIcon,
  ListItemText,
  Drawer,
  Box,
  Typography,
} from '@mui/material'
import DashboardIcon from '@mui/icons-material/GridView'
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents'
import GroupsIcon from '@mui/icons-material/Groups'
import AdminPanelSettingsIcon from '@mui/icons-material/AdminPanelSettings'
import PersonIcon from '@mui/icons-material/Person'
import LogoutIcon from '@mui/icons-material/Logout'
import HomeIcon from '@mui/icons-material/Home'
import { useAuth } from '@/hooks/auth/useAuth'
import { NotificationBell } from '@/components/notifications/NotificationBell'
import styles from './DashboardLayout.module.scss'

const NAV_TABS = [
  { to: '/dashboard', label: 'Dashboard', roles: ['PLAYER', 'TEAM_OWNER', 'ADMIN'], Icon: DashboardIcon },
  { to: '/tournaments', label: 'Tournaments', roles: ['PLAYER', 'TEAM_OWNER', 'ADMIN'], Icon: EmojiEventsIcon },
  { to: '/teams', label: 'Teams', roles: ['PLAYER', 'TEAM_OWNER', 'ADMIN'], Icon: GroupsIcon },
  { to: '/admin', label: 'Admin', roles: ['ADMIN'], Icon: AdminPanelSettingsIcon },
] as const

export function DashboardLayout() {
  const { profile, signOut } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [menuAnchor, setMenuAnchor] = useState<null | HTMLElement>(null)
  const [meOpen, setMeOpen] = useState(false)

  if (!profile) return null

  const visibleTabs = NAV_TABS.filter((t) => (t.roles as readonly string[]).includes(profile.role))
  const initials = profile.displayName.charAt(0).toUpperCase()

  function isActive(to: string) {
    return to === '/dashboard' ? location.pathname === '/dashboard' : location.pathname.startsWith(to)
  }

  async function handleSignOut() {
    setMenuAnchor(null)
    setMeOpen(false)
    await signOut()
    navigate('/login')
  }

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: 'background.default' }}>
      <header className={styles.header}>
        <Link to="/dashboard" className={styles.brand}>
          <span className={styles.brandMark}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
              <polygon
                points="12,4 14.4,10.4 21.2,10.4 15.8,14.2 18,20.4 12,16.6 6,20.4 8.2,14.2 2.8,10.4 9.6,10.4"
                fill="#000"
              />
            </svg>
          </span>
          <span className={styles.brandName}>
            For<em>vado</em>
          </span>
        </Link>

        <nav className={styles.nav}>
          {visibleTabs.map(({ to, label, Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={`${styles.navLink} ${isActive(to) ? styles.navLinkActive : ''}`}
            >
              <Icon sx={{ fontSize: 16 }} />
              {label}
            </NavLink>
          ))}
        </nav>

        <div className={styles.right}>
          <NotificationBell />

          <Box sx={{ display: { xs: 'none', md: 'block' } }}>
            <button className={styles.avatarBtn} onClick={(e) => setMenuAnchor(e.currentTarget)}>
              {initials}
            </button>
            <Menu anchorEl={menuAnchor} open={!!menuAnchor} onClose={() => setMenuAnchor(null)}>
              <Box sx={{ px: 2, py: 1 }}>
                <Typography variant="subtitle2">{profile.displayName}</Typography>
                <Typography variant="caption" color="text.secondary" sx={{ textTransform: 'capitalize' }}>
                  {profile.role.toLowerCase().replace('_', ' ')}
                </Typography>
              </Box>
              <Divider />
              <MenuItem component={Link} to="/profile" onClick={() => setMenuAnchor(null)}>
                <ListItemIcon><PersonIcon fontSize="small" /></ListItemIcon>
                <ListItemText>Profile</ListItemText>
              </MenuItem>
              {profile.role === 'ADMIN' && (
                <MenuItem component={Link} to="/admin" onClick={() => setMenuAnchor(null)}>
                  <ListItemIcon><AdminPanelSettingsIcon fontSize="small" /></ListItemIcon>
                  <ListItemText>Admin Panel</ListItemText>
                </MenuItem>
              )}
              <Divider />
              <MenuItem onClick={handleSignOut} sx={{ color: 'error.main' }}>
                <ListItemIcon><LogoutIcon fontSize="small" color="error" /></ListItemIcon>
                <ListItemText>Sign out</ListItemText>
              </MenuItem>
            </Menu>
          </Box>
        </div>
      </header>

      <main className={styles.main}>
        <Outlet />
      </main>

      <nav className={styles.bottomNav}>
        <Link to="/dashboard" className={`${styles.bottomLink} ${isActive('/dashboard') ? styles.bottomLinkActive : ''}`}>
          <HomeIcon fontSize="small" />
          <span>Home</span>
        </Link>
        <Link to="/tournaments" className={`${styles.bottomLink} ${isActive('/tournaments') ? styles.bottomLinkActive : ''}`}>
          <EmojiEventsIcon fontSize="small" />
          <span>Tournaments</span>
        </Link>
        <Link to="/teams" className={`${styles.bottomLink} ${isActive('/teams') ? styles.bottomLinkActive : ''}`}>
          <GroupsIcon fontSize="small" />
          <span>Teams</span>
        </Link>
        <button
          className={`${styles.bottomLink} ${meOpen || location.pathname === '/profile' || location.pathname.startsWith('/admin') ? styles.bottomLinkActive : ''}`}
          onClick={() => setMeOpen(true)}
        >
          <PersonIcon fontSize="small" />
          <span>Me</span>
        </button>
      </nav>

      <Drawer anchor="bottom" open={meOpen} onClose={() => setMeOpen(false)}>
        <Box sx={{ p: 2, pb: 4 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, pb: 2, mb: 1, borderBottom: 1, borderColor: 'divider' }}>
            <Box className={styles.avatarBtn} sx={{ width: 44, height: 44, fontSize: 14 }}>
              {initials}
            </Box>
            <Box>
              <Typography variant="subtitle2">{profile.displayName}</Typography>
              <Typography variant="caption" color="text.secondary" sx={{ textTransform: 'capitalize' }}>
                {profile.role.toLowerCase().replace('_', ' ')}
              </Typography>
            </Box>
          </Box>
          <MenuItem component={Link} to="/profile" onClick={() => setMeOpen(false)}>
            <ListItemIcon><PersonIcon fontSize="small" /></ListItemIcon>
            <ListItemText>View Profile</ListItemText>
          </MenuItem>
          {profile.role === 'ADMIN' && (
            <MenuItem component={Link} to="/admin" onClick={() => setMeOpen(false)}>
              <ListItemIcon><AdminPanelSettingsIcon fontSize="small" /></ListItemIcon>
              <ListItemText>Admin Panel</ListItemText>
            </MenuItem>
          )}
          <MenuItem onClick={handleSignOut} sx={{ color: 'error.main' }}>
            <ListItemIcon><LogoutIcon fontSize="small" color="error" /></ListItemIcon>
            <ListItemText>Sign out</ListItemText>
          </MenuItem>
        </Box>
      </Drawer>
    </Box>
  )
}
