import { Table, TableBody, TableCell, TableContainer, TableHead, TableRow } from '@mui/material'
import type { StandingRow } from '@/hooks/queries/tournaments'
import styles from './StandingsTable.module.scss'

interface Props {
  rows: StandingRow[]
  title?: string
  promotionSpots?: number
  /** Strip outer card wrapper — use when already rendered inside a card */
  naked?: boolean
}

const FORM_STYLE: Record<'W' | 'D' | 'L', { bg: string; color: string }> = {
  W: { bg: 'var(--green)', color: '#fff' },
  D: { bg: 'rgba(94,98,128,.5)', color: 'var(--text2)' },
  L: { bg: 'var(--live)', color: '#fff' },
}

export function StandingsTable({ rows, title, promotionSpots = 0, naked = false }: Props) {
  const content = (
    <>
      {title && <div className={`${styles.title} ${naked ? styles.titleNaked : ''}`}>{title}</div>}

      {rows.length === 0 ? (
        <div className={styles.empty}>
          <span style={{ fontSize: 24, opacity: 0.35 }}>⚽</span>
          <span>No standings yet.</span>
        </div>
      ) : (
        <div className={styles.tableScroll}>
          <TableContainer>
            <Table size="small" sx={{ minWidth: 480 }}>
              <TableHead>
                <TableRow>
                  <TableCell width={28}>#</TableCell>
                  <TableCell>Team</TableCell>
                  <TableCell align="center" width={32}>P</TableCell>
                  <TableCell align="center" width={32}>W</TableCell>
                  <TableCell align="center" width={32}>D</TableCell>
                  <TableCell align="center" width={32}>L</TableCell>
                  <TableCell align="center" width={40}>GD</TableCell>
                  <TableCell align="center" width={40}>Pts</TableCell>
                  <TableCell align="center" width={100}>Form</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {rows.map((row, i) => {
                  const isPromoted = promotionSpots > 0 && i < promotionSpots
                  const isEliminated = promotionSpots > 0 && i >= rows.length - promotionSpots && rows.length > promotionSpots * 2

                  let posColor = 'var(--muted-clr)'
                  if (isPromoted) posColor = 'var(--accent-clr)'
                  else if (isEliminated) posColor = 'var(--live)'
                  else if (i < 3) posColor = 'var(--blue)'

                  const gd = row.goalDifference
                  const gdColor = gd > 0 ? 'var(--green)' : gd < 0 ? 'var(--live)' : 'var(--text2)'

                  return (
                    <TableRow key={row.teamId}>
                      <TableCell align="center">
                        <span style={{ fontFamily: 'Rajdhani, sans-serif', fontSize: 15, fontWeight: 700, color: posColor }}>
                          {i + 1}
                        </span>
                      </TableCell>
                      <TableCell>
                        <div className={styles.teamCell}>
                          <div className={styles.teamBadge}>{row.teamName.slice(0, 3).toUpperCase()}</div>
                          <span style={{ fontWeight: 500, color: 'var(--text)', fontSize: 12 }}>{row.teamName}</span>
                        </div>
                      </TableCell>
                      <TableCell align="center">{row.played}</TableCell>
                      <TableCell align="center">{row.won}</TableCell>
                      <TableCell align="center">{row.drawn}</TableCell>
                      <TableCell align="center">{row.lost}</TableCell>
                      <TableCell align="center" sx={{ color: gdColor }}>
                        {gd > 0 ? `+${gd}` : gd}
                      </TableCell>
                      <TableCell align="center">
                        <b style={{ fontFamily: 'Rajdhani, sans-serif', fontSize: 14, color: 'var(--text)' }}>{row.points}</b>
                      </TableCell>
                      <TableCell align="center">
                        <div style={{ display: 'flex', gap: 3, justifyContent: 'center' }}>
                          {row.form.length === 0 ? (
                            <span style={{ fontSize: 10, color: 'var(--muted-clr)' }}>—</span>
                          ) : (
                            row.form.map((r, fi) => {
                              const s = FORM_STYLE[r]
                              return (
                                <span key={fi} className={styles.formPill} style={{ background: s.bg, color: s.color }}>
                                  {r}
                                </span>
                              )
                            })
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </TableContainer>
        </div>
      )}

      {promotionSpots > 0 && rows.length > 0 && (
        <div className={styles.legend}>
          <div className={styles.legendItem}>
            <div className={styles.legendDot} style={{ background: 'var(--accent-clr)' }} />
            Qualifies — top {promotionSpots}
          </div>
          <div className={styles.legendItem}>
            <div className={styles.legendDot} style={{ background: 'var(--live)' }} />
            Eliminated
          </div>
        </div>
      )}
    </>
  )

  if (naked) return <div>{content}</div>

  return <div className={styles.wrapper}>{content}</div>
}
