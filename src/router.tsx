import { createBrowserRouter, Navigate } from 'react-router-dom'
import { ProtectedLayout } from '@/layouts/ProtectedLayout'
import { AuthLayout } from '@/layouts/AuthLayout'
import { DashboardLayout } from '@/layouts/DashboardLayout'
import { RoleGate } from '@/layouts/RoleGate'
import { LoginPage } from '@/pages/auth/LoginPage'
import { AuthCallbackPage } from '@/pages/auth/AuthCallbackPage'
import { SetupPage } from '@/pages/setup/SetupPage'
import { DashboardPage } from '@/pages/dashboard/DashboardPage'
import { TournamentsListPage } from '@/pages/tournaments/TournamentsListPage'
import { TournamentNewPage } from '@/pages/tournaments/TournamentNewPage'
import { TournamentDetailPage } from '@/pages/tournaments/TournamentDetailPage'
import { TournamentFixturesPage } from '@/pages/tournaments/TournamentFixturesPage'
import { TournamentManagePage } from '@/pages/tournaments/TournamentManagePage'
import { TeamsListPage } from '@/pages/teams/TeamsListPage'
import { TeamNewPage } from '@/pages/teams/TeamNewPage'
import { TeamDetailPage } from '@/pages/teams/TeamDetailPage'
import { TeamInvitationsPage } from '@/pages/teams/TeamInvitationsPage'
import { MatchDetailPage } from '@/pages/matches/MatchDetailPage'
import { MatchControlPage } from '@/pages/matches/MatchControlPage'
import { NotificationsPage } from '@/pages/notifications/NotificationsPage'
import { ProfilePage } from '@/pages/profile/ProfilePage'
import { AdminPage } from '@/pages/admin/AdminPage'
import { CoordinatorPage } from '@/pages/admin/CoordinatorPage'
import { NotFoundPage } from '@/pages/NotFoundPage'

export const router = createBrowserRouter([
  {
    element: <AuthLayout />,
    children: [
      { path: '/login', element: <LoginPage /> },
      { path: '/auth/callback', element: <AuthCallbackPage /> },
    ],
  },
  {
    element: <ProtectedLayout />,
    children: [
      { path: '/setup', element: <SetupPage /> },
      {
        element: <DashboardLayout />,
        children: [
          { path: '/', element: <Navigate to="/dashboard" replace /> },
          { path: '/dashboard', element: <DashboardPage /> },
          { path: '/tournaments', element: <TournamentsListPage /> },
          { path: '/tournaments/new', element: <TournamentNewPage /> },
          { path: '/tournaments/:id', element: <TournamentDetailPage /> },
          { path: '/tournaments/:id/fixtures', element: <TournamentFixturesPage /> },
          { path: '/tournaments/:id/manage', element: <TournamentManagePage /> },
          { path: '/teams', element: <TeamsListPage /> },
          { path: '/teams/new', element: <TeamNewPage /> },
          { path: '/teams/:id', element: <TeamDetailPage /> },
          { path: '/teams/:id/invitations', element: <TeamInvitationsPage /> },
          { path: '/matches/:id', element: <MatchDetailPage /> },
          { path: '/matches/:id/control', element: <MatchControlPage /> },
          { path: '/notifications', element: <NotificationsPage /> },
          { path: '/profile', element: <ProfilePage /> },
          {
            element: <RoleGate minimumRole="ADMIN" />,
            children: [
              { path: '/admin', element: <AdminPage /> },
              { path: '/coordinator', element: <CoordinatorPage /> },
            ],
          },
        ],
      },
    ],
  },
  { path: '*', element: <NotFoundPage /> },
])
