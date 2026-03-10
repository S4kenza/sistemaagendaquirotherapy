// Router config
import { Navigate, createBrowserRouter } from "react-router-dom";
import AppShell from "./AppShell";
import AuthGuard from "../guards/AuthGuard";
import RoleGuard from "../guards/RoleGuard";

import LoginPage from "../features/auth/pages/LoginPage";
import RegisterPage from "../features/auth/pages/RegisterPage";

import UserCalendarPage from "../features/calendar/pages/UserCalendarPage";
import SecretaryCalendarPage from "../features/calendar/pages/SecretaryCalendarPage";

import SlotManagementPage from "../features/slots/pages/SlotManagementPage";
import RequestCreatePage from "../features/requests/pages/RequestCreatePage";
import RequestInboxPage from "../features/requests/pages/RequestInboxPage";
import ScheduledRequestsPage from "../features/requests/pages/ScheduledRequestsPage";
import ProfilePage from "../features/profile/pages/ProfilePage";

export const router = createBrowserRouter([
  { path: "/login", element: <LoginPage /> },
  { path: "/register", element: <RegisterPage /> },

  {
    path: "/",
    element: <AuthGuard />,
    children: [
      {
        element: <AppShell />,
        children: [
          { index: true, element: <Navigate to="/app" replace /> },
          { path: "/app", element: <UserCalendarPage /> },
          { path: "/request", element: <RequestCreatePage /> },
          { path: "/profile", element: <ProfilePage /> },

          {
            element: <RoleGuard allow={["SECRETARY", "ADMIN"]} />,
            children: [
              { path: "/secretary", element: <SecretaryCalendarPage /> },
              { path: "/secretary/slots", element: <SlotManagementPage /> },
              { path: "/secretary/inbox", element: <RequestInboxPage /> },
              { path: "/secretary/scheduled", element: <ScheduledRequestsPage /> },
            ],
          },

          { path: "*", element: <UserCalendarPage /> },
        ],
      },
    ],
  },
]);
