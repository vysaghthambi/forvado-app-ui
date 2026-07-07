import { Tabs, Tab, Box, Chip } from '@mui/material'

export interface FilterTab {
  value: string
  label: string
  count: number
}

interface Props {
  tabs: FilterTab[]
  activeTab: string
  onChange: (value: string) => void
}

export function TournamentFilterTabs({ tabs, activeTab, onChange }: Props) {
  const activeExists = tabs.some((t) => t.value === activeTab)

  return (
    <Box
      sx={{
        bgcolor: 'var(--card2, #1d2035)',
        border: '1px solid var(--border)',
        borderRadius: '8px',
        width: 'fit-content',
        minHeight: 0,
      }}
    >
      <Tabs
        value={activeExists ? activeTab : false}
        onChange={(_e, value) => onChange(value)}
        variant="scrollable"
        scrollButtons={false}
        sx={{
          minHeight: 0,
          px: '3px',
          py: '3px',
          '& .MuiTabs-indicator': { display: 'none' },
        }}
      >
        {tabs.map((tab) => (
          <Tab
            key={tab.value}
            value={tab.value}
            disableRipple
            label={
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
                <span>{tab.label}</span>
                <Chip
                  label={tab.count}
                  size="small"
                  sx={{
                    height: 16,
                    fontSize: 10,
                    bgcolor: 'transparent',
                    color: 'inherit',
                    '& .MuiChip-label': { px: 0.5 },
                  }}
                />
              </Box>
            }
            sx={{
              minHeight: 30,
              minWidth: 0,
              textTransform: 'none',
              fontSize: 12,
              fontWeight: 500,
              color: 'var(--muted-clr)',
              borderRadius: '6px',
              padding: '6px 14px',
              '&.Mui-selected': {
                color: 'var(--text)',
                fontWeight: 600,
                bgcolor: 'var(--card)',
                boxShadow: '0 2px 8px rgba(0,0,0,.35)',
              },
            }}
          />
        ))}
      </Tabs>
    </Box>
  )
}
