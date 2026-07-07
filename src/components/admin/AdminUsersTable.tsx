import { useMemo, useState } from 'react'
import { useSnackbar } from 'notistack'
import { format } from 'date-fns'
import {
  InputAdornment,
  MenuItem,
  Select,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material'
import SearchIcon from '@mui/icons-material/Search'
import { useUpdateUserRoleMutation, type AdminUser, type Role } from '@/hooks/queries/users'
import styles from './AdminUsersTable.module.scss'

const ROLE_OPTIONS: { value: Role | ''; label: string }[] = [
  { value: '', label: 'All roles' },
  { value: 'ADMIN', label: 'Admin' },
  { value: 'TEAM_OWNER', label: 'Team Owner' },
  { value: 'PLAYER', label: 'Player' },
]

const ROLE_STYLE: Record<Role, { label: string; color: string; bg: string }> = {
  ADMIN: { label: 'Admin', color: 'var(--accent-clr)', bg: 'var(--accent-dim)' },
  TEAM_OWNER: { label: 'Team Owner', color: 'var(--blue)', bg: 'var(--blue-dim)' },
  PLAYER: { label: 'Player', color: 'var(--muted-clr)', bg: 'rgba(94,98,128,.15)' },
}

const AVATAR_STYLE: Record<Role, { bg: string; text: string }> = {
  ADMIN: { bg: '#2a1e00', text: '#f5c842' },
  TEAM_OWNER: { bg: '#1a2040', text: '#3d8eff' },
  PLAYER: { bg: '#1a1d2a', text: '#9298b8' },
}

interface Props {
  users: AdminUser[]
  currentUserId: string
}

export function AdminUsersTable({ users, currentUserId }: Props) {
  const { enqueueSnackbar } = useSnackbar()
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState<Role | ''>('')
  const updateRole = useUpdateUserRoleMutation()

  const filtered = useMemo(() => {
    const q = search.toLowerCase()
    return users.filter((u) => {
      const matchesQ = !q || u.displayName.toLowerCase().includes(q) || u.email.toLowerCase().includes(q)
      const matchesRole = !roleFilter || u.role === roleFilter
      return matchesQ && matchesRole
    })
  }, [users, search, roleFilter])

  function changeRole(userId: string, role: Role) {
    updateRole.mutate(
      { id: userId, role },
      {
        onSuccess: () => enqueueSnackbar('Role updated', { variant: 'success' }),
        onError: (err: unknown) => {
          const message =
            (err as { response?: { data?: { error?: string } } })?.response?.data?.error ?? 'Failed to update role'
          enqueueSnackbar(message, { variant: 'error' })
        },
      }
    )
  }

  return (
    <div className={styles.card}>
      <div className={styles.header}>
        <span className={styles.title}>All Users</span>
        <div className={styles.controls}>
          <TextField
            size="small"
            placeholder="Search users…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            slotProps={{
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon sx={{ fontSize: 16 }} />
                  </InputAdornment>
                ),
              },
            }}
            sx={{ width: 200 }}
          />
          <Select
            size="small"
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value as Role | '')}
            sx={{ minWidth: 130 }}
          >
            {ROLE_OPTIONS.map((o) => (
              <MenuItem key={o.value || 'all'} value={o.value}>
                {o.label}
              </MenuItem>
            ))}
          </Select>
        </div>
      </div>

      <TableContainer>
        <Table size="small" sx={{ minWidth: 600 }}>
          <TableHead>
            <TableRow>
              <TableCell>User</TableCell>
              <TableCell>Email</TableCell>
              <TableCell align="center">Role</TableCell>
              <TableCell align="center">Teams</TableCell>
              <TableCell align="center">Joined</TableCell>
              <TableCell align="center">Status</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {filtered.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} align="center" sx={{ py: 5, color: 'text.secondary' }}>
                  No users found.
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((u) => {
                const rs = ROLE_STYLE[u.role]
                const av = AVATAR_STYLE[u.role]
                const initials = u.displayName.split(' ').slice(0, 2).map((w) => w[0]).join('').toUpperCase()
                const isSelf = u.id === currentUserId

                return (
                  <TableRow key={u.id} hover>
                    <TableCell>
                      <div className={styles.userCell}>
                        <div className={styles.avatar} style={{ background: av.bg, color: av.text, border: `1px solid ${av.text}33` }}>
                          {initials}
                        </div>
                        <Typography variant="body2">
                          {u.displayName}
                          {isSelf && (
                            <Typography component="span" variant="caption" color="text.secondary" sx={{ ml: 0.75 }}>
                              (you)
                            </Typography>
                          )}
                        </Typography>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" color="text.secondary" whiteSpace="nowrap">
                        {u.email}
                      </Typography>
                    </TableCell>
                    <TableCell align="center">
                      {isSelf ? (
                        <span className={styles.roleChip} style={{ color: rs.color, background: rs.bg }}>
                          {rs.label}
                        </span>
                      ) : (
                        <Select
                          size="small"
                          value={u.role}
                          disabled={updateRole.isPending && updateRole.variables?.id === u.id}
                          onChange={(e) => changeRole(u.id, e.target.value as Role)}
                          sx={{
                            fontSize: 11,
                            fontWeight: 600,
                            color: rs.color,
                            bgcolor: rs.bg,
                            '.MuiOutlinedInput-notchedOutline': { borderColor: `${rs.color}55` },
                          }}
                        >
                          <MenuItem value="PLAYER">Player</MenuItem>
                          <MenuItem value="TEAM_OWNER">Team Owner</MenuItem>
                          <MenuItem value="ADMIN">Admin</MenuItem>
                        </Select>
                      )}
                    </TableCell>
                    <TableCell align="center">
                      <Typography variant="body2" color="text.secondary">
                        {u._count.teamMemberships}
                      </Typography>
                    </TableCell>
                    <TableCell align="center">
                      <Typography variant="body2" color="text.secondary" whiteSpace="nowrap">
                        {format(new Date(u.createdAt), 'MMM yyyy')}
                      </Typography>
                    </TableCell>
                    <TableCell align="center">
                      {u.profileComplete ? (
                        <span className={styles.statusChip} style={{ color: 'var(--green)', background: 'var(--green-dim)' }}>
                          Active
                        </span>
                      ) : (
                        <span className={styles.statusChip} style={{ color: 'var(--orange)', background: 'var(--orange-dim)' }}>
                          Pending
                        </span>
                      )}
                    </TableCell>
                  </TableRow>
                )
              })
            )}
          </TableBody>
        </Table>
      </TableContainer>

      {filtered.length > 0 && (
        <div className={styles.footer}>
          {filtered.length} of {users.length} user{users.length !== 1 ? 's' : ''}
        </div>
      )}
    </div>
  )
}
