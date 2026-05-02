import { useMyDocuments, useConges, type LaravelDocument, type LaravelConge } from "@/hooks/use-api";
import { LARAVEL_BASE_URL, getToken } from "@/lib/laravel";
import { FileText, Download, Calendar, CheckCircle2, Inbox } from "lucide-react";
import { format } from "date-fns";
import { fr } from "date-fns/locale";

function fmtDate(val: string) {
  try { return format(new Date(val), "dd MMMM yyyy", { locale: fr }); }
  catch { return val; }
}

const DOC_LABELS: Record<string, string> = {
  attestation_travail: "Attestation de travail",
  attestation:         "Attestation de travail",
  releve_emoluments:   "Relevé d'émoluments",
  emoluments:          "Relevé d'émoluments",
  releve_emolument:    "Relevé d'émoluments",
};

const CONGE_TYPE_LABELS: Record<string, string> = {
  annuel: "Congé annuel",
  maladie: "Congé maladie",
  maternite: "Congé maternité",
  paternite: "Congé paternité",
  exceptionnel: "Congé exceptionnel",
  sans_solde: "Congé sans solde",
  recuperation: "Récupération",
};

function getCongeTypeLabel(type: string) {
  return CONGE_TYPE_LABELS[type] ?? type;
}

function getDocLabel(d: LaravelDocument) {
  const candidates = [
    d.type_document,
    d.type,
    d.demande?.type_demande,
  ];
  for (const k of candidates) {
    if (k && DOC_LABELS[k]) return DOC_LABELS[k];
  }
  return d.titre || d.nom || d.libelle || d.description || "Document";
}

function getFileName(d: LaravelDocument, label: string) {
  const path = d.chemin_fichier ?? d.fichier ?? d.path;
  if (path) {
    const base = path.split("/").pop();
    if (base) return base;
  }
  return `${label}.pdf`;
}

function buildCongeFileUrl(fichier: string) {
  if (/^https?:\/\//i.test(fichier)) return fichier;
  const clean = fichier.replace(/^\/+/, "").replace(/^storage\//, "");
  return `${LARAVEL_BASE_URL}/storage/${clean}`;
}

async function downloadDocument(id: number, fallback: string) {
  const token = getToken();
  const url = `${LARAVEL_BASE_URL}/api/documents/${id}/download`;
  try {
    const res = await fetch(url, {
      headers: {
        Authorization: token ? `Bearer ${token}` : "",
        "ngrok-skip-browser-warning": "true",
      },
    });
    if (!res.ok) throw new Error();
    const blob = await res.blob();
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = fallback;
    a.click();
    URL.revokeObjectURL(a.href);
  } catch {
    window.open(url, "_blank");
  }
}

async function downloadCongeFile(fichier: string, fallback: string) {
  const url = buildCongeFileUrl(fichier);
  try {
    const res = await fetch(url, {
      headers: { "ngrok-skip-browser-warning": "true" },
    });
    if (!res.ok) throw new Error();
    const blob = await res.blob();
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = fallback;
    a.click();
    URL.revokeObjectURL(a.href);
  } catch {
    window.open(url, "_blank");
  }
}

export function DocumentsPage() {
  const { data: documents = [], isLoading: docsLoading } = useMyDocuments();
  const { data: conges = [], isLoading: congesLoading } = useConges();

  const congesWithFile = (conges as LaravelConge[]).filter(c => !!c.fichier);
  const totalCount = documents.length + congesWithFile.length;
  const isLoading = docsLoading || congesLoading;

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Mes Documents</h1>
        <p className="text-sm text-gray-500 mt-0.5">
          Documents approuvés et disponibles au téléchargement
        </p>
      </div>

      {/* Stats pill */}
      <div className="flex items-center gap-2">
        <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-emerald-100 text-emerald-700 text-sm font-semibold">
          <CheckCircle2 className="h-4 w-4" />
          <span>{totalCount} document{totalCount !== 1 ? "s" : ""} disponible{totalCount !== 1 ? "s" : ""}</span>
        </div>
      </div>

      {/* Content */}
      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2">
          {[1, 2, 3].map(i => (
            <div key={i} className="h-36 bg-slate-100 animate-pulse rounded-2xl" />
          ))}
        </div>
      ) : totalCount === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 bg-white rounded-2xl border border-dashed border-slate-200">
          <Inbox className="h-12 w-12 text-slate-200 mb-3" />
          <p className="text-slate-500 font-medium">Aucun document disponible</p>
          <p className="text-slate-400 text-sm mt-1">
            Vos documents apparaîtront ici une fois votre demande traitée par les RH.
          </p>
        </div>
      ) : (
        <div className="space-y-8">
          {/* PV Congés section */}
          {congesWithFile.length > 0 && (
            <section>
              <div className="flex items-center gap-2 mb-3">
                <h2 className="text-sm font-semibold text-slate-700 uppercase tracking-wide">
                  PV Congés
                </h2>
                <span className="text-xs text-slate-400">
                  ({congesWithFile.length})
                </span>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                {congesWithFile.map(c => (
                  <CongeCard key={c.id} c={c} />
                ))}
              </div>
            </section>
          )}

          {/* Separator */}
          {congesWithFile.length > 0 && documents.length > 0 && (
            <div className="border-t border-slate-200" />
          )}

          {/* Documents administratifs section */}
          {documents.length > 0 && (
            <section>
              <div className="flex items-center gap-2 mb-3">
                <h2 className="text-sm font-semibold text-slate-700 uppercase tracking-wide">
                  Documents administratifs
                </h2>
                <span className="text-xs text-slate-400">
                  ({documents.length})
                </span>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                {documents.map(d => (
                  <DocumentCard key={d.id} d={d} />
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}

function DocumentCard({ d }: { d: LaravelDocument }) {
  const label = getDocLabel(d);
  const fileName = getFileName(d, label);

  return (
    <div
      data-testid={`card-document-${d.id}`}
      className="bg-white rounded-2xl border border-emerald-100 shadow-sm overflow-hidden hover:shadow-md transition-all duration-200 group"
    >
      <div className="p-5 flex flex-col gap-3">
        {/* Icon + title */}
        <div className="flex items-start gap-3">
          <div className="h-12 w-12 bg-emerald-50 rounded-xl flex items-center justify-center flex-shrink-0 group-hover:bg-emerald-100 transition-colors">
            <FileText className="h-6 w-6 text-emerald-600" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-semibold text-gray-800 leading-tight">{label}</p>
            <div className="flex items-center gap-1.5 mt-1">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-700 border border-emerald-200">
                <CheckCircle2 className="h-2.5 w-2.5" /> Approuvé
              </span>
            </div>
          </div>
        </div>

        {/* Meta */}
        <div className="flex items-center gap-1.5 text-xs text-slate-400">
          <Calendar className="h-3.5 w-3.5" />
          <span>Émis le {fmtDate(d.updated_at ?? d.created_at)}</span>
        </div>

        {/* Separator */}
        <div className="border-t border-slate-100" />

        {/* Download button */}
        <button
          data-testid={`button-download-${d.id}`}
          onClick={() => downloadDocument(d.id, fileName)}
          className="flex items-center justify-center gap-2 w-full py-2.5 rounded-xl bg-emerald-600 text-white font-semibold text-sm hover:bg-emerald-700 transition-colors shadow-sm"
        >
          <Download className="h-4 w-4" />
          Télécharger
        </button>
      </div>
    </div>
  );
}

function CongeCard({ c }: { c: LaravelConge }) {
  const typeLabel = getCongeTypeLabel(c.type_conge);
  const baseName = (c.fichier ?? "").split("/").pop() || `pv-conge-${c.id}.pdf`;

  return (
    <div
      data-testid={`card-conge-${c.id}`}
      className="bg-white rounded-2xl border border-orange-100 shadow-sm overflow-hidden hover:shadow-md transition-all duration-200 group"
    >
      <div className="p-5 flex flex-col gap-3">
        {/* Icon + title */}
        <div className="flex items-start gap-3">
          <div className="h-12 w-12 bg-orange-50 rounded-xl flex items-center justify-center flex-shrink-0 group-hover:bg-orange-100 transition-colors">
            <FileText className="h-6 w-6 text-orange-600" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-semibold text-gray-800 leading-tight">PV Congé</p>
            <p className="text-xs text-slate-500 mt-0.5" data-testid={`text-conge-type-${c.id}`}>
              {typeLabel}
            </p>
            <div className="flex items-center gap-1.5 mt-1">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-orange-100 text-orange-700 border border-orange-200">
                <CheckCircle2 className="h-2.5 w-2.5" /> Approuvé
              </span>
            </div>
          </div>
        </div>

        {/* Meta */}
        <div className="flex items-center gap-1.5 text-xs text-slate-400">
          <Calendar className="h-3.5 w-3.5" />
          <span>
            Du {fmtDate(c.date_debut)} au {fmtDate(c.date_fin)}
          </span>
        </div>

        {/* Separator */}
        <div className="border-t border-slate-100" />

        {/* Download button */}
        <button
          data-testid={`button-download-conge-${c.id}`}
          onClick={() => c.fichier && downloadCongeFile(c.fichier, baseName)}
          className="flex items-center justify-center gap-2 w-full py-2.5 rounded-xl bg-orange-600 text-white font-semibold text-sm hover:bg-orange-700 transition-colors shadow-sm"
        >
          <Download className="h-4 w-4" />
          Télécharger
        </button>
      </div>
    </div>
  );
}
