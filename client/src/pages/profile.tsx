import { useState } from "react";
import { useAuth } from "@/store/use-auth";
import { useCreateProfileCorrection, useUserProfile, useStructures, directionForStructure, directionLabel } from "@/hooks/use-api";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { User, Mail, Calendar, Heart, Droplet, Building2, Edit2, MapPin, Phone, Briefcase } from "lucide-react";

const correctionFields = [
  { value: 'nom',                label: 'Nom' },
  { value: 'prenom',             label: 'Prénom' },
  { value: 'email',              label: 'Email' },
  { value: 'date_embauche',      label: "Date d'embauche" },
  { value: 'date_naissance',     label: 'Date de naissance' },
  { value: 'sexe',               label: 'Sexe' },
  { value: 'situation_familiale',label: 'Situation familiale' },
  { value: 'groupe_sanguin',     label: 'Groupe sanguin' },
];

function fmt(val: string | null | undefined): string {
  return val?.trim() || '—';
}

function fmtDate(val: string | null | undefined): string {
  if (!val) return '—';
  try { return new Date(val).toLocaleDateString('fr-FR'); } catch { return val; }
}

function InfoRow({ icon: Icon, label, value }: { icon: React.ElementType; label: string; value: string }) {
  return (
    <div className="flex items-start gap-3">
      <Icon className="h-5 w-5 text-slate-400 mt-1 flex-shrink-0" />
      <div>
        <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">{label}</p>
        <p className="text-lg font-semibold text-slate-900">{value}</p>
      </div>
    </div>
  );
}

export function ProfilePage() {
  const { user } = useAuth();
  const [correctionOpen, setCorrectionOpen] = useState(false);
  const [selectedField, setSelectedField] = useState('');
  const [newValue, setNewValue] = useState('');
  const { mutate: submitCorrection, isPending } = useCreateProfileCorrection();

  const { data: liveProfile, isLoading } = useUserProfile(user.id > 0 ? user.id : null);
  const { data: structures } = useStructures();

  const p = liveProfile ?? user.laravelUser;

  const info = {
    nom:                fmt(p?.nom),
    prenom:             fmt(p?.prenom),
    email:              p?.email || fmt(user.email),
    date_embauche:      fmtDate(p?.date_embauche),
    date_naissance:     fmtDate(p?.date_naissance),
    lieu_naissance:     fmt(p?.lieu_naissance),
    sexe:               fmt(p?.sexe),
    situation_familiale:fmt(p?.situation_familiale),
    groupe_sanguin:     fmt(p?.groupe_sanguin),
    telephone:          fmt(p?.telephone),
    adresse:            fmt(p?.adresse),
    departement:        p?.structure?.designation ? fmt(p.structure.designation) : '—',
    fonction:           p?.fonction?.designation ? fmt(p.fonction.designation) : '—',
    direction:          (() => {
      const dir = directionForStructure(p?.structure_id ?? p?.structure?.id ?? null, structures);
      return dir ? directionLabel(dir) : '—';
    })(),
  };

  const fieldCurrentValues: Record<string, string> = {
    nom:                info.nom,
    prenom:             info.prenom,
    email:              info.email,
    date_embauche:      info.date_embauche,
    date_naissance:     info.date_naissance,
    sexe:               info.sexe,
    situation_familiale:info.situation_familiale,
    groupe_sanguin:     info.groupe_sanguin,
  };

  const handleCorrectionSubmit = () => {
    if (selectedField && newValue) {
      submitCorrection({
        userId: user.id,
        fieldName: selectedField,
        currentValue: fieldCurrentValues[selectedField] || '',
        newValue,
        status: 'submitted',
        reason: null,
      }, {
        onSuccess: () => {
          setCorrectionOpen(false);
          setSelectedField('');
          setNewValue('');
        }
      });
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div>
        <h1 className="text-3xl font-bold text-foreground tracking-tight">Mon Profil</h1>
        <p className="text-muted-foreground mt-1">Consultez et gérez vos informations personnelles.</p>
      </div>

      <Card className="border-slate-200 rounded-2xl">
        <CardHeader>
          <CardTitle className="text-2xl">Informations Personnelles</CardTitle>
          <CardDescription>Vos détails professionnels</CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="grid md:grid-cols-2 gap-6">
              {Array.from({ length: 10 }).map((_, i) => (
                <Skeleton key={i} className="h-12 rounded-xl" />
              ))}
            </div>
          ) : (
            <div className="grid md:grid-cols-2 gap-6">
              <InfoRow icon={User}      label="Prénom"             value={info.prenom} />
              <InfoRow icon={User}      label="Nom"                value={info.nom} />
              <InfoRow icon={Mail}      label="Email"              value={info.email} />
              <InfoRow icon={Phone}     label="Téléphone"          value={info.telephone} />
              <InfoRow icon={Calendar}  label="Date d'embauche"    value={info.date_embauche} />
              <InfoRow icon={Calendar}  label="Date de naissance"  value={info.date_naissance} />
              <InfoRow icon={MapPin}    label="Lieu de naissance"  value={info.lieu_naissance} />
              <InfoRow icon={MapPin}    label="Adresse"            value={info.adresse} />
              <InfoRow icon={User}      label="Sexe"               value={info.sexe} />
              <InfoRow icon={Heart}     label="Situation familiale" value={info.situation_familiale} />
              <InfoRow icon={Droplet}   label="Groupe sanguin"     value={info.groupe_sanguin} />
              <InfoRow icon={Building2} label="Direction"          value={info.direction} />
              <InfoRow icon={Building2} label="Département"        value={info.departement} />
              <InfoRow icon={Briefcase} label="Fonction"           value={info.fonction} />
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="border-slate-200 rounded-2xl">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Edit2 className="h-5 w-5" /> Correction d'informations
          </CardTitle>
          <CardDescription>Demander une correction de vos informations</CardDescription>
        </CardHeader>
        <CardContent>
          <Dialog open={correctionOpen} onOpenChange={setCorrectionOpen}>
            <DialogTrigger asChild>
              <Button
                data-testid="button-correction-open"
                className="w-full bg-primary hover:bg-primary/90 text-white rounded-xl font-semibold"
              >
                <Edit2 className="h-4 w-4 mr-2" /> Faire une demande
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[500px] rounded-2xl">
              <DialogHeader>
                <DialogTitle>Demande de Correction</DialogTitle>
                <DialogDescription>
                  Sélectionnez le champ à corriger et entrez la nouvelle valeur.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-5 py-4">
                <div className="space-y-2.5">
                  <label className="text-sm font-bold uppercase tracking-wider text-slate-500">Champ à corriger</label>
                  <Select value={selectedField} onValueChange={setSelectedField}>
                    <SelectTrigger
                      data-testid="select-correction-field"
                      className="w-full rounded-xl h-12 border-slate-200 focus:ring-primary/20"
                    >
                      <SelectValue placeholder="Sélectionnez un champ" />
                    </SelectTrigger>
                    <SelectContent>
                      {correctionFields.map(field => (
                        <SelectItem key={field.value} value={field.value} className="font-medium">
                          {field.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2.5">
                  <label className="text-sm font-bold uppercase tracking-wider text-slate-500">Nouvelle valeur</label>
                  <Textarea
                    data-testid="textarea-correction-value"
                    placeholder="Entrez la nouvelle valeur..."
                    className="min-h-[100px] rounded-xl resize-none border-slate-200 focus:ring-primary/20 p-4 font-medium"
                    value={newValue}
                    onChange={(e) => setNewValue(e.target.value)}
                  />
                </div>
              </div>
              <DialogFooter>
                <Button variant="ghost" onClick={() => setCorrectionOpen(false)} className="rounded-xl">Annuler</Button>
                <Button
                  data-testid="button-correction-submit"
                  onClick={handleCorrectionSubmit}
                  disabled={isPending || !selectedField || !newValue}
                  className="bg-primary hover:bg-primary/90 text-white rounded-xl font-semibold"
                >
                  {isPending ? "En cours..." : "Soumettre"}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </CardContent>
      </Card>
    </div>
  );
}
