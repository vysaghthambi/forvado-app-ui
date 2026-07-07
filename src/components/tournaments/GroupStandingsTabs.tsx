import { useState } from 'react'
import { Box, Tabs, Tab } from '@mui/material'
import { StandingsTable } from './StandingsTable'
import type { StandingRow } from '@/hooks/queries/tournaments'

interface GroupData {
  groupId: string
  groupName: string
  rows: StandingRow[]
}

export function GroupStandingsTabs({ groups }: { groups: GroupData[] }) {
  const [active, setActive] = useState(groups[0]?.groupId ?? '')
  const current = groups.find((g) => g.groupId === active) ?? groups[0]

  return (
    <Box
      sx={{
        bgcolor: 'var(--card)',
        border: '1px solid var(--border)',
        borderRadius: '12px',
        overflow: 'hidden',
      }}
    >
      <Box
        sx={{
          px: 2,
          py: 1.5,
          borderBottom: '1px solid var(--border)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 1.5,
          flexWrap: 'wrap',
        }}
      >
        <span
          style={{
            fontFamily: 'Rajdhani, sans-serif',
            fontSize: 13,
            fontWeight: 700,
            letterSpacing: '.5px',
            textTransform: 'uppercase',
            color: 'var(--text2)',
          }}
        >
          Group Standings
        </span>

        {groups.length > 1 && (
          <Tabs
            value={active}
            onChange={(_e, v) => setActive(v)}
            variant="scrollable"
            scrollButtons={false}
            sx={{
              minHeight: 0,
              bgcolor: 'var(--card2, #1d2035)',
              border: '1px solid var(--border)',
              borderRadius: '8px',
              px: '3px',
              py: '3px',
              '& .MuiTabs-indicator': { display: 'none' },
            }}
          >
            {groups.map((g) => (
              <Tab
                key={g.groupId}
                value={g.groupId}
                disableRipple
                label={`Group ${g.groupName}`}
                sx={{
                  minHeight: 26,
                  minWidth: 0,
                  textTransform: 'none',
                  fontSize: 11,
                  fontWeight: 500,
                  color: 'var(--muted-clr)',
                  borderRadius: '6px',
                  padding: '4px 12px',
                  '&.Mui-selected': {
                    color: 'var(--text)',
                    fontWeight: 600,
                    bgcolor: 'var(--card)',
                  },
                }}
              />
            ))}
          </Tabs>
        )}
      </Box>

      {groups.length === 0 ? (
        <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1, py: 4.5, textAlign: 'center' }}>
          <span style={{ fontSize: 28, opacity: 0.35 }}>⚽</span>
          <span style={{ fontSize: 12, color: 'var(--text2)' }}>No groups configured yet.</span>
        </Box>
      ) : current ? (
        <StandingsTable rows={current.rows} promotionSpots={2} naked />
      ) : null}
    </Box>
  )
}
