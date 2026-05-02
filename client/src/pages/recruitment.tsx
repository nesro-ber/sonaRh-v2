import { useState } from "react";
import { useAuth } from "@/store/use-auth";
import {
  useRecrutements,
  useCreateRecrutement,
  useFonctions,
  useStructures,
  type LaravelRecrutement,
} from "@/hooks/use-api";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, DialogFooter,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { UserPlus, Plus, User, Clock } from "lucide-react";

const bloodTypeOptions = [
  { value: 'A+', label: 'A+' },  { value: 'A-', label: 'A-' },
  { value: 'B+', label: 'B+' },  { value: 'B-', label: 'B-' },
  { value: 'AB+', label: 'AB+' }, { value: 'AB-', label: 'AB-' },
  { value: 'O+', label: 'O+' },  { value: 'O-', label: 'O-' },
];

const emptyForm = {
  nom: '',
  prenom: '',
  email: '',
  fonction_id: '',
  structure_id: '',
  date_naissance: '',
  lieu_naissance: '',
  telephone: '',
  groupe_sanguin: '',
};

export function RecruitmentPage() {
  const { role } = useAuth();
  const { data: recruitments = [], isLoading } = useRecrutements();
  const { data: fonctions = [], isLoading: loadingFonctions } = useFonctions();
  const { data: structures = [], isLoading: loadingStructures } = useStructures();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [formData, setFormData] = useState(emptyForm);
  const { mutate: submitRequest, isPending } = useCreateRecrutement();

  if (role !== 'hr' && role !== 'admin') {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <div className="text-center space-y-2">
          <h2 className="text-2xl font-bold text-slate-800">Accès Refusé</h2>
          <p className="text-slate-500">Seul le département RH peut accéder à cette page.</p>
        </div>
      </div>
    );
  }

  const canSubmit =
    !!formData.nom &&
    !!formData.prenom &&
    !!formData.email &&
    !!formData.fonction_id &&
    !!formData.structure_id;

  const handleSubmit = () => {
    if (!canSubmit) return;
    submitRequest({
      nom: formData.nom.trim(),
      prenom: formData.prenom.trim(),
      email: formData.email.trim(),
      fonction_id: Number(formData.fonction_id),
      structure_id: Number(formData.structure_id),
      date_naissance: formData.date_naissance || null,
      lieu_naissance: formData.lieu_naissance.trim() || null,
      telephone: formData.telephone.trim() || null,
      groupe_sanguin: formData.groupe_sanguin || null,
    }, {
      onSuccess: () => {
        setIsDialogOpen(false);
        setFormData(emptyForm);
      },
    });
  };

  const set = (key: keyof typeof emptyForm) => (value: string) =>
    setFormData((prev) => ({ ...prev, [key]: value }));

  // Only show "en_attente" recruitments — refused/validated are hidden.
  const pendingRecruitments = recruitments.filter(
    (r: LaravelRecrutement) => r.statut_recrutement === 'en_attente',
  );

  const fonctionLabel = (id: number) => fonctions.find(f => f.id === id)?.designation ?? '';
  const structureLabel = (id: number) => structures.find(s => s.id === id)?.designation ?? '';

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-foreground tracking-tight">Recrutement</h1>
          <p className="text-muted-foreground mt-1">
            Gestion des employés et demandes d'ajout de nouveaux agents.
          </p>
        </div>

        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button
              data-testid="button-add-agent"
              className="bg-primary hover:bg-primary/90 text-white rounded-xl shadow-lg shadow-primary/20 gap-2"
            >
              <Plus className="h-4 w-4" /> Ajouter un Agent
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[640px] rounded-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="text-2xl font-bold">Demande d'ajout d'un nouvel agent</DialogTitle>
              <DialogDescription className="text-base font-medium">
                Remplissez le formulaire ci-dessous pour soumettre une demande d'ajout d'un nouvel agent.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-5 py-4">

              {/* Prénom / Nom */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2.5">
                  <label className="text-sm font-bold uppercase tracking-wider text-slate-500">
                    Prénom <span className="text-red-500">*</span>
                  </label>
                  <Input
                    data-testid="input-prenom"
                    placeholder="Prénom"
                    className="rounded-xl h-12 border-slate-200 focus:ring-primary/20"
                    value={formData.prenom}
                    onChange={(e) => set('prenom')(e.target.value)}
                  />
                </div>
                <div className="space-y-2.5">
                  <label className="text-sm font-bold uppercase tracking-wider text-slate-500">
                    Nom <span className="text-red-500">*</span>
                  </label>
                  <Input
                    data-testid="input-nom"
                    placeholder="Nom"
                    className="rounded-xl h-12 border-slate-200 focus:ring-primary/20"
                    value={formData.nom}
                    onChange={(e) => set('nom')(e.target.value)}
                  />
                </div>
              </div>

              {/* Email */}
              <div className="space-y-2.5">
                <label className="text-sm font-bold uppercase tracking-wider text-slate-500">
                  Email <span className="text-red-500">*</span>
                </label>
                <Input
                  data-testid="input-email"
                  type="email"
                  placeholder="prenom.nom@sonatrach.dz"
                  className="rounded-xl h-12 border-slate-200 focus:ring-primary/20"
                  value={formData.email}
                  onChange={(e) => set('email')(e.target.value)}
                />
              </div>

              {/* Fonction / Structure */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2.5">
                  <label className="text-sm font-bold uppercase tracking-wider text-slate-500">
                    Fonction <span className="text-red-500">*</span>
                  </label>
                  <Select value={formData.fonction_id} onValueChange={set('fonction_id')}>
                    <SelectTrigger
                      data-testid="select-fonction"
                      className="w-full rounded-xl h-12 border-slate-200 focus:ring-primary/20"
                    >
                      <SelectValue placeholder={loadingFonctions ? "Chargement..." : "Sélectionner"} />
                    </SelectTrigger>
                    <SelectContent>
                      {fonctions.map(f => (
                        <SelectItem key={f.id} value={String(f.id)} className="font-medium">
                          {f.designation}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2.5">
                  <label className="text-sm font-bold uppercase tracking-wider text-slate-500">
                    Structure <span className="text-red-500">*</span>
                  </label>
                  <Select value={formData.structure_id} onValueChange={set('structure_id')}>
                    <SelectTrigger
                      data-testid="select-structure"
                      className="w-full rounded-xl h-12 border-slate-200 focus:ring-primary/20"
                    >
                      <SelectValue placeholder={loadingStructures ? "Chargement..." : "Sélectionner"} />
                    </SelectTrigger>
                    <SelectContent>
                      {structures.map(s => (
                        <SelectItem key={s.id} value={String(s.id)} className="font-medium">
                          {s.designation}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Date de naissance / Lieu de naissance */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2.5">
                  <label className="text-sm font-bold uppercase tracking-wider text-slate-500">Date de naissance</label>
                  <Input
                    data-testid="input-date-naissance"
                    type="date"
                    className="rounded-xl h-12 border-slate-200 focus:ring-primary/20"
                    value={formData.date_naissance}
                    onChange={(e) => set('date_naissance')(e.target.value)}
                  />
                </div>
                <div className="space-y-2.5">
                  <label className="text-sm font-bold uppercase tracking-wider text-slate-500">Lieu de naissance</label>
                  <Input
                    data-testid="input-lieu-naissance"
                    placeholder="Ex: Alger"
                    className="rounded-xl h-12 border-slate-200 focus:ring-primary/20"
                    value={formData.lieu_naissance}
                    onChange={(e) => set('lieu_naissance')(e.target.value)}
                  />
                </div>
              </div>

              {/* Téléphone / Groupe sanguin */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2.5">
                  <label className="text-sm font-bold uppercase tracking-wider text-slate-500">Téléphone</label>
                  <Input
                    data-testid="input-telephone"
                    placeholder="Ex: 0555 12 34 56"
                    className="rounded-xl h-12 border-slate-200 focus:ring-primary/20"
                    value={formData.telephone}
                    onChange={(e) => set('telephone')(e.target.value)}
                  />
                </div>
                <div className="space-y-2.5">
                  <label className="text-sm font-bold uppercase tracking-wider text-slate-500">Groupe sanguin</label>
                  <Select value={formData.groupe_sanguin} onValueChange={set('groupe_sanguin')}>
                    <SelectTrigger
                      data-testid="select-groupe-sanguin"
                      className="w-full rounded-xl h-12 border-slate-200 focus:ring-primary/20"
                    >
                      <SelectValue placeholder="Sélectionner" />
                    </SelectTrigger>
                    <SelectContent>
                      {bloodTypeOptions.map(o => (
                        <SelectItem key={o.value} value={o.value} className="font-medium">{o.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

            </div>

            <DialogFooter className="gap-2">
              <Button variant="ghost" onClick={() => setIsDialogOpen(false)} className="rounded-xl font-bold">Annuler</Button>
              <Button
                data-testid="button-submit-agent"
                onClick={handleSubmit}
                disabled={isPending || !canSubmit}
                className="bg-primary hover:bg-primary/90 text-white rounded-xl font-bold px-8"
              >
                {isPending ? "En cours..." : "Soumettre la demande"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <Card className="border-none enterprise-shadow rounded-2xl">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <UserPlus className="h-5 w-5 text-primary" />
            Nouveaux recrutés
            {pendingRecruitments.length > 0 && (
              <Badge className="ml-1 bg-amber-100 text-amber-700 border-amber-200 rounded-full text-xs px-2">
                {pendingRecruitments.length} en attente
              </Badge>
            )}
          </CardTitle>
          <CardDescription>Demandes soumises en attente de validation par l'administrateur</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {isLoading ? (
              <div className="text-center py-12 text-muted-foreground">Chargement...</div>
            ) : pendingRecruitments.length === 0 ? (
              <div className="text-center py-12">
                <UserPlus className="h-12 w-12 mx-auto mb-4 text-slate-200" />
                <p className="text-muted-foreground">Aucune demande en attente</p>
              </div>
            ) : (
              pendingRecruitments.map((r) => {
                const fonction = r.fonction?.designation ?? fonctionLabel(r.fonction_id);
                const structure = r.structure?.designation ?? structureLabel(r.structure_id);
                return (
                  <div
                    key={r.id}
                    className="flex items-start gap-4 p-4 border border-slate-200 rounded-xl bg-white hover:shadow-sm transition-shadow"
                    data-testid={`row-pending-recruit-${r.id}`}
                  >
                    <div className="h-10 w-10 rounded-full bg-amber-50 flex items-center justify-center flex-shrink-0">
                      <User className="h-5 w-5 text-amber-500" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-semibold text-slate-900" data-testid={`text-recruit-name-${r.id}`}>
                            {r.prenom} {r.nom}
                          </p>
                          <div className="flex items-center gap-3 mt-0.5 text-sm text-slate-500 flex-wrap">
                            {fonction && <span>{fonction}</span>}
                            {structure && <span>· {structure}</span>}
                          </div>
                          <p className="text-xs text-slate-400 mt-1">{r.email}</p>
                        </div>
                        <div className="flex items-center gap-1.5 text-xs text-amber-600 bg-amber-50 px-2.5 py-1 rounded-lg flex-shrink-0">
                          <Clock className="h-3.5 w-3.5" />
                          En attente
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
