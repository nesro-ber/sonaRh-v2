import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";
import { useLocation } from "wouter";
import {
  Palmtree, Clock, CheckCircle2, Briefcase,
  FileText, FilePlus2, CalendarDays, CalendarClock,
} from "lucide-react";
import { useRequests, useMissions } from "@/hooks/use-api";
import { useAuth } from "@/store/use-auth";
import {
  ResponsiveContainer, PieChart, Pie, Cell, Tooltip, Legend,
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
} from "recharts";
import { useMemo } from "react";

const ORANGE = "#E87722";
const ORANGE_LIGHT = "#FF9955";
const ORANGE_SOFT = "#FFD2B0";
const GREEN = "#22c55e";
const RED = "#ef4444";
const BLUE = "#3b82f6";
const GRAY = "#94a3b8";

const MONTHS_FR = ["Jan","Fév","Mar","Avr","Mai","Juin","Juil","Aoû","Sep","Oct","Nov","Déc"];

const STATUS_LABELS: Record<string, string> = {
  submitted: "En attente",
  validated_manager: "Validé Manager",
  approved_hr: "Approuvé RH",
  completed: "Complété",
  rejected: "Refusé",
};
const STATUS_COLORS: Record<string, string> = {
  submitted: ORANGE,
  validated_manager: BLUE,
  approved_hr: ORANGE_LIGHT,
  completed: GREEN,
  rejected: RED,
};

const container = { hidden: { opacity: 0 }, show: { opacity: 1, transition: { staggerChildren: 0.08 } } };
const item = { hidden: { opacity: 0, y: 20 }, show: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 300, damping: 24 } } };

export function AgentDashboard() {
  const [, navigate] = useLocation();
  const { user } = useAuth();
  const { data: requests, isLoading: loadingReqs } = useRequests();
  const { data: missions, isLoading: loadingMissions } = useMissions();

  const myReqs = useMemo(
    () => (requests || []).filter((r: any) => r.userId === user.id),
    [requests, user.id]
  );
  const myMissions = useMemo(
    () => (missions || []).filter((m: any) => m.userId === user.id),
    [missions, user.id]
  );

  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth();

  const pendingCount = myReqs.filter((r: any) => r.status === "submitted" || r.status === "validated_manager").length;
  const approvedThisYear = myReqs.filter((r: any) => {
    if (!["approved_hr", "completed"].includes(r.status)) return false;
    if (!r.createdAt) return true;
    return new Date(r.createdAt).getFullYear() === currentYear;
  }).length;
  const activeMissions = myMissions.filter((m: any) => m.status === "active");
  const latestMissionTitle = activeMissions[0]?.title;

  const requestsByStatus = useMemo(() => {
    const map = new Map<string, number>();
    myReqs.forEach((r: any) => map.set(r.status, (map.get(r.status) || 0) + 1));
    return Array.from(map.entries()).map(([k, v]) => ({
      name: STATUS_LABELS[k] || k,
      value: v,
      color: STATUS_COLORS[k] || GRAY,
    }));
  }, [myReqs]);

  const leavesPerMonth = useMemo(() => {
    const buckets: { name: string; value: number; year: number; month: number }[] = [];
    for (let i = 11; i >= 0; i--) {
      const d = new Date(currentYear, currentMonth - i, 1);
      buckets.push({ name: MONTHS_FR[d.getMonth()], value: 0, year: d.getFullYear(), month: d.getMonth() });
    }
    myReqs.forEach((r: any) => {
      if (r.type !== "leave") return;
      if (!["approved_hr", "completed"].includes(r.status)) return;
      if (!r.createdAt) return;
      const d = new Date(r.createdAt);
      const b = buckets.find((x) => x.year === d.getFullYear() && x.month === d.getMonth());
      if (b) b.value += 1;
    });
    return buckets.map(({ name, value }) => ({ name, value }));
  }, [myReqs, currentMonth, currentYear]);

  const totalDays = (user.leaveBalance || 0) + (user.usedLeaves || 0);
  const usedPct = totalDays > 0 ? Math.round(((user.usedLeaves || 0) / totalDays) * 100) : 0;
  const ringData = [
    { name: "Utilisés", value: user.usedLeaves || 0, color: ORANGE },
    { name: "Restants", value: user.leaveBalance || 0, color: ORANGE_SOFT },
  ];

  const upcoming = useMemo(() => {
    const items: { id: string; label: string; date?: string; icon: any; color: string }[] = [];
    activeMissions.slice(0, 3).forEach((m: any) =>
      items.push({
        id: `m-${m.id}`,
        label: `Mission : ${m.title}`,
        date: m.createdAt ? `Démarrée le ${new Date(m.createdAt).toLocaleDateString("fr-FR")}` : undefined,
        icon: Briefcase,
        color: ORANGE,
      })
    );
    myReqs
      .filter((r: any) => r.type === "leave" && ["approved_hr", "completed"].includes(r.status))
      .slice(0, 3)
      .forEach((r: any) =>
        items.push({
          id: `r-${r.id}`,
          label: `Congé approuvé : ${r.description}`,
          date: r.createdAt ? new Date(r.createdAt).toLocaleDateString("fr-FR") : undefined,
          icon: Palmtree,
          color: GREEN,
        })
      );
    myReqs
      .filter((r: any) => r.type === "document" && ["submitted", "validated_manager", "approved_hr"].includes(r.status))
      .slice(0, 2)
      .forEach((r: any) =>
        items.push({
          id: `d-${r.id}`,
          label: `Document en cours : ${r.description}`,
          date: r.createdAt ? `Soumis le ${new Date(r.createdAt).toLocaleDateString("fr-FR")}` : undefined,
          icon: FileText,
          color: BLUE,
        })
      );
    return items.slice(0, 5);
  }, [activeMissions, myReqs]);

  const kpis = [
    {
      title: "Solde de Congés",
      value: `${user.leaveBalance ?? 0} j`,
      sub: `${user.usedLeaves ?? 0} jours utilisés`,
      icon: Palmtree,
    },
    {
      title: "Demandes en Attente",
      value: pendingCount,
      sub: "En cours de traitement",
      icon: Clock,
      loading: loadingReqs,
    },
    {
      title: "Demandes Approuvées",
      value: approvedThisYear,
      sub: `Cette année (${currentYear})`,
      icon: CheckCircle2,
      loading: loadingReqs,
    },
    {
      title: "Missions Actives",
      value: activeMissions.length,
      sub: latestMissionTitle ? `Dernière : ${latestMissionTitle}` : "Aucune mission en cours",
      icon: Briefcase,
      loading: loadingMissions,
    },
  ];

  return (
    <div className="space-y-8 pb-8">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold text-foreground">Bonjour, {user.fullName}</h1>
        <p className="text-muted-foreground text-lg">Voici un aperçu de votre espace personnel.</p>
      </div>

      <motion.div variants={container} initial="hidden" animate="show" className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        {kpis.map((k, idx) => (
          <motion.div key={idx} variants={item}>
            <KpiCard {...k} />
          </motion.div>
        ))}
      </motion.div>

      <div className="grid gap-6 lg:grid-cols-2">
        <ChartCard title="Mes Demandes par Statut" description="Pipeline de mes demandes" loading={loadingReqs} empty={requestsByStatus.length === 0} emptyText="Aucune demande pour le moment">
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie data={requestsByStatus} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={60} outerRadius={100} paddingAngle={3}>
                {requestsByStatus.map((entry, i) => <Cell key={i} fill={entry.color} />)}
              </Pie>
              <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid #fed7aa", fontSize: 12 }} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
            </PieChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Mes Congés par Mois" description="Demandes de congé approuvées sur 12 mois" loading={loadingReqs} empty={leavesPerMonth.every((b) => b.value === 0)} emptyText="Aucun congé approuvé sur la période">
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={leavesPerMonth} margin={{ top: 10, right: 16, left: 0, bottom: 10 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#64748b" }} />
              <YAxis tick={{ fontSize: 11, fill: "#64748b" }} allowDecimals={false} />
              <Tooltip cursor={{ fill: "rgba(232, 119, 34, 0.06)" }} contentStyle={{ borderRadius: 12, border: "1px solid #fed7aa", fontSize: 12 }} />
              <Bar dataKey="value" fill={ORANGE} radius={[8, 8, 0, 0]} name="Congés" />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="enterprise-shadow rounded-2xl border-none">
          <CardHeader className="pb-2">
            <CardTitle className="text-base text-[#E87722]">Utilisation de Congés</CardTitle>
            <CardDescription>{user.usedLeaves ?? 0} / {totalDays} jours utilisés</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="relative h-[230px] flex items-center justify-center">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={ringData} dataKey="value" cx="50%" cy="50%" innerRadius={70} outerRadius={100} startAngle={90} endAngle={-270} stroke="none">
                    {ringData.map((entry, i) => <Cell key={i} fill={entry.color} />)}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className="text-4xl font-bold text-[#E87722]">{usedPct}%</span>
                <span className="text-xs text-muted-foreground">utilisés</span>
              </div>
            </div>
            <div className="flex items-center justify-center gap-4 text-xs text-muted-foreground pt-2">
              <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-[#E87722]" /> Utilisés</span>
              <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-[#FFD2B0]" /> Restants</span>
            </div>
          </CardContent>
        </Card>

        <Card className="enterprise-shadow rounded-2xl border-none">
          <CardHeader className="pb-2">
            <CardTitle className="text-base text-[#E87722]">Actions Rapides</CardTitle>
            <CardDescription>Raccourcis vers les actions les plus fréquentes</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-3 pt-2">
            <Button data-testid="button-quick-leave" variant="outline" className="justify-start gap-3 h-12 hover:bg-orange-50 hover:text-[#E87722] hover:border-orange-300" onClick={() => navigate("/leaves")}>
              <Palmtree className="h-5 w-5 text-[#E87722]" />
              <span className="font-medium">Demander un Congé</span>
            </Button>
            <Button data-testid="button-quick-document" variant="outline" className="justify-start gap-3 h-12 hover:bg-orange-50 hover:text-[#E87722] hover:border-orange-300" onClick={() => navigate("/documents")}>
              <FilePlus2 className="h-5 w-5 text-[#E87722]" />
              <span className="font-medium">Demander un Document</span>
            </Button>
            <Button data-testid="button-quick-calendar" variant="outline" className="justify-start gap-3 h-12 hover:bg-orange-50 hover:text-[#E87722] hover:border-orange-300" onClick={() => navigate("/calendar")}>
              <CalendarDays className="h-5 w-5 text-[#E87722]" />
              <span className="font-medium">Voir mon Calendrier</span>
            </Button>
          </CardContent>
        </Card>
      </div>

      <Card className="enterprise-shadow rounded-2xl border-none">
        <CardHeader className="pb-2">
          <CardTitle className="text-base text-[#E87722]">Mes Prochaines Échéances</CardTitle>
          <CardDescription>Missions en cours, congés et documents à venir</CardDescription>
        </CardHeader>
        <CardContent>
          {(loadingReqs || loadingMissions) ? (
            <Skeleton className="h-24 w-full" />
          ) : upcoming.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 text-muted-foreground">
              <CalendarClock className="h-8 w-8 mb-2 opacity-30" />
              <p className="text-sm">Aucune échéance à venir</p>
            </div>
          ) : (
            <div className="space-y-2">
              {upcoming.map((u) => {
                const Icon = u.icon;
                return (
                  <div key={u.id} data-testid={`upcoming-${u.id}`} className="flex items-center gap-4 p-3 rounded-xl hover:bg-slate-50 transition-colors">
                    <div className="h-10 w-10 rounded-full flex items-center justify-center" style={{ backgroundColor: `${u.color}15`, color: u.color }}>
                      <Icon className="h-5 w-5" />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-medium leading-tight">{u.label}</p>
                      {u.date && <p className="text-xs text-muted-foreground">{u.date}</p>}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function KpiCard({ title, value, sub, icon: Icon, loading }: { title: string; value: any; sub: string; icon: any; loading?: boolean }) {
  return (
    <Card data-testid={`card-kpi-${title}`} className="enterprise-shadow rounded-2xl border-none overflow-hidden group hover:shadow-lg transition-all duration-300">
      <CardContent className="p-6">
        <div className="flex items-center justify-between pb-3">
          <p className="text-sm font-medium text-muted-foreground leading-tight">{title}</p>
          <div className="h-10 w-10 rounded-xl flex items-center justify-center bg-orange-50 text-[#E87722] group-hover:scale-110 transition-transform duration-300">
            <Icon className="h-5 w-5" />
          </div>
        </div>
        <div className="flex flex-col gap-1">
          {loading ? <Skeleton className="h-9 w-24" /> : (
            <span data-testid={`text-kpi-value-${title}`} className="text-3xl font-bold tracking-tight text-foreground">{value}</span>
          )}
          <span className="text-xs text-muted-foreground">{sub}</span>
        </div>
      </CardContent>
    </Card>
  );
}

function ChartCard({ title, description, loading, empty, emptyText, children }: { title: string; description: string; loading?: boolean; empty?: boolean; emptyText: string; children: React.ReactNode }) {
  return (
    <Card className="enterprise-shadow rounded-2xl border-none">
      <CardHeader className="pb-2">
        <CardTitle className="text-base text-[#E87722]">{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        {loading ? <Skeleton className="h-[300px] w-full" /> : empty ? (
          <div className="h-[300px] flex items-center justify-center text-sm text-muted-foreground">{emptyText}</div>
        ) : children}
      </CardContent>
    </Card>
  );
}
