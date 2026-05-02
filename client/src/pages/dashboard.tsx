import { useAuth } from "@/store/use-auth";
import { AdminDashboard } from "./admin-dashboard";
import { AgentDashboard } from "./agent-dashboard";
import { ManagerDashboard } from "./manager-dashboard";
import { HrDashboard } from "./hr-dashboard";

export function Dashboard() {
  const { role, user } = useAuth();

  switch (role) {
    case "admin":   return <AdminDashboard userName={user.fullName} />;
    case "manager": return <ManagerDashboard userName={user.fullName} />;
    case "hr":      return <HrDashboard userName={user.fullName} />;
    case "agent":
    default:        return <AgentDashboard />;
  }
}
