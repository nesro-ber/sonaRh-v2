import { useRef, useState } from "react";
import { useAuth } from "@/store/use-auth";
import { useMissions, useRapports, useCreateRapport, useUsers, useCreateMission } from "@/hooks/use-api";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, DialogFooter,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Search, FileText, Briefcase, Paperclip, CheckCircle, Upload, Download, Plus, UserPlus } from "lucide-react";
import { LARAVEL_BASE_URL, getToken } from "@/lib/laravel";

function fmtDate(val: string | null | undefined) {
  if (!val) return "—";
  try { return new Date(val).toLocaleDateString("fr-FR"); } catch { return val; }
}

export function MissionsPage() {
  const { role, user } = useAuth();
  if (role === "manager") return <ManagerMissionsView />;
  return <AgentMissionsView userId={user.id} />;
}

/* ─────────────────────────────────────────────
   Utility — authenticated file download
───────────────────────────────────────────── */
async function downloadRapport(cheminFichier: string, titre: string) {
  const token = getToken();
  const url = `${LARAVEL_BASE_URL}/storage/${cheminFichier}`;
  try {
    const res = await fetch(url, {
      headers: {
        'Authorization': token ? `Bearer ${token}` : '',
        'ngrok-skip-browser-warning': 'true',
      },
    });
    if (!res.ok) throw new Error("Échec du téléchargement");
    const blob = await res.blob();
    const objectUrl = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = objectUrl;
    a.download = titre || cheminFichier.split('/').pop() || 'rapport';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(objectUrl);
  } catch {
    window.open(url, '_blank');
  }
}

/* ─────────────────────────────────────────────
   MANAGER VIEW — rapports seulement
───────────────────────────────────────────── */
function ManagerMissionsView() {
  const { data: missions = [], isLoading: loadingMissions } = useMissions();
  const { data: rapports = [], isLoading: loadingRapports } = useRapports();
  const [search, setSearch] = useState("");
  const [downloading, setDownloading] = useState<string | null>(null);
  const [isAffectOpen, setIsAffectOpen] = useState(false);

  const isLoading = loadingMissions || loadingRapports;

  const rapportByMission: Record<number, typeof rapports[0]> = {};
  for (const r of rapports) rapportByMission[r.mission_id] = r;

  const filtered = missions.filter((m) => {
    const q = search.toLowerCase();
    if (!q) return true;
    const agentName = m.user ? `${m.user.prenom ?? ''} ${m.user.nom ?? ''}` : '';
    return (
      (m.num_ordre ?? '').toLowerCase().includes(q) ||
      (m.itineraire ?? '').toLowerCase().includes(q) ||
      (m.description ?? '').toLowerCase().includes(q) ||
      agentName.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-5 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex items-start justify-between gap-4 py-3 border-b border-gray-200">
        <div className="flex-1 text-center">
          <h1 className="text-xl font-bold text-gray-800">Missions des Agents</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            Consultez les missions affectées et leurs rapports.
          </p>
        </div>
        <Dialog open={isAffectOpen} onOpenChange={setIsAffectOpen}>
          <DialogTrigger asChild>
            <Button
              data-testid="button-open-affecter-mission"
              className="bg-[#E87722] hover:bg-[#d16a1d] text-white rounded-xl font-semibold shadow-sm"
            >
              <UserPlus className="h-4 w-4 mr-2" />
              Affecter une mission
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[500px] rounded-2xl">
            <AffecterMissionForm onSuccess={() => setIsAffectOpen(false)} />
          </DialogContent>
        </Dialog>
      </div>

      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
        <Input
          data-testid="input-search-mission"
          placeholder="Rechercher par N° ordre, itinéraire ou agent..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-9 text-sm border-gray-300"
        />
      </div>

      {isLoading ? (
        <div className="text-center py-12 text-gray-400 text-sm">Chargement...</div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-12 text-gray-400">
          <Briefcase className="h-10 w-10 mx-auto mb-3 opacity-40" />
          <p className="text-sm">Aucune mission trouvée.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((mission) => {
            const rapport = rapportByMission[mission.id];
            const hasRapport = !!rapport;
            return (
              <div
                key={mission.id}
                data-testid={`card-mission-${mission.id}`}
                className="border border-gray-200 rounded-xl bg-white hover:shadow-sm transition-shadow overflow-hidden"
              >
                {/* Header */}
                <div className="px-4 py-2.5 bg-gray-50 border-b border-gray-200 flex items-center justify-between gap-3 flex-wrap">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="h-7 w-7 rounded-lg bg-orange-100 flex items-center justify-center flex-shrink-0">
                      <Briefcase className="h-3.5 w-3.5 text-[#E87722]" />
                    </div>
                    <span className="text-xs font-bold text-[#E87722] uppercase tracking-wide">
                      {mission.num_ordre ?? `Mission #${mission.id}`}
                    </span>
                    {mission.user && (
                      <span
                        data-testid={`text-agent-${mission.id}`}
                        className="text-xs text-gray-600 truncate"
                      >
                        · {mission.user.prenom} {mission.user.nom}
                      </span>
                    )}
                  </div>
                  <span
                    data-testid={`status-rapport-${mission.id}`}
                    className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                      hasRapport ? 'bg-green-100 text-green-700' : 'bg-orange-50 text-orange-600'
                    }`}
                  >
                    {hasRapport ? 'Rapport reçu' : 'En attente du rapport'}
                  </span>
                </div>

                {/* Body — 2 columns: mission / rapport */}
                <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-gray-200">
                  {/* LEFT — mission infos */}
                  <div className="p-4 space-y-1.5">
                    <p className="text-[11px] uppercase tracking-wide text-gray-400 font-semibold mb-1">
                      Mission
                    </p>
                    <p className="text-sm text-gray-800">
                      <span className="text-gray-500">Itinéraire : </span>
                      {mission.itineraire || '—'}
                    </p>
                    <p className="text-sm text-gray-800">
                      <span className="text-gray-500">Du </span>
                      {fmtDate(mission.date_depart)}
                      <span className="text-gray-500"> au </span>
                      {fmtDate(mission.date_retour)}
                    </p>
                    <p className="text-sm text-gray-800">
                      <span className="text-gray-500">Description : </span>
                      {mission.description || '—'}
                    </p>
                    {mission.fichier ? (
                      <button
                        data-testid={`button-download-mission-${mission.id}`}
                        disabled={downloading === `mission-${mission.id}`}
                        onClick={async () => {
                          setDownloading(`mission-${mission.id}`);
                          await downloadRapport(
                            mission.fichier as string,
                            `mission-${mission.num_ordre || mission.id}`
                          );
                          setDownloading(null);
                        }}
                        className="mt-1 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-blue-50 text-blue-600 text-xs font-medium hover:bg-blue-100 transition-colors disabled:opacity-50"
                      >
                        <Download className="h-3.5 w-3.5" />
                        {downloading === `mission-${mission.id}` ? '...' : 'Ordre mission'}
                      </button>
                    ) : (
                      <p className="text-xs text-gray-400 italic mt-1">Aucun fichier joint</p>
                    )}
                  </div>

                  {/* RIGHT — rapport */}
                  <div className="p-4">
                    <p className="text-[11px] uppercase tracking-wide text-gray-400 font-semibold mb-1.5">
                      Rapport
                    </p>
                    {hasRapport ? (
                      <div className="space-y-1.5">
                        <div className="flex items-center gap-2 flex-wrap">
                          <FileText className="h-4 w-4 text-gray-500 flex-shrink-0" />
                          <span className="text-sm font-semibold text-gray-800 truncate">
                            {rapport.titre}
                          </span>
                          <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-green-100 text-green-700 font-medium flex-shrink-0">
                            {rapport.etat_rapport === 'brouillon' ? 'Brouillon' : rapport.etat_rapport}
                          </span>
                        </div>
                        <p className="text-xs text-gray-500">
                          Soumis le {fmtDate(rapport.date_rapport)}
                        </p>
                        {rapport.observation && (
                          <p className="text-xs text-gray-500 italic">{rapport.observation}</p>
                        )}
                        {rapport.chemin_fichier && (
                          <button
                            data-testid={`button-download-rapport-${rapport.id}`}
                            disabled={downloading === `rapport-${rapport.id}`}
                            onClick={async () => {
                              setDownloading(`rapport-${rapport.id}`);
                              await downloadRapport(rapport.chemin_fichier, rapport.titre);
                              setDownloading(null);
                            }}
                            className="mt-1 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-blue-50 text-blue-600 text-xs font-medium hover:bg-blue-100 transition-colors disabled:opacity-50"
                          >
                            <Download className="h-3.5 w-3.5" />
                            {downloading === `rapport-${rapport.id}` ? '...' : 'Télécharger le rapport'}
                          </button>
                        )}
                      </div>
                    ) : (
                      <div className="flex items-center gap-2 text-gray-400">
                        <FileText className="h-4 w-4" />
                        <span className="text-sm italic">Pas encore de rapport</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ─────────────────────────────────────────────
   AGENT VIEW — tableau missions + upload rapport
───────────────────────────────────────────── */
function AgentMissionsView({ userId }: { userId: number }) {
  const { data: missions = [], isLoading: loadingMissions } = useMissions();
  const { data: rapports = [], isLoading: loadingRapports } = useRapports();
  const [search, setSearch] = useState("");
  const [yearFilter, setYearFilter] = useState("Toutes");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  const isLoading = loadingMissions || loadingRapports;

  const myMissions = userId > 0
    ? missions.filter((m) => m.user_id === userId)
    : missions;

  const years = [
    "Toutes",
    ...Array.from(
      new Set(myMissions.map((m) => m.date_depart?.slice(0, 4)).filter(Boolean))
    ).sort((a, b) => Number(b) - Number(a)),
  ];

  const filtered = myMissions.filter((m) => {
    const q = search.toLowerCase();
    const matchSearch =
      !search ||
      m.num_ordre.toLowerCase().includes(q) ||
      m.description.toLowerCase().includes(q) ||
      m.itineraire.toLowerCase().includes(q);
    const matchYear = yearFilter === "Toutes" || m.date_depart?.startsWith(yearFilter);
    const matchFrom = !dateFrom || (m.date_depart ?? '') >= dateFrom;
    const matchTo = !dateTo || (m.date_depart ?? '') <= dateTo;
    return matchSearch && matchYear && matchFrom && matchTo;
  });

  const rapportByMission: Record<number, typeof rapports[0]> = {};
  for (const r of rapports) rapportByMission[r.mission_id] = r;

  return (
    <div className="space-y-4 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="text-center py-3 border-b border-gray-200">
        <h1 className="text-xl font-bold text-gray-800">Détails des Missions</h1>
      </div>

      <div className="flex flex-wrap items-center gap-3 py-2">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <Input
            data-testid="input-search-mission"
            placeholder="Rechercher par N° mission, objet, itinéraire..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 text-sm border-gray-300"
          />
        </div>

        <div className="flex items-center gap-2 text-sm text-gray-600">
          <span className="font-medium">Année:</span>
          <select
            data-testid="select-year-filter"
            value={yearFilter}
            onChange={(e) => setYearFilter(e.target.value)}
            className="border border-gray-300 rounded px-2 py-1.5 text-sm bg-white focus:outline-none focus:ring-1 focus:ring-orange-400"
          >
            {years.map((y) => <option key={y} value={y}>{y}</option>)}
          </select>
        </div>

        <div className="flex items-center gap-2 text-sm text-gray-600">
          <span className="font-medium">Du:</span>
          <input
            data-testid="input-date-from"
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="border border-gray-300 rounded px-2 py-1.5 text-sm bg-white focus:outline-none focus:ring-1 focus:ring-orange-400"
          />
        </div>

        <div className="flex items-center gap-2 text-sm text-gray-600">
          <span className="font-medium">Au:</span>
          <input
            data-testid="input-date-to"
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            className="border border-gray-300 rounded px-2 py-1.5 text-sm bg-white focus:outline-none focus:ring-1 focus:ring-orange-400"
          />
        </div>
      </div>

      <div className="overflow-x-auto rounded border border-gray-200">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-[#E87722] text-white">
              <th className="px-3 py-2.5 text-left font-semibold whitespace-nowrap">N° Ordre</th>
              <th className="px-3 py-2.5 text-left font-semibold whitespace-nowrap">Date Début</th>
              <th className="px-3 py-2.5 text-left font-semibold whitespace-nowrap">Date Fin</th>
              <th className="px-3 py-2.5 text-left font-semibold">Objet</th>
              <th className="px-3 py-2.5 text-left font-semibold">Itinéraire</th>
              <th className="px-3 py-2.5 text-left font-semibold whitespace-nowrap">Montant (DA)</th>
              <th className="px-3 py-2.5 text-left font-semibold whitespace-nowrap">Date Traitement</th>
              <th className="px-3 py-2.5 text-left font-semibold whitespace-nowrap">Mois de paie</th>
              <th className="px-3 py-2.5 text-left font-semibold">Statut</th>
              <th className="px-3 py-2.5 text-left font-semibold">Rapport</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr>
                <td colSpan={10} className="text-center py-10 text-gray-400">Chargement...</td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={10} className="text-center py-10 text-gray-400">Aucune mission trouvée.</td>
              </tr>
            ) : (
              filtered.map((mission, index) => {
                const rapport = rapportByMission[mission.id];
                const hasRapport = !!rapport;
                const rowBg = index % 2 === 0 ? "bg-white" : "bg-[#f0f7f0]";

                return (
                  <tr
                    key={mission.id}
                    data-testid={`row-mission-${mission.id}`}
                    className={`${rowBg} border-t border-gray-200 hover:bg-orange-50 transition-colors`}
                  >
                    <td className="px-3 py-2.5 font-medium text-gray-800">{mission.num_ordre}</td>
                    <td className="px-3 py-2.5 text-gray-700 whitespace-nowrap">{fmtDate(mission.date_depart)}</td>
                    <td className="px-3 py-2.5 text-gray-700 whitespace-nowrap">{fmtDate(mission.date_retour)}</td>
                    <td className="px-3 py-2.5 text-gray-800 font-medium max-w-[200px]">{mission.description}</td>
                    <td className="px-3 py-2.5 text-gray-700">{mission.itineraire}</td>
                    <td className="px-3 py-2.5 text-gray-700 whitespace-nowrap">
                      {mission.montant_frais ? Number(mission.montant_frais).toLocaleString('fr-DZ') : '—'}
                    </td>
                    <td className="px-3 py-2.5 text-gray-700 whitespace-nowrap">{fmtDate(mission.date_traitement)}</td>
                    <td className="px-3 py-2.5 text-gray-700">{mission.mois_paie || '—'}</td>
                    <td className="px-3 py-2.5">
                      <span
                        data-testid={`status-mission-${mission.id}`}
                        className={`inline-block px-2 py-0.5 rounded text-xs font-medium ${
                          hasRapport ? "text-green-700 bg-green-50" : "text-orange-600 bg-orange-50"
                        }`}
                      >
                        {hasRapport ? "Traité" : "En attente"}
                      </span>
                    </td>
                    <td className="px-3 py-2.5">
                      <RapportUploadCell mission={mission} rapport={rapport ?? null} />
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────
   Upload cell — titre + file picker
───────────────────────────────────────────── */
function RapportUploadCell({
  mission,
  rapport,
}: {
  mission: { id: number; num_ordre: string };
  rapport: { titre: string; chemin_fichier: string } | null;
}) {
  const { mutate, isPending } = useCreateRapport();
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (rapport) {
    return (
      <div
        data-testid={`report-attached-${mission.id}`}
        className="flex items-center gap-1.5 text-green-700"
      >
        <CheckCircle className="h-3.5 w-3.5" />
        <span className="text-xs truncate max-w-[120px]" title={rapport.titre}>
          {rapport.titre}
        </span>
      </div>
    );
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    mutate({ missionId: mission.id, titre: file.name, file });
    e.target.value = "";
  };

  return (
    <>
      <input
        ref={fileInputRef}
        type="file"
        accept=".pdf,.doc,.docx"
        className="hidden"
        data-testid={`input-file-rapport-${mission.id}`}
        onChange={handleFileChange}
      />
      <button
        data-testid={`button-attach-rapport-${mission.id}`}
        onClick={() => fileInputRef.current?.click()}
        disabled={isPending}
        className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-orange-100 text-[#E87722] text-xs font-medium hover:bg-orange-200 transition-colors disabled:opacity-50"
      >
        {isPending ? <Upload className="h-3.5 w-3.5 animate-bounce" /> : <Paperclip className="h-3.5 w-3.5" />}
        {isPending ? "Envoi..." : "Joindre"}
      </button>
    </>
  );
}

/* ─────────────────────────────────────────────
   AFFECTER UNE MISSION — form (responsable only)
   POSTs to Laravel /api/missions as multipart/form-data
───────────────────────────────────────────── */
function AffecterMissionForm({ onSuccess }: { onSuccess: () => void }) {
  const { data: users = [], isLoading: loadingUsers } = useUsers();
  const { mutate, isPending } = useCreateMission();

  const [userId, setUserId] = useState<string>("");
  const [dateDepart, setDateDepart] = useState("");
  const [dateRetour, setDateRetour] = useState("");
  const [montantFrais, setMontantFrais] = useState("");
  const [fichier, setFichier] = useState<File | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Only show real "agent" accounts in the picker (excludes managers / RH / admin).
  const agents = users.filter((u: { role?: string }) => u.role === 'agent');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!userId) {
      setErrorMsg("Veuillez sélectionner un agent.");
      return;
    }
    if (!dateDepart || !dateRetour) {
      setErrorMsg("Les dates de départ et de retour sont obligatoires.");
      return;
    }
    if (dateRetour <= dateDepart) {
      setErrorMsg("La date de retour doit être postérieure à la date de départ.");
      return;
    }

    mutate(
      {
        user_id: Number(userId),
        date_depart: dateDepart,
        date_retour: dateRetour,
        montant_frais: montantFrais || undefined,
        fichier: fichier || undefined,
      },
      {
        onSuccess: () => {
          // Reset form then close the dialog
          setUserId("");
          setDateDepart("");
          setDateRetour("");
          setMontantFrais("");
          setFichier(null);
          onSuccess();
        },
      }
    );
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <DialogHeader>
        <DialogTitle className="text-2xl font-bold tracking-tight">Affecter une mission</DialogTitle>
        <DialogDescription className="text-base font-medium">
          Sélectionnez un agent et renseignez les informations de la mission.
        </DialogDescription>
      </DialogHeader>

      <div className="space-y-4">
        {/* Agent picker */}
        <div className="space-y-2">
          <label className="text-sm font-bold uppercase tracking-wider text-slate-500">Agent</label>
          <Select value={userId} onValueChange={setUserId} disabled={loadingUsers}>
            <SelectTrigger
              className="w-full rounded-xl h-12 border-slate-200"
              data-testid="select-affect-agent"
            >
              <SelectValue placeholder={loadingUsers ? "Chargement…" : "Sélectionner un agent"} />
            </SelectTrigger>
            <SelectContent>
              {agents.length === 0 && !loadingUsers && (
                <div className="px-3 py-2 text-sm text-slate-400">Aucun agent disponible.</div>
              )}
              {agents.map((a: { id: number; nom: string; prenom: string; email?: string }) => (
                <SelectItem key={a.id} value={String(a.id)} data-testid={`option-agent-${a.id}`}>
                  {a.prenom} {a.nom}{a.email ? ` — ${a.email}` : ''}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Dates */}
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-2">
            <label className="text-sm font-bold uppercase tracking-wider text-slate-500">Date de départ</label>
            <Input
              type="date"
              value={dateDepart}
              onChange={(e) => setDateDepart(e.target.value)}
              data-testid="input-affect-date-depart"
              className="rounded-xl h-12 border-slate-200"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-bold uppercase tracking-wider text-slate-500">Date de retour</label>
            <Input
              type="date"
              value={dateRetour}
              onChange={(e) => setDateRetour(e.target.value)}
              data-testid="input-affect-date-retour"
              className="rounded-xl h-12 border-slate-200"
            />
          </div>
        </div>

        {/* Montant frais (optionnel) */}
        <div className="space-y-2">
          <label className="text-sm font-bold uppercase tracking-wider text-slate-500">
            Montant des frais <span className="text-slate-400 normal-case font-normal">(optionnel — DA)</span>
          </label>
          <Input
            type="number"
            min="0"
            step="0.01"
            placeholder="Ex : 15000"
            value={montantFrais}
            onChange={(e) => setMontantFrais(e.target.value)}
            data-testid="input-affect-montant"
            className="rounded-xl h-12 border-slate-200"
          />
        </div>

        {/* Pièce jointe (optionnel) */}
        <div className="space-y-2">
          <label className="text-sm font-bold uppercase tracking-wider text-slate-500">
            Pièce jointe <span className="text-slate-400 normal-case font-normal">(optionnel — PDF, JPG, PNG)</span>
          </label>
          <div
            className={`relative border-2 border-dashed rounded-xl p-4 transition-colors ${
              fichier ? 'border-emerald-300 bg-emerald-50' : 'border-slate-200 hover:border-slate-300'
            }`}
          >
            <input
              type="file"
              accept=".pdf,.jpg,.jpeg,.png"
              data-testid="input-affect-fichier"
              onChange={(e) => setFichier(e.target.files?.[0] ?? null)}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            />
            <div className="flex items-center gap-3 pointer-events-none">
              <div
                className={`h-9 w-9 rounded-lg flex items-center justify-center ${
                  fichier ? 'bg-emerald-100' : 'bg-slate-100'
                }`}
              >
                <Paperclip className={`h-4 w-4 ${fichier ? 'text-emerald-600' : 'text-slate-400'}`} />
              </div>
              <div className="min-w-0">
                {fichier ? (
                  <p className="text-sm font-semibold text-emerald-700 truncate" data-testid="text-affect-fichier-name">
                    {fichier.name}
                  </p>
                ) : (
                  <p className="text-sm text-slate-400">Cliquer pour joindre un document</p>
                )}
              </div>
            </div>
          </div>
        </div>

        {errorMsg && (
          <p className="text-sm font-medium text-red-600" data-testid="text-affect-error">
            {errorMsg}
          </p>
        )}
      </div>

      <DialogFooter className="gap-2">
        <Button
          type="button"
          variant="ghost"
          onClick={onSuccess}
          className="rounded-xl font-bold"
          data-testid="button-affect-cancel"
        >
          Annuler
        </Button>
        <Button
          type="submit"
          disabled={isPending}
          className="bg-[#E87722] hover:bg-[#d16a1d] text-white rounded-xl font-bold shadow-sm"
          data-testid="button-affect-submit"
        >
          {isPending ? "Envoi..." : "Affecter la mission"}
        </Button>
      </DialogFooter>
    </form>
  );
}
