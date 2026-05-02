import { useState, type ElementType } from "react";
import { useAuth } from "@/store/use-auth";
import {
  useMyDemandes, useCreateDemande, useUpdateDemande, useTraiterDemande,
  type LaravelDemande,
} from "@/hooks/use-api";
import { Button } from "@/components/ui/button";
import {
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, DialogFooter,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  Tooltip, TooltipContent, TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  FileText, Plus, Check, X, CalendarIcon, Paperclip, Download,
  UserCheck, ShieldCheck, ClipboardCheck, XCircle, Clock,
  ChevronDown, ChevronUp,
} from "lucide-react";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { LARAVEL_BASE_URL, getToken } from "@/lib/laravel";

/* Authenticated download for an agent-uploaded justificatif. Mirrors the
   pattern used by missions.tsx so the auth token / ngrok header are sent. */
async function downloadFichier(cheminFichier: string) {
  const token = getToken();
  const url = `${LARAVEL_BASE_URL}/storage/${cheminFichier}`;
  try {
    const res = await fetch(url, {
      headers: {
        'Authorization': token ? `Bearer ${token}` : '',
        'ngrok-skip-browser-warning': 'true',
      },
    });
    if (!res.ok) throw new Error('Échec du téléchargement');
    const blob = await res.blob();
    const objectUrl = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = objectUrl;
    a.download = cheminFichier.split('/').pop() || 'fichier';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(objectUrl);
  } catch {
    window.open(url, '_blank');
  }
}

/* ─── helpers ────────────────────────────────────── */
const TYPE_LABELS: Record<string, string> = {
  conge: "Congé",
  document: "Document",
  attestation_travail: "Attestation de travail",
  releve_emoluments: "Relevé d'émoluments",
  correction: "Correction profil",
};

const CONGE_LABELS: Record<string, string> = {
  annuel: "Congé Annuel",
  maladie: "Congé Maladie",
  exceptionnel: "Congé Exceptionnel",
  sans_solde: "Congé Sans Solde",
  maternite: "Congé Maternité",
  recuperation: "Congé Récupération",
};

const DOC_LABELS: Record<string, string> = {
  attestation_travail: "Attestation de travail",
  releve_emoluments: "Relevé d'émoluments / Fiche de paie",
};

function fmtDate(val: string) {
  try { return format(new Date(val), "dd/MM/yyyy", { locale: fr }); }
  catch { return val; }
}

function demandeTitle(d: LaravelDemande) {
  return TYPE_LABELS[d.type_demande] ?? d.type_demande;
}

/* ═══════════════════════════════════════════════════
   MAIN PAGE ROUTER
════════════════════════════════════════════════════ */
export function RequestsPage() {
  const { role } = useAuth();
  if (role === "manager") return <ManagerView />;
  if (role === "hr") return <HrView />;
  return <AgentView />;
}

/* ═══════════════════════════════════════════════════
   DYNAMIC FLUX COMPONENT
   • correction  → Soumis ──► Admin ──► Décision
   • conge/doc   → Responsable ──► RH ──► Décision
════════════════════════════════════════════════════ */
type FluxProps = { demande: LaravelDemande };

type FluxStep = {
  key: string;
  label: string;
  icon: ElementType;
  decision: string;
  active: boolean;
  reached: boolean;
  refusedHere: boolean;
};

function buildSteps(d: LaravelDemande): FluxStep[] {
  if (d.type_demande === 'correction') {
    return [
      {
        key: 'soumis',
        label: 'Soumis',
        icon: UserCheck,
        decision: 'validee',
        active: false,
        reached: true,
        refusedHere: false,
      },
      {
        key: 'admin',
        label: 'Admin',
        icon: ShieldCheck,
        decision: d.decision_admin,
        active: d.current_step === 'a_admin',
        reached: ['terminee', 'refusee'].includes(d.current_step) || d.decision_admin === 'validee',
        refusedHere: d.decision_admin === 'refusee',
      },
    ];
  }
  // conge + document
  return [
    {
      key: 'responsable',
      label: 'Responsable',
      icon: UserCheck,
      decision: d.decision_responsable,
      active: d.current_step === 'a_responsable',
      reached:
        ['a_rh', 'terminee', 'refusee'].includes(d.current_step) ||
        d.decision_responsable === 'validee',
      refusedHere: d.decision_responsable === 'refusee',
    },
    {
      key: 'rh',
      label: 'RH',
      icon: ClipboardCheck,
      decision: d.decision_rh,
      active: d.current_step === 'a_rh',
      reached: d.current_step === 'terminee' || d.decision_rh === 'traitee',
      refusedHere: false,
    },
  ];
}

function decisionLabel(step: FluxStep) {
  if (step.refusedHere) return { text: 'Refusé', cls: 'text-red-600 font-bold' };
  if (step.decision === 'validee') return { text: 'Validé', cls: 'text-emerald-600 font-semibold' };
  if (step.decision === 'traitee') return { text: 'Traité', cls: 'text-emerald-600 font-semibold' };
  if (step.active) return { text: 'En cours', cls: 'text-orange-500 font-semibold animate-pulse' };
  return { text: 'En attente', cls: 'text-slate-400' };
}

function FluxNode({
  icon: Icon,
  reached,
  active,
  refusedHere,
  label,
  subLabel,
  subCls,
}: {
  icon: ElementType;
  reached: boolean;
  active: boolean;
  refusedHere: boolean;
  label: string;
  subLabel: string;
  subCls: string;
}) {
  const nodeColor = refusedHere
    ? 'bg-red-500 ring-red-200 text-white'
    : reached
      ? 'bg-emerald-500 ring-emerald-200 text-white'
      : active
        ? 'bg-[#E87722] ring-orange-200 text-white'
        : 'bg-white ring-slate-200 text-slate-400 border border-slate-200';

  return (
    <div className="flex flex-col items-center gap-1">
      <div className={`relative z-10 h-9 w-9 rounded-full ring-4 flex items-center justify-center shadow-sm transition-all duration-300 ${nodeColor}`}>
        {refusedHere ? <XCircle className="h-4 w-4" /> : reached ? <Check className="h-4 w-4" /> : <Icon className="h-4 w-4" />}
      </div>
      <span className="text-[11px] font-bold text-slate-600 uppercase tracking-wide leading-tight text-center">{label}</span>
      <span className={`text-[10px] leading-tight ${subCls}`}>{subLabel}</span>
    </div>
  );
}

function FluxLine({ filled, red }: { filled: boolean; red?: boolean }) {
  return (
    <div className="flex-1 mt-4 h-1 bg-slate-100 rounded-full overflow-hidden mx-1">
      <div className={`h-full transition-all duration-700 rounded-full ${filled ? (red ? 'bg-red-400' : 'bg-emerald-400') : 'bg-transparent'} w-full`} />
    </div>
  );
}

function DemandeFux({ demande: d }: FluxProps) {
  const refused = d.statut_demande === 'refusee' || d.current_step === 'refusee';
  const done    = d.current_step === 'terminee';
  const steps   = buildSteps(d);

  return (
    <div className="flex items-start mt-3 select-none">
      {steps.map((step, i) => {
        const { text, cls } = decisionLabel(step);
        const lineToNext = step.reached && !step.refusedHere;
        return (
          <div key={step.key} className="contents">
            <FluxNode
              icon={step.icon}
              reached={step.reached}
              active={step.active}
              refusedHere={step.refusedHere}
              label={step.label}
              subLabel={text}
              subCls={cls}
            />
            <FluxLine filled={lineToNext} red={step.refusedHere} />
          </div>
        );
      })}

      {/* Final decision node */}
      <FluxNode
        icon={Clock}
        reached={done}
        active={false}
        refusedHere={refused}
        label="Décision"
        subLabel={refused ? 'Refusée' : done ? 'Approuvée' : 'En attente'}
        subCls={refused ? 'text-red-600 font-bold' : done ? 'text-emerald-600 font-semibold' : 'text-slate-400'}
      />
    </div>
  );
}

/* ═══════════════════════════════════════════════════
   DEMANDE CARD
════════════════════════════════════════════════════ */
function DemandeCard({ d }: { d: LaravelDemande }) {
  const [expanded, setExpanded] = useState(false);

  const refused = d.statut_demande === 'refusee' || d.current_step === 'refusee';
  const done    = d.current_step === 'terminee';

  const statusConfig = refused
    ? { badge: 'bg-red-100 text-red-700 border-red-200', dot: 'bg-red-500', text: 'Refusée' }
    : done
      ? { badge: 'bg-emerald-100 text-emerald-700 border-emerald-200', dot: 'bg-emerald-500', text: 'Approuvée' }
      : { badge: 'bg-orange-100 text-orange-700 border-orange-200', dot: 'bg-orange-400 animate-pulse', text: 'En cours' };

  const typeIcon = d.type_demande === 'conge' ? CalendarIcon : FileText;
  const TypeIcon = typeIcon;

  return (
    <div
      data-testid={`card-demande-${d.id}`}
      className={`bg-white rounded-2xl border shadow-sm overflow-hidden transition-all duration-200 hover:shadow-md ${
        refused ? 'border-red-100' : done ? 'border-emerald-100' : 'border-orange-100'
      }`}
    >
      {/* Card header */}
      <div className="px-5 pt-5 pb-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className={`h-10 w-10 rounded-xl flex items-center justify-center flex-shrink-0 ${
              refused ? 'bg-red-50' : done ? 'bg-emerald-50' : 'bg-orange-50'
            }`}>
              <TypeIcon className={`h-5 w-5 ${refused ? 'text-red-500' : done ? 'text-emerald-500' : 'text-[#E87722]'}`} />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  {TYPE_LABELS[d.type_demande] ?? d.type_demande}
                </span>
                <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${statusConfig.badge}`}>
                  <span className={`h-1.5 w-1.5 rounded-full ${statusConfig.dot}`} />
                  {statusConfig.text}
                </span>
              </div>
              <p className="font-semibold text-slate-800 mt-0.5">{demandeTitle(d)}</p>
              <p className="text-xs text-slate-400 mt-0.5">Soumise le {fmtDate(d.date_demande)}</p>
            </div>
          </div>

          <button
            onClick={() => setExpanded(!expanded)}
            className="flex-shrink-0 p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-colors"
            data-testid={`button-expand-${d.id}`}
          >
            {expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </button>
        </div>

        {/* Flux always visible */}
        <DemandeFux demande={d} />

        {/* Rejection motif — always visible when refused */}
        {refused && d.commentaire_traitement && (
          <div
            data-testid={`alert-motif-refus-${d.id}`}
            className="mt-4 flex items-start gap-3 p-3 rounded-xl border border-red-200 bg-red-50"
          >
            <div className="h-8 w-8 rounded-lg bg-red-100 flex items-center justify-center flex-shrink-0">
              <XCircle className="h-4 w-4 text-red-600" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-wider text-red-600">
                Motif du refus
              </p>
              <p className="text-sm text-red-800 mt-0.5 break-words">
                {d.commentaire_traitement}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Expanded details */}
      {expanded && (
        <div className="border-t border-slate-100 px-5 py-4 bg-slate-50/50 space-y-2">
          {d.commentaire_traitement && (
            <div className="flex gap-2 text-sm">
              <span className={`font-semibold w-32 flex-shrink-0 ${refused ? 'text-red-500' : 'text-slate-500'}`}>
                {refused ? 'Motif refus :' : 'Traitement :'}
              </span>
              <span className={refused ? 'text-red-700' : 'text-slate-700'}>{d.commentaire_traitement}</span>
            </div>
          )}
          {d.fichier && (
            <div className="flex gap-2 text-sm items-center">
              <span className="font-semibold text-slate-500 w-32 flex-shrink-0">Fichier :</span>
              <span className="flex items-center gap-1 text-[#E87722]">
                <Paperclip className="h-3.5 w-3.5" />
                {d.fichier.split('/').pop()}
              </span>
            </div>
          )}
          <div className="flex gap-2 text-sm">
            <span className="font-semibold text-slate-500 w-32 flex-shrink-0">Dernière MAJ :</span>
            <span className="text-slate-700">{fmtDate(d.updated_at)}</span>
          </div>
        </div>
      )}
    </div>
  );
}

/* ═══════════════════════════════════════════════════
   AGENT VIEW
════════════════════════════════════════════════════ */
function AgentView() {
  const { user } = useAuth();
  const { data: demandes = [], isLoading } = useMyDemandes();
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  const myDemandes = demandes.filter(d => d.user_id === user.id);
  const pending = myDemandes.filter(d => d.statut_demande === 'en_attente').length;

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Mes Demandes</h1>
          <p className="text-sm text-gray-500 mt-0.5">Suivez le traitement de vos demandes en temps réel</p>
        </div>
        <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
          <DialogTrigger asChild>
            <button
              data-testid="button-nouvelle-demande"
              className="flex items-center gap-2 px-5 py-2.5 bg-[#E87722] text-white rounded-xl font-semibold text-sm hover:bg-orange-600 transition-colors shadow-sm flex-shrink-0"
            >
              <Plus className="h-4 w-4" /> Nouvelle demande
            </button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[500px] rounded-2xl">
            <CreateDemandeForm onSuccess={() => setIsCreateOpen(false)} />
          </DialogContent>
        </Dialog>
      </div>

      {/* Summary pills */}
      <div className="flex flex-wrap gap-3">
        {[
          { label: 'Total', count: myDemandes.length, cls: 'bg-slate-100 text-slate-700' },
          { label: 'En cours', count: pending, cls: 'bg-orange-100 text-orange-700' },
          { label: 'Approuvées', count: myDemandes.filter(d => d.current_step === 'terminee').length, cls: 'bg-emerald-100 text-emerald-700' },
          { label: 'Refusées', count: myDemandes.filter(d => d.statut_demande === 'refusee').length, cls: 'bg-red-100 text-red-700' },
        ].map(p => (
          <div key={p.label} className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold ${p.cls}`}>
            <span>{p.count}</span>
            <span className="font-medium opacity-80">{p.label}</span>
          </div>
        ))}
      </div>

      {/* Demande cards */}
      {isLoading ? (
        <div className="space-y-4">
          {[1, 2, 3].map(i => (
            <div key={i} className="h-40 bg-slate-100 animate-pulse rounded-2xl" />
          ))}
        </div>
      ) : myDemandes.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 bg-white rounded-2xl border border-dashed border-slate-200">
          <FileText className="h-10 w-10 text-slate-200 mb-3" />
          <p className="text-slate-400 font-medium">Aucune demande pour le moment</p>
          <p className="text-slate-300 text-sm mt-1">Cliquez sur "Nouvelle demande" pour commencer</p>
        </div>
      ) : (
        <div className="space-y-4">
          {[...myDemandes]
            .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
            .map(d => <DemandeCard key={d.id} d={d} />)
          }
        </div>
      )}
    </div>
  );
}

/* ═══════════════════════════════════════════════════
   MANAGER VIEW — Laravel API
════════════════════════════════════════════════════ */
function ManagerView() {
  const { data: demandes = [], isLoading } = useMyDemandes();
  const { mutate: updateDemande, isPending } = useUpdateDemande();

  const queue = demandes.filter(
    d => d.current_step === 'a_responsable' && d.statut_demande === 'en_attente'
  );

  const handleValidate = (d: LaravelDemande) => {
    updateDemande({ id: d.id, payload: { decision_responsable: 'validee', statut_demande: 'en_attente' } });
  };

  const handleReject = (d: LaravelDemande) => {
    const reason = window.prompt("Motif du refus ?");
    if (!reason) return;
    updateDemande({ id: d.id, payload: { decision_responsable: 'refusee', statut_demande: 'refusee', commentaire_traitement: reason } });
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Validation des Demandes</h1>
        <p className="text-sm text-gray-500 mt-0.5">Demandes en attente de votre validation</p>
      </div>

      <div className="bg-white border border-gray-200 rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
          <h2 className="font-semibold text-gray-800">Demandes à valider</h2>
          <span className="text-xs bg-orange-100 text-orange-700 font-semibold px-2.5 py-0.5 rounded-full">
            {queue.length} en attente
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50/50">
                <th className="px-6 py-3 text-left font-semibold text-gray-600 text-xs uppercase tracking-wide">ID</th>
                <th className="px-6 py-3 text-left font-semibold text-gray-600 text-xs uppercase tracking-wide">Demandeur</th>
                <th className="px-6 py-3 text-left font-semibold text-gray-600 text-xs uppercase tracking-wide">Type</th>
                <th className="px-6 py-3 text-left font-semibold text-gray-600 text-xs uppercase tracking-wide">Commentaire</th>
                <th className="px-6 py-3 text-left font-semibold text-gray-600 text-xs uppercase tracking-wide">Pièce jointe</th>
                <th className="px-6 py-3 text-left font-semibold text-gray-600 text-xs uppercase tracking-wide">Date</th>
                <th className="px-6 py-3 text-left font-semibold text-gray-600 text-xs uppercase tracking-wide">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {isLoading ? (
                <tr><td colSpan={7} className="px-6 py-10 text-center text-gray-400">Chargement...</td></tr>
              ) : queue.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center">
                    <Check className="h-8 w-8 mx-auto mb-2 text-gray-300" />
                    <p className="text-gray-400 text-sm font-medium">Aucune demande en attente.</p>
                  </td>
                </tr>
              ) : queue.map(d => (
                <tr key={d.id} data-testid={`row-request-${d.id}`} className="hover:bg-gray-50/70 transition-colors">
                  <td className="px-6 py-4 font-mono text-gray-500 text-xs">#{d.id}</td>
                  <td className="px-6 py-4 text-gray-800 font-semibold">
                    {d.user ? `${d.user.prenom} ${d.user.nom}` : `Agent #${d.user_id}`}
                  </td>
                  <td className="px-6 py-4">
                    <span className="inline-flex px-2.5 py-1 rounded-lg bg-orange-50 text-orange-700 text-xs font-semibold">
                      {TYPE_LABELS[d.type_demande] ?? d.type_demande}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-gray-500 text-xs">
                    {d.commentaire ? (
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <span className="block max-w-[180px] truncate cursor-help underline decoration-dotted decoration-gray-300 underline-offset-2">
                            {d.commentaire}
                          </span>
                        </TooltipTrigger>
                        <TooltipContent side="top" align="start" className="max-w-sm break-words whitespace-pre-wrap text-xs">
                          {d.commentaire}
                        </TooltipContent>
                      </Tooltip>
                    ) : '—'}
                  </td>
                  <td className="px-6 py-4 text-xs">
                    {d.fichier ? (
                      <button
                        type="button"
                        onClick={() => downloadFichier(d.fichier as string)}
                        data-testid={`button-download-fichier-${d.id}`}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-orange-200 text-[#E87722] hover:bg-orange-50 font-semibold transition-colors"
                      >
                        <Download className="h-3.5 w-3.5" />
                        Télécharger
                      </button>
                    ) : (
                      <span className="text-gray-300">—</span>
                    )}
                  </td>
                  <td className="px-6 py-4 text-gray-500 text-xs">{fmtDate(d.date_demande)}</td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <button onClick={() => handleValidate(d)} disabled={isPending}
                        data-testid={`button-validate-${d.id}`}
                        className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-500 text-white rounded-lg text-xs font-semibold hover:bg-emerald-600 transition-colors disabled:opacity-50 shadow-sm">
                        <Check className="h-3.5 w-3.5" /> Valider
                      </button>
                      <button onClick={() => handleReject(d)} disabled={isPending}
                        data-testid={`button-reject-${d.id}`}
                        className="flex items-center gap-1.5 px-3 py-1.5 border border-red-200 text-red-600 rounded-lg text-xs font-semibold hover:bg-red-50 transition-colors disabled:opacity-50">
                        <X className="h-3.5 w-3.5" /> Refuser
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════
   TRAITEMENT FORM (modal for RH)
════════════════════════════════════════════════════ */
function TraitementForm({ demande, onClose }: { demande: LaravelDemande; onClose: () => void }) {
  const [dateDebut, setDateDebut] = useState("");
  const [dateFin, setDateFin] = useState("");
  const [typeConge, setTypeConge] = useState("annuel");
  const [fichier, setFichier] = useState<File | null>(null);
  const { mutate, isPending } = useTraiterDemande();

  const isConge = demande.type_demande === 'conge';
  const [dateError, setDateError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (isConge) {
      if (!dateDebut || !dateFin) {
        setDateError("Les dates de début et de fin sont obligatoires pour une demande de congé.");
        return;
      }
      if (new Date(dateFin) < new Date(dateDebut)) {
        setDateError("La date de fin doit être postérieure ou égale à la date de début.");
        return;
      }
    }
    setDateError(null);

    mutate({
      id: demande.id,
      typeDemande: demande.type_demande,
      dateDebut: isConge ? dateDebut : undefined,
      dateFin: isConge ? dateFin : undefined,
      typeConge: isConge ? typeConge : undefined,
      fichier: fichier || undefined,
    }, { onSuccess: onClose });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <DialogHeader>
        <DialogTitle className="text-xl font-bold">Traitement de la demande #{demande.id}</DialogTitle>
        <DialogDescription>
          {demande.user ? `${demande.user.prenom} ${demande.user.nom}` : `Agent #${demande.user_id}`}
          {' · '}
          <span className="font-medium">{TYPE_LABELS[demande.type_demande] ?? demande.type_demande}</span>
        </DialogDescription>
      </DialogHeader>

      <div className="space-y-4 py-1">
        {/* Dates — required and visible only for Congé */}
        {isConge && (
          <>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Date de début <span className="normal-case text-red-500 font-bold">*</span>
                  <span className="normal-case text-slate-400 font-normal"> (champ obligatoire)</span>
                </label>
                <input
                  type="date" value={dateDebut} onChange={e => { setDateDebut(e.target.value); setDateError(null); }}
                  required
                  data-testid="input-traitement-date-debut"
                  className={`w-full h-11 px-3 rounded-xl border text-sm focus:outline-none focus:ring-2 ${
                    dateError && !dateDebut
                      ? 'border-red-300 focus:ring-red-200'
                      : 'border-slate-200 focus:ring-blue-200'
                  }`}
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Date de fin <span className="normal-case text-red-500 font-bold">*</span>
                  <span className="normal-case text-slate-400 font-normal"> (champ obligatoire)</span>
                </label>
                <input
                  type="date" value={dateFin} onChange={e => { setDateFin(e.target.value); setDateError(null); }}
                  required min={dateDebut || undefined}
                  data-testid="input-traitement-date-fin"
                  className={`w-full h-11 px-3 rounded-xl border text-sm focus:outline-none focus:ring-2 ${
                    dateError && !dateFin
                      ? 'border-red-300 focus:ring-red-200'
                      : 'border-slate-200 focus:ring-blue-200'
                  }`}
                />
              </div>
            </div>
            {dateError && (
              <p data-testid="text-date-error" className="text-xs font-semibold text-red-600 -mt-2">
                {dateError}
              </p>
            )}
          </>
        )}

        {/* Type congé — only for conge demandes */}
        {isConge && (
          <div className="space-y-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Type de congé</label>
            <Select value={typeConge} onValueChange={setTypeConge}>
              <SelectTrigger className="h-11 rounded-xl border-slate-200"><SelectValue /></SelectTrigger>
              <SelectContent>
                {[
                  { value: "annuel", label: "Congé Annuel" },
                  { value: "maladie", label: "Congé Maladie" },
                  { value: "exceptionnel", label: "Congé Exceptionnel" },
                  { value: "sans_solde", label: "Congé Sans Solde" },
                  { value: "maternite", label: "Congé Maternité" },
                  { value: "recuperation", label: "Congé Récupération" },
                ].map(lt => <SelectItem key={lt.value} value={lt.value}>{lt.label}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        )}

        {/* File upload */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Document / Fichier <span className="normal-case text-slate-400 font-normal">(PDF, JPG, PNG — max 2 Mo)</span>
          </label>
          <div className={`relative border-2 border-dashed rounded-xl p-4 transition-colors ${fichier ? 'border-emerald-300 bg-emerald-50' : 'border-slate-200 hover:border-slate-300'}`}>
            <input
              type="file" accept=".pdf,.jpg,.jpeg,.png"
              data-testid="input-traitement-fichier"
              onChange={e => setFichier(e.target.files?.[0] ?? null)}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            />
            <div className="flex items-center gap-3 pointer-events-none">
              <div className={`h-9 w-9 rounded-lg flex items-center justify-center ${fichier ? 'bg-emerald-100' : 'bg-slate-100'}`}>
                <Paperclip className={`h-4 w-4 ${fichier ? 'text-emerald-600' : 'text-slate-400'}`} />
              </div>
              <div>
                {fichier ? (
                  <p className="text-sm font-semibold text-emerald-700">{fichier.name}</p>
                ) : (
                  <p className="text-sm text-slate-400">Cliquer pour choisir un fichier</p>
                )}
              </div>
            </div>
          </div>
        </div>

      </div>

      <DialogFooter className="gap-2 pt-2">
        <Button type="button" variant="ghost" onClick={onClose} className="rounded-xl font-semibold">
          Annuler
        </Button>
        <Button
          type="submit" disabled={isPending}
          className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold px-8 h-11"
        >
          {isPending ? "Traitement..." : "Valider le traitement"}
        </Button>
      </DialogFooter>
    </form>
  );
}

/* ═══════════════════════════════════════════════════
   HR VIEW — Laravel API
════════════════════════════════════════════════════ */
function HrView() {
  const { data: demandes = [], isLoading } = useMyDemandes();
  const [traitementDemande, setTraitementDemande] = useState<LaravelDemande | null>(null);

  const queue = demandes.filter(d =>
    (d.current_step === 'a_rh' || d.current_step === 'a_admin') &&
    d.statut_demande === 'en_attente'
  );

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Gestion des Demandes</h1>
        <p className="text-sm text-gray-500 mt-0.5">Traitement RH des demandes validées</p>
      </div>

      {/* Traitement Dialog */}
      <Dialog open={!!traitementDemande} onOpenChange={open => { if (!open) setTraitementDemande(null); }}>
        <DialogContent className="sm:max-w-[500px] rounded-2xl">
          {traitementDemande && (
            <TraitementForm demande={traitementDemande} onClose={() => setTraitementDemande(null)} />
          )}
        </DialogContent>
      </Dialog>

      <div className="bg-white border border-gray-200 rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
          <h2 className="font-semibold text-gray-800">Demandes à traiter</h2>
          <span className="text-xs bg-blue-100 text-blue-700 font-semibold px-2.5 py-0.5 rounded-full">
            {queue.length} demande{queue.length !== 1 ? "s" : ""}
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50/50">
                <th className="px-6 py-3 text-left font-semibold text-gray-600 text-xs uppercase tracking-wide">ID</th>
                <th className="px-6 py-3 text-left font-semibold text-gray-600 text-xs uppercase tracking-wide">Demandeur</th>
                <th className="px-6 py-3 text-left font-semibold text-gray-600 text-xs uppercase tracking-wide">Type</th>
                <th className="px-6 py-3 text-left font-semibold text-gray-600 text-xs uppercase tracking-wide">Commentaire</th>
                <th className="px-6 py-3 text-left font-semibold text-gray-600 text-xs uppercase tracking-wide">Étape</th>
                <th className="px-6 py-3 text-left font-semibold text-gray-600 text-xs uppercase tracking-wide">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {isLoading ? (
                <tr><td colSpan={6} className="px-6 py-10 text-center text-gray-400">Chargement...</td></tr>
              ) : queue.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center">
                    <Check className="h-8 w-8 mx-auto mb-2 text-gray-300" />
                    <p className="text-gray-400 text-sm font-medium">Aucune demande à traiter.</p>
                  </td>
                </tr>
              ) : queue.map(d => (
                <tr key={d.id} data-testid={`row-request-${d.id}`} className="hover:bg-gray-50/70 transition-colors">
                  <td className="px-6 py-4 font-mono text-gray-500 text-xs">#{d.id}</td>
                  <td className="px-6 py-4 text-gray-800 font-semibold">
                    {d.user ? `${d.user.prenom} ${d.user.nom}` : `Agent #${d.user_id}`}
                  </td>
                  <td className="px-6 py-4">
                    <span className="inline-flex px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 text-xs font-semibold">
                      {TYPE_LABELS[d.type_demande] ?? d.type_demande}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-gray-500 text-xs">
                    {d.commentaire ? (
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <span className="block max-w-[160px] truncate cursor-help underline decoration-dotted decoration-gray-300 underline-offset-2">
                            {d.commentaire}
                          </span>
                        </TooltipTrigger>
                        <TooltipContent side="top" align="start" className="max-w-sm break-words whitespace-pre-wrap text-xs">
                          {d.commentaire}
                        </TooltipContent>
                      </Tooltip>
                    ) : '—'}
                  </td>
                  <td className="px-6 py-4">
                    <span className={`inline-flex px-2 py-0.5 rounded text-xs font-semibold ${
                      d.current_step === 'a_admin' ? 'bg-purple-50 text-purple-700' : 'bg-emerald-50 text-emerald-700'
                    }`}>
                      {d.current_step === 'a_admin' ? 'Validation Admin' : 'Traitement RH'}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setTraitementDemande(d)}
                        data-testid={`button-traiter-${d.id}`}
                        className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-500 text-white rounded-lg text-xs font-semibold hover:bg-emerald-600 transition-colors shadow-sm"
                      >
                        <Check className="h-3.5 w-3.5" />
                        {d.current_step === 'a_admin' ? 'Valider' : 'Traiter'}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════
   CREATE DEMANDE FORM — sends to Laravel /api/demandes
════════════════════════════════════════════════════ */
function CreateDemandeForm({ onSuccess }: { onSuccess: () => void }) {
  const [requestType, setRequestType] = useState<"conge" | "document" | null>(null);
  const [docType, setDocType] = useState("attestation_travail");
  const [leaveType, setLeaveType] = useState("annuel");
  const [commentaire, setCommentaire] = useState("");
  // Optional justificatif uploaded by the agent. The responsable can download
  // it from the validation table; the RH side never displays it.
  const [fichier, setFichier] = useState<File | null>(null);
  const { mutate, isPending } = useCreateDemande();

  const documentTypes = [
    { value: "attestation_travail", label: "Attestation de travail" },
    { value: "releve_emoluments",   label: "Relevé d'émoluments / Fiche de paie" },
  ];

  const leaveTypes = [
    { value: "annuel",       label: "Congé Annuel" },
    { value: "maladie",      label: "Congé Maladie" },
    { value: "exceptionnel", label: "Congé Exceptionnel" },
    { value: "sans_solde",   label: "Congé Sans Solde" },
    { value: "maternite",    label: "Congé Maternité" },
  ];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const today = new Date().toISOString().split('T')[0];
    if (requestType === "conge") {
      const congeLabel = CONGE_LABELS[leaveType] ?? leaveType;
      const combinedCommentaire = commentaire
        ? `[${congeLabel}] ${commentaire}`
        : `[${congeLabel}]`;
      mutate({
        type_demande: 'conge',
        date_demande: today,
        statut_demande: 'en_attente',
        commentaire: combinedCommentaire,
        fichier: fichier || undefined,
      }, { onSuccess });
    } else {
      mutate({
        type_demande: docType,
        date_demande: today,
        statut_demande: 'en_attente',
        commentaire: commentaire || DOC_LABELS[docType] || docType,
        fichier: fichier || undefined,
      }, { onSuccess });
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <DialogHeader>
        <DialogTitle className="text-2xl font-bold tracking-tight">Nouvelle Demande</DialogTitle>
        <DialogDescription className="text-base font-medium">
          Choisissez le type de demande à soumettre.
        </DialogDescription>
      </DialogHeader>

      <div className="space-y-5">
        <div className="space-y-2.5">
          <label className="text-sm font-bold uppercase tracking-wider text-slate-500">Type de demande</label>
          <div className="grid grid-cols-2 gap-3">
            {([["conge", "Demande de Congé", CalendarIcon], ["document", "Demande de Document", FileText]] as const).map(([type, lbl, Icon]) => (
              <button key={type} type="button" data-testid={`card-type-${type}`}
                onClick={() => setRequestType(type)}
                className={`flex flex-col items-center gap-2 p-4 rounded-xl border-2 transition-all duration-150 ${
                  requestType === type
                    ? "border-[#E87722] bg-orange-50 text-[#E87722]"
                    : "border-slate-200 hover:border-slate-300 text-slate-600"
                }`}>
                <Icon className="h-6 w-6" />
                <span className="text-sm font-semibold">{lbl}</span>
              </button>
            ))}
          </div>
        </div>

        {requestType === "conge" && (
          <>
            <div className="space-y-2.5">
              <label className="text-sm font-bold uppercase tracking-wider text-slate-500">Type de congé</label>
              <Select value={leaveType} onValueChange={setLeaveType}>
                <SelectTrigger className="w-full rounded-xl h-12 border-slate-200"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {leaveTypes.map(lt => <SelectItem key={lt.value} value={lt.value}>{lt.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2.5">
              <label className="text-sm font-bold uppercase tracking-wider text-slate-500">
                Commentaire <span className="text-slate-400 normal-case font-normal">(optionnel)</span>
              </label>
              <Textarea placeholder="Précisez si nécessaire..." value={commentaire}
                onChange={e => setCommentaire(e.target.value)} data-testid="input-commentaire-leave"
                className="rounded-xl resize-none border-slate-200 min-h-[80px]" />
            </div>
          </>
        )}

        {requestType === "document" && (
          <>
            <div className="space-y-2.5">
              <label className="text-sm font-bold uppercase tracking-wider text-slate-500">Type de document</label>
              <Select value={docType} onValueChange={setDocType}>
                <SelectTrigger className="w-full rounded-xl h-12 border-slate-200">
                  <SelectValue placeholder="Sélectionnez un document" />
                </SelectTrigger>
                <SelectContent>
                  {documentTypes.map(dt => <SelectItem key={dt.value} value={dt.value}>{dt.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2.5">
              <label className="text-sm font-bold uppercase tracking-wider text-slate-500">
                Commentaire <span className="text-slate-400 normal-case font-normal">(optionnel)</span>
              </label>
              <Textarea placeholder="Précisez si nécessaire..." value={commentaire}
                onChange={e => setCommentaire(e.target.value)} data-testid="input-commentaire-document"
                className="rounded-xl resize-none border-slate-200 min-h-[80px]" />
            </div>
          </>
        )}

        {/* Optional file (justificatif) — visible only by the responsable during validation */}
        {requestType && (
          <div className="space-y-2.5">
            <label className="text-sm font-bold uppercase tracking-wider text-slate-500">
              Pièce jointe <span className="text-slate-400 normal-case font-normal">(optionnel — PDF, JPG, PNG)</span>
            </label>
            <div className={`relative border-2 border-dashed rounded-xl p-4 transition-colors ${fichier ? 'border-emerald-300 bg-emerald-50' : 'border-slate-200 hover:border-slate-300'}`}>
              <input
                type="file" accept=".pdf,.jpg,.jpeg,.png"
                data-testid="input-create-fichier"
                onChange={e => setFichier(e.target.files?.[0] ?? null)}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              />
              <div className="flex items-center gap-3 pointer-events-none">
                <div className={`h-9 w-9 rounded-lg flex items-center justify-center ${fichier ? 'bg-emerald-100' : 'bg-slate-100'}`}>
                  <Paperclip className={`h-4 w-4 ${fichier ? 'text-emerald-600' : 'text-slate-400'}`} />
                </div>
                <div className="min-w-0">
                  {fichier ? (
                    <p className="text-sm font-semibold text-emerald-700 truncate">{fichier.name}</p>
                  ) : (
                    <p className="text-sm text-slate-400">Cliquer pour joindre un justificatif</p>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      <DialogFooter className="gap-2">
        <Button type="button" variant="ghost" onClick={onSuccess} className="rounded-xl font-bold">Annuler</Button>
        <Button
          type="submit"
          disabled={isPending || !requestType}
          className="bg-[#E87722] hover:bg-orange-600 text-white rounded-xl font-bold px-8 h-12"
        >
          {isPending ? "Envoi..." : "Soumettre"}
        </Button>
      </DialogFooter>
    </form>
  );
}
