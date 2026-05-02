import { useAuth, Role } from "@/store/use-auth";
import { useLocation } from "wouter";
import { User, Shield, Users, Briefcase } from "lucide-react";
import logoPng from "@assets/Sonatrach_(1)_1772795537787.png";

const ROLE_CONFIG: Record<Role, { label: string; description: string; icon: typeof User; color: string }> = {
  agent:   { label: "Agent",       description: "Accédez à vos missions, congés, documents et profil.", icon: User,     color: "border-blue-200 hover:border-blue-400 hover:bg-blue-50" },
  manager: { label: "Responsable", description: "Validez les demandes et suivez votre équipe.",          icon: Briefcase, color: "border-green-200 hover:border-green-400 hover:bg-green-50" },
  hr:      { label: "RH",          description: "Gérez les demandes RH et le recrutement.",              icon: Users,    color: "border-purple-200 hover:border-purple-400 hover:bg-purple-50" },
  admin:   { label: "Administrateur", description: "Administrez les utilisateurs et le système.",         icon: Shield,   color: "border-orange-200 hover:border-orange-400 hover:bg-orange-50" },
};

export function RoleSelectPage() {
  const { actualRole, selectViewMode, user } = useAuth();
  const [, navigate] = useLocation();

  const handleSelect = (mode: Role) => {
    selectViewMode(mode);
    navigate("/");
  };

  const actualConfig = ROLE_CONFIG[actualRole];
  const AgentIcon = ROLE_CONFIG.agent.icon;
  const ActualIcon = actualConfig.icon;

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#fef9f5] to-[#fff3e8] flex flex-col items-center justify-center p-6">
      <div className="w-full max-w-lg space-y-8">
        <div className="text-center space-y-3">
          <img src={logoPng} alt="Sonatrach" className="h-12 w-auto mx-auto mb-4" />
          <h1 className="text-2xl font-extrabold text-slate-800">
            Bienvenue, <span className="text-[#FF6600]">{user.fullName}</span>
          </h1>
          <p className="text-slate-500 text-sm">
            Choisissez le mode de navigation pour cette session.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4">
          <button
            onClick={() => handleSelect('agent')}
            data-testid="card-view-agent"
            className={`group relative flex items-start gap-4 p-6 bg-white rounded-2xl border-2 text-left shadow-sm transition-all duration-200 ${ROLE_CONFIG.agent.color}`}
          >
            <div className="h-12 w-12 rounded-xl bg-blue-100 flex items-center justify-center shrink-0 group-hover:bg-blue-200 transition-colors">
              <AgentIcon className="h-6 w-6 text-blue-600" />
            </div>
            <div>
              <p className="font-bold text-slate-800 text-base">Vue Agent</p>
              <p className="text-sm text-slate-500 mt-0.5">{ROLE_CONFIG.agent.description}</p>
            </div>
          </button>

          <button
            onClick={() => handleSelect(actualRole)}
            data-testid={`card-view-${actualRole}`}
            className={`group relative flex items-start gap-4 p-6 bg-white rounded-2xl border-2 text-left shadow-sm transition-all duration-200 ${actualConfig.color}`}
          >
            <div className="h-12 w-12 rounded-xl bg-[#FF6600]/10 flex items-center justify-center shrink-0 group-hover:bg-[#FF6600]/20 transition-colors">
              <ActualIcon className="h-6 w-6 text-[#FF6600]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <p className="font-bold text-slate-800 text-base">Vue {actualConfig.label}</p>
                <span className="text-[10px] font-bold bg-[#FF6600]/10 text-[#FF6600] px-2 py-0.5 rounded-full uppercase tracking-wide">Mon rôle</span>
              </div>
              <p className="text-sm text-slate-500 mt-0.5">{actualConfig.description}</p>
            </div>
          </button>
        </div>

        <p className="text-center text-xs text-slate-400">
          Vous pourrez changer de vue à tout moment depuis le menu.
        </p>
      </div>
    </div>
  );
}
