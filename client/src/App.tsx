import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import LoginPage from "@/pages/login";
import ChangePasswordPage from "@/pages/change-password";

import { AppLayout } from "./components/layout/app-layout";
import { Dashboard } from "./pages/dashboard";
import { RequestsPage } from "./pages/requests";
import { LeavesPage } from "./pages/leaves";
import { MissionsPage } from "./pages/missions";
import { FAQPage } from "./pages/faq";
import { UsersPage } from "./pages/users";
import { CalendarPage } from "./pages/calendar";
import { RecruitmentPage } from "./pages/recruitment";
import { ProfilePage } from "./pages/profile";
import { AdminRequestsPage } from "./pages/admin-requests";
import { RoleSelectPage } from "./pages/role-select";
import { DocumentsPage } from "./pages/documents";
import { useAuth } from "@/store/use-auth";

function Router() {
  const { isAuthenticated, needsRoleSelection, mustChangePassword } = useAuth();

  // First-time login: lock the user to /change-password until done.
  if (mustChangePassword) {
    return <ChangePasswordPage />;
  }

  if (!isAuthenticated) {
    return <LoginPage />;
  }

  if (needsRoleSelection) {
    return <RoleSelectPage />;
  }

  return (
    <AppLayout>
      <Switch>
        <Route path="/" component={Dashboard}/>
        <Route path="/profile" component={ProfilePage}/>
        <Route path="/requests" component={RequestsPage}/>
        <Route path="/leaves" component={LeavesPage}/>
        <Route path="/missions" component={MissionsPage}/>
        <Route path="/faq" component={FAQPage}/>
        <Route path="/users" component={UsersPage}/>
        <Route path="/calendar" component={CalendarPage}/>
        <Route path="/recruitment" component={RecruitmentPage}/>
        <Route path="/admin-requests" component={AdminRequestsPage}/>
        <Route path="/documents" component={DocumentsPage}/>
        <Route component={NotFound} />
      </Switch>
    </AppLayout>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
