import { useState } from 'react'
import { InputAdornment, TextField } from '@mui/material'
import SearchIcon from '@mui/icons-material/Search'
import { TournamentCard } from './TournamentCard'
import { TournamentFilterTabs, type FilterTab } from './TournamentFilterTabs'
import type { Tournament } from '@/hooks/queries/tournaments'
import styles from './TournamentsList.module.scss'

interface Props {
  tournaments: Tournament[]
  tabs: FilterTab[]
  activeTab: string
  onTabChange: (value: string) => void
}

export function TournamentsList({ tournaments, tabs, activeTab, onTabChange }: Props) {
  const [search, setSearch] = useState('')

  const filtered = tournaments.filter((t) => {
    const matchesTab =
      activeTab === 'all'
        ? true
        : activeTab === 'ongoing'
          ? t.status === 'ONGOING'
          : activeTab === 'upcoming'
            ? t.status === 'UPCOMING'
            : activeTab === 'completed'
              ? t.status === 'COMPLETED'
              : activeTab === 'draft'
                ? t.status === 'DRAFT'
                : true

    const matchesSearch = search.trim() === '' || t.name.toLowerCase().includes(search.toLowerCase())

    return matchesTab && matchesSearch
  })

  return (
    <>
      <div className={styles.topRow}>
        <TournamentFilterTabs tabs={tabs} activeTab={activeTab} onChange={onTabChange} />

        <TextField
          size="small"
          placeholder="Search tournaments…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          sx={{ width: 200, flexShrink: 0 }}
          slotProps={{
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon sx={{ fontSize: 16 }} />
                </InputAdornment>
              ),
            },
          }}
        />
      </div>

      {filtered.length === 0 ? (
        <div className={styles.empty}>
          <span style={{ fontSize: 28, opacity: 0.35 }}>🔍</span>
          <span>No tournaments match your filter.</span>
        </div>
      ) : (
        <div className={styles.grid}>
          {filtered.map((t) => (
            <TournamentCard key={t.id} tournament={t} />
          ))}
        </div>
      )}
    </>
  )
}
