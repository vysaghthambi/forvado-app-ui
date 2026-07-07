import { Box, Button, Stack, Typography } from '@mui/material'
import { Link } from 'react-router-dom'

export function NotFoundPage() {
  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <Stack spacing={2} alignItems="center">
        <Typography variant="h3" fontWeight={700}>
          404
        </Typography>
        <Typography color="text.secondary">This page doesn't exist.</Typography>
        <Button component={Link} to="/dashboard" variant="contained">
          Back to Dashboard
        </Button>
      </Stack>
    </Box>
  )
}
