import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { motion } from "framer-motion";
import { Users, Briefcase, FileText, UserPlus, TrendingUp } from "lucide-react";
import { useRequests, useUsers } from "@/hooks/use-api";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  LineChart,
  Line,
} from "recharts";
import { useMemo } from "react";

const ORANGE = "#E87722";
const ORANGE_LIGHT = "#FF9955";
const ORANGE_SOFT = "#FFD2B0";

const MONTHS_FR = [
  "Jan", "Fév", "Mar", "Avr", "Mai", "Juin",
  "Juil", "Aoû", "Sep", "Oct", "Nov", "Déc",
];

const container = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.08 } },
};

const item = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 300, damping: 24 } },
};

export function AdminDashboard({ userName }: { userName: string }) {
  const { data: requests, isLoading: loadingReqs } = useRequests();
  const { data: usersData, isLoading: loadingUsers } = useUsers();

  const now = new Date();
  const currentMonth = now.getMonth();
  const currentYear = now.getFullYear();

  const newHiresThisMonth = useMemo(() => {
    if (!usersData) return 0;
    return usersData.filter((u: any) => {
      if (!u.hireDate) return false;
      const d = new Date(u.hireDate);
      if (isNaN(d.getTime())) return false;
      return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
    }).length;
  }, [usersData, currentMonth, currentYear]);

  const totalServices = useMemo(() => {
    if (!usersData) return 0;
    return new Set(usersData.map((u: any) => u.department).filter(Boolean)).size;
  }, [usersData]);

  const employeesPerService = useMemo(() => {
    if (!usersData) return [];
    const map = new Map<string, number>();
    usersData.forEach((u: any) => {
      const dep = u.department || "Non assigné";
      map.set(dep, (map.get(dep) || 0) + 1);
    });
    return Array.from(map.entries())
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);
  }, [usersData]);

  const employeeGrowth = useMemo(() => {
    if (!usersData) return [];
    const buckets: { label: string; year: number; month: number; total: number }[] = [];
    for (let i = 11; i >= 0; i--) {
      const d = new Date(currentYear, currentMonth - i, 1);
      buckets.push({
        label: MONTHS_FR[d.getMonth()],
        year: d.getFullYear(),
        month: d.getMonth(),
        total: 0,
      });
    }
    usersData.forEach((u: any) => {
      if (!u.hireDate) return;
      const d = new Date(u.hireDate);
      if (isNaN(d.getTime())) return;
      buckets.forEach((b) => {
        const cutoff = new Date(b.year, b.month + 1, 0);
        if (d <= cutoff) b.total += 1;
      });
    });
    return buckets.map((b) => ({ name: b.label, value: b.total }));
  }, [usersData, currentMonth, currentYear]);

  const newHiresPerService = useMemo(() => {
    if (!usersData) return [];
    const map = new Map<string, number>();
    usersData.forEach((u: any) => {
      if (!u.hireDate) return;
      const d = new Date(u.hireDate);
      if (isNaN(d.getTime())) return;
      if (d.getMonth() !== currentMonth || d.getFullYear() !== currentYear) return;
      const dep = u.department || "Non assigné";
      map.set(dep, (map.get(dep) || 0) + 1);
    });
    return Array.from(map.entries())
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);
  }, [usersData, currentMonth, currentYear]);

  const kpis = [
    {
      title: "Total Demandes Reçues",
      value: requests?.length ?? 0,
      icon: FileText,
      delta: "0%",
      sub: "vs mois précédent",
      loading: loadingReqs,
    },
    {
      title: "Nouveaux Employés ce Mois",
      value: newHiresThisMonth,
      icon: UserPlus,
      delta: "0%",
      sub: "vs mois précédent",
      loading: loadingUsers,
    },
    {
      title: "Total Services",
      value: totalServices,
      icon: Briefcase,
      delta: "0%",
      sub: "vs année précédente",
      loading: loadingUsers,
    },
    {
      title: "Total Employés",
      value: usersData?.length ?? 0,
      icon: Users,
      delta: "0%",
      sub: "vs année précédente",
      loading: loadingUsers,
    },
  ];

  return (
    <div className="space-y-8 pb-8">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold text-foreground">Bonjour, {userName}</h1>
        <p className="text-muted-foreground text-lg">
          Vue d'ensemble du portail RH et des effectifs.
        </p>
      </div>

      <motion.div
        variants={container}
        initial="hidden"
        animate="show"
        className="grid gap-6 md:grid-cols-2 lg:grid-cols-4"
      >
        {kpis.map((k, idx) => (
          <motion.div key={idx} variants={item}>
            <KpiCard {...k} />
          </motion.div>
        ))}
      </motion.div>

      <div className="grid gap-6 lg:grid-cols-2">
        <ChartCard
          title="Total Employés par Service"
          description="Répartition des effectifs par service"
          loading={loadingUsers}
          empty={employeesPerService.length === 0}
          emptyText="Aucun employé enregistré"
        >
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={employeesPerService} margin={{ top: 10, right: 16, left: 0, bottom: 40 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
              <XAxis
                dataKey="name"
                tick={{ fontSize: 11, fill: "#64748b" }}
                interval={0}
                angle={-25}
                textAnchor="end"
                height={60}
              />
              <YAxis tick={{ fontSize: 11, fill: "#64748b" }} allowDecimals={false} />
              <Tooltip
                cursor={{ fill: "rgba(232, 119, 34, 0.06)" }}
                contentStyle={{ borderRadius: 12, border: "1px solid #fed7aa", fontSize: 12 }}
                labelStyle={{ color: "#475569", fontWeight: 600 }}
              />
              <Bar dataKey="value" fill={ORANGE} radius={[8, 8, 0, 0]} name="Employés" />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard
          title="Évolution des Employés"
          description="Effectif total cumulé sur les 12 derniers mois"
          loading={loadingUsers}
          empty={employeeGrowth.every((b) => b.value === 0)}
          emptyText="Pas assez de données pour la tendance"
        >
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={employeeGrowth} margin={{ top: 10, right: 16, left: 0, bottom: 10 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#64748b" }} />
              <YAxis tick={{ fontSize: 11, fill: "#64748b" }} allowDecimals={false} />
              <Tooltip
                contentStyle={{ borderRadius: 12, border: "1px solid #fed7aa", fontSize: 12 }}
                labelStyle={{ color: "#475569", fontWeight: 600 }}
              />
              <Line
                type="monotone"
                dataKey="value"
                stroke={ORANGE}
                strokeWidth={3}
                dot={{ r: 4, fill: ORANGE, strokeWidth: 0 }}
                activeDot={{ r: 6, fill: ORANGE_LIGHT }}
                name="Employés"
              />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      <ChartCard
        title="Nouvelles Embauches par Service"
        description="Embauches du mois en cours par service"
        loading={loadingUsers}
        empty={newHiresPerService.length === 0}
        emptyText="Aucune nouvelle embauche ce mois-ci"
      >
        <ResponsiveContainer width="100%" height={320}>
          <BarChart data={newHiresPerService} margin={{ top: 10, right: 16, left: 0, bottom: 40 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
            <XAxis
              dataKey="name"
              tick={{ fontSize: 11, fill: "#64748b" }}
              interval={0}
              angle={-25}
              textAnchor="end"
              height={60}
            />
            <YAxis tick={{ fontSize: 11, fill: "#64748b" }} allowDecimals={false} />
            <Tooltip
              cursor={{ fill: "rgba(232, 119, 34, 0.06)" }}
              contentStyle={{ borderRadius: 12, border: "1px solid #fed7aa", fontSize: 12 }}
              labelStyle={{ color: "#475569", fontWeight: 600 }}
            />
            <Bar dataKey="value" fill={ORANGE_LIGHT} radius={[8, 8, 0, 0]} name="Nouvelles embauches" />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>
    </div>
  );
}

function KpiCard({
  title,
  value,
  icon: Icon,
  delta,
  sub,
  loading,
}: {
  title: string;
  value: number;
  icon: any;
  delta: string;
  sub: string;
  loading?: boolean;
}) {
  return (
    <Card
      data-testid={`card-kpi-${title}`}
      className="enterprise-shadow rounded-2xl border-none overflow-hidden group hover:shadow-lg transition-all duration-300"
    >
      <CardContent className="p-6">
        <div className="flex items-center justify-between pb-3">
          <p className="text-sm font-medium text-muted-foreground leading-tight">{title}</p>
          <div className="h-10 w-10 rounded-xl flex items-center justify-center bg-orange-50 text-[#E87722] group-hover:scale-110 transition-transform duration-300">
            <Icon className="h-5 w-5" />
          </div>
        </div>
        <div className="flex flex-col gap-1">
          {loading ? (
            <Skeleton className="h-9 w-24" />
          ) : (
            <span
              data-testid={`text-kpi-value-${title}`}
              className="text-3xl font-bold tracking-tight text-foreground"
            >
              {value.toLocaleString("fr-FR")}
            </span>
          )}
          <div className="flex items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-orange-50 text-[#E87722] font-semibold">
              <TrendingUp className="h-3 w-3" />
              {delta}
            </span>
            <span className="text-muted-foreground">{sub}</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function ChartCard({
  title,
  description,
  loading,
  empty,
  emptyText,
  children,
}: {
  title: string;
  description: string;
  loading?: boolean;
  empty?: boolean;
  emptyText: string;
  children: React.ReactNode;
}) {
  return (
    <Card className="enterprise-shadow rounded-2xl border-none">
      <CardHeader className="pb-2">
        <CardTitle className="text-base text-[#E87722]">{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        {loading ? (
          <Skeleton className="h-[300px] w-full" />
        ) : empty ? (
          <div className="h-[300px] flex items-center justify-center text-sm text-muted-foreground">
            {emptyText}
          </div>
        ) : (
          children
        )}
      </CardContent>
    </Card>
  );
}
