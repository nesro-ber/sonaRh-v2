import { useAuth } from "@/store/use-auth";
import {
  useUsers,
  useCreateUser,
  useUpdateUser,
  useDeleteUser,
  useStructures,
  useDepartements,
  useFonctions,
  DIRECTIONS,
  directionForStructure,
  type DirectionId,
} from "@/hooks/use-api";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { UserCog, Briefcase, Plus, Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useEffect, useRef, useState } from "react";
import type { User, InsertUser } from "@shared/schema";

export function UsersPage() {
  const { role } = useAuth();
  const { data: users, isLoading } = useUsers();
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [editUser, setEditUser] = useState<User | null>(null);
  const [deleteUser, setDeleteUser] = useState<User | null>(null);
  const { mutate: doDelete, isPending: isDeleting } = useDeleteUser();

  if (role !== 'admin') {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <div className="text-center space-y-2">
          <h2 className="text-2xl font-bold text-slate-800">Accès Refusé</h2>
          <p className="text-slate-500">Seul l'administrateur peut accéder à cette page.</p>
        </div>
      </div>
    );
  }

  const mockUsers: User[] = [
    { id: 1, username: 'a.benali', password: '***', role: 'agent', fullName: 'Ahmed Benali', department: 'Département IT' },
    { id: 2, username: 'k.safir', password: '***', role: 'manager', fullName: 'Karim Safir', department: 'Département IT' },
    { id: 3, username: 's.djeffal', password: '***', role: 'hr', fullName: 'Samira Djeffal', department: 'Ressources Humaines' },
  ];

  const displayUsers = users?.length ? users : mockUsers;

  const handleConfirmDelete = () => {
    if (!deleteUser) return;
    doDelete(deleteUser.id, { onSuccess: () => setDeleteUser(null) });
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-3xl font-bold text-foreground tracking-tight">Gestion des Employés</h1>
          <p className="text-muted-foreground mt-1">
            Annuaire du personnel et gestion des accès au portail.
          </p>
        </div>
        <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
          <DialogTrigger asChild>
            <Button className="rounded-xl bg-primary text-white" data-testid="button-add-employee">
              <Plus className="h-4 w-4 mr-2" /> Ajouter un Employé
            </Button>
          </DialogTrigger>
          <DialogContent className="rounded-2xl max-w-2xl">
            <EmployeeForm onSuccess={() => setIsAddOpen(false)} />
          </DialogContent>
        </Dialog>
      </div>

      <Card className="enterprise-shadow border-none rounded-2xl">
        <CardHeader>
          <CardTitle>Liste des Utilisateurs</CardTitle>
          <CardDescription>Employés enregistrés dans le système</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="rounded-xl border overflow-hidden">
            <div className="grid grid-cols-12 bg-slate-50 p-4 border-b text-sm font-semibold text-slate-600">
              <div className="col-span-4">Employé</div>
              <div className="col-span-3">Département</div>
              <div className="col-span-2">Nom d'utilisateur</div>
              <div className="col-span-2">Rôle</div>
              <div className="col-span-1 text-right">Actions</div>
            </div>
            <div className="divide-y">
              {displayUsers.map(u => (
                <div key={u.id} className="grid grid-cols-12 p-4 items-center bg-white hover:bg-slate-50 transition-colors" data-testid={`row-user-${u.id}`}>
                  <div className="col-span-4 flex items-center gap-3">
                    <div className="h-10 w-10 rounded-full bg-gradient-to-br from-slate-200 to-slate-300 flex items-center justify-center font-bold text-slate-600">
                      {u.fullName.charAt(0)}
                    </div>
                    <span className="font-medium text-slate-900">{u.fullName}</span>
                  </div>
                  <div className="col-span-3 flex items-center gap-2 text-sm text-slate-600">
                    <Briefcase className="h-4 w-4 text-slate-400" /> {u.department || 'N/A'}
                  </div>
                  <div className="col-span-2 flex items-center gap-2 text-sm text-slate-600">
                    <UserCog className="h-4 w-4 text-slate-400" /> {u.username}
                  </div>
                  <div className="col-span-2">
                    <Badge variant="secondary" className="capitalize rounded-lg bg-slate-100 text-slate-700">
                      {u.role}
                    </Badge>
                  </div>
                  <div className="col-span-1 flex items-center justify-end gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-slate-500 hover:text-primary hover:bg-primary/10"
                      onClick={() => setEditUser(u)}
                      data-testid={`button-edit-user-${u.id}`}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-slate-500 hover:text-red-600 hover:bg-red-50"
                      onClick={() => setDeleteUser(u)}
                      data-testid={`button-delete-user-${u.id}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Edit Dialog */}
      <Dialog open={!!editUser} onOpenChange={(open) => { if (!open) setEditUser(null); }}>
        <DialogContent className="rounded-2xl max-w-2xl">
          {editUser && (
            <EmployeeForm
              user={editUser}
              onSuccess={() => setEditUser(null)}
            />
          )}
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={!!deleteUser} onOpenChange={(open) => { if (!open) setDeleteUser(null); }}>
        <DialogContent className="rounded-2xl max-w-sm">
          <DialogHeader>
            <DialogTitle>Confirmer la suppression</DialogTitle>
            <DialogDescription>
              Êtes-vous sûr de vouloir supprimer <span className="font-semibold">{deleteUser?.fullName}</span> ? Cette action est irréversible.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button variant="ghost" onClick={() => setDeleteUser(null)} data-testid="button-cancel-delete">Annuler</Button>
            <Button
              variant="destructive"
              onClick={handleConfirmDelete}
              disabled={isDeleting}
              data-testid="button-confirm-delete"
              className="rounded-xl"
            >
              {isDeleting ? "Suppression..." : "Supprimer"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

type ExtendedForm = Partial<InsertUser> & {
  sexe?: string;
  birthDate?: string;
  lieuNaissance?: string;
  telephone?: string;
  adresse?: string;
  fonctionId?: string;   // kept as string for the <Select> binding
  structureId?: string;  // kept as string for the <Select> binding
};

function EmployeeForm({ user, onSuccess }: { user?: User; onSuccess: () => void }) {
  // The mapped Laravel user carries extra fields that aren't on the Drizzle User type;
  // grab them via a loose cast so the form can pre-fill them on edit.
  const u = user as (User & {
    sexe?: string | null;
    birthDate?: string | null;
    lieuNaissance?: string | null;
    telephone?: string | null;
    adresse?: string | null;
    fonctionId?: number | null;
    structureId?: number | null;
  }) | undefined;

  const [formData, setFormData] = useState<ExtendedForm>({
    username: u?.username || '',
    password: '',
    role: u?.role || 'agent',
    email: u?.email || '',
    firstName: u?.firstName || '',
    lastName: u?.lastName || '',
    hireDate: u?.hireDate || '',
    familialStatus: u?.familialStatus || '',
    bloodType: u?.bloodType || '',
    sexe: u?.sexe || '',
    birthDate: u?.birthDate || '',
    lieuNaissance: u?.lieuNaissance || '',
    telephone: u?.telephone || '',
    adresse: u?.adresse || '',
    fonctionId: u?.fonctionId != null ? String(u.fonctionId) : '',
    structureId: u?.structureId != null ? String(u.structureId) : '',
  });

  // Live org data from Laravel: /api/structures and /api/fonctions.
  const { data: structures = [], isLoading: structuresLoading } = useStructures();
  const { data: departements = [] } = useDepartements();
  const { data: fonctions = [] } = useFonctions();

  // Direction is a frontend grouping derived from the user's stored structure.
  // It filters the Département dropdown. The Fonction dropdown is independent
  // because /api/fonctions does not carry direction info.
  const [direction, setDirection] = useState<DirectionId | ''>('');
  const directionHydrated = useRef(false);
  useEffect(() => {
    if (directionHydrated.current || structuresLoading) return;
    directionHydrated.current = true;
    if (u?.structureId) {
      setDirection(directionForStructure(u.structureId, structures) ?? '');
    }
  }, [structuresLoading, structures, u?.structureId]);

  const filteredDepartements = direction
    ? departements.filter(d => d.direction === direction)
    : [];

  const { mutate: create, isPending: isCreating } = useCreateUser();
  const { mutate: update, isPending: isUpdating } = useUpdateUser();
  const isPending = isCreating || isUpdating;
  const isEdit = !!user;

  const handleChange = (field: keyof ExtendedForm, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  // Changing Direction clears Département + Fonction since their option lists change.
  const handleDirectionChange = (val: string) => {
    setDirection((val as DirectionId) || '');
    setFormData(prev => ({ ...prev, structureId: '', fonctionId: '' }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // username is the email on the backend, so mirror it before submitting
    const payload: ExtendedForm = {
      ...formData,
      username: formData.email || formData.username,
      fullName: `${formData.firstName ?? ''} ${formData.lastName ?? ''}`.trim(),
    };
    if (isEdit) {
      const { password, ...rest } = payload;
      const finalPayload = password ? payload : rest;
      update({ id: user.id, data: finalPayload as Partial<InsertUser> }, { onSuccess });
    } else {
      if (payload.email && payload.password && payload.firstName && payload.lastName) {
        create(payload as InsertUser, { onSuccess });
      }
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <DialogHeader>
        <DialogTitle>{isEdit ? "Modifier l'Employé" : "Ajouter un Nouvel Employé"}</DialogTitle>
      </DialogHeader>
      <div className="space-y-4 py-4 max-h-[60vh] overflow-y-auto">
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="text-sm font-medium">Nom d'utilisateur (email) *</label>
            <Input
              required
              type="email"
              value={formData.email || ''}
              onChange={e => handleChange('email', e.target.value)}
              className="rounded-xl"
              placeholder="ahmed@sonatrach.dz"
              data-testid="input-email"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">{isEdit ? "Nouveau mot de passe (laisser vide pour ne pas changer)" : "Mot de passe *"}</label>
            <Input
              required={!isEdit}
              type="password"
              value={formData.password || ''}
              onChange={e => handleChange('password', e.target.value)}
              className="rounded-xl"
              placeholder="••••••••"
              data-testid="input-password"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Prénom *</label>
            <Input
              required
              value={formData.firstName || ''}
              onChange={e => handleChange('firstName', e.target.value)}
              className="rounded-xl"
              placeholder="Ahmed"
              data-testid="input-firstName"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Nom *</label>
            <Input
              required
              value={formData.lastName || ''}
              onChange={e => handleChange('lastName', e.target.value)}
              className="rounded-xl"
              placeholder="Benali"
              data-testid="input-lastName"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Rôle</label>
            <Select value={formData.role || 'agent'} onValueChange={(val) => handleChange('role', val)}>
              <SelectTrigger className="rounded-xl" data-testid="select-role">
                <SelectValue placeholder="Sélectionner un rôle" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="agent">Agent</SelectItem>
                <SelectItem value="manager">Responsable</SelectItem>
                <SelectItem value="hr">RH</SelectItem>
                <SelectItem value="admin">Admin</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Direction</label>
            <Select
              value={direction || ''}
              onValueChange={handleDirectionChange}
            >
              <SelectTrigger className="rounded-xl" data-testid="select-direction">
                <SelectValue placeholder="Sélectionner une direction..." />
              </SelectTrigger>
              <SelectContent>
                {DIRECTIONS.map(d => (
                  <SelectItem key={d.id} value={d.id}>{d.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Département</label>
            <Select
              value={formData.structureId || ''}
              onValueChange={(val) => handleChange('structureId', val)}
              disabled={!direction}
            >
              <SelectTrigger className="rounded-xl" data-testid="select-departement">
                <SelectValue placeholder={direction ? "Sélectionner un département..." : "Choisir une direction d'abord"} />
              </SelectTrigger>
              <SelectContent>
                {filteredDepartements.map(d => (
                  <SelectItem key={d.id} value={String(d.id)}>{d.designation}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Fonction</label>
            <Select
              value={formData.fonctionId || ''}
              onValueChange={(val) => handleChange('fonctionId', val)}
            >
              <SelectTrigger className="rounded-xl" data-testid="select-fonction">
                <SelectValue placeholder="Sélectionner une fonction..." />
              </SelectTrigger>
              <SelectContent>
                {[...fonctions]
                  .sort((a, b) => a.designation.localeCompare(b.designation))
                  .map(f => (
                    <SelectItem key={f.id} value={String(f.id)}>{f.designation}</SelectItem>
                  ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Téléphone</label>
            <Input
              value={formData.telephone || ''}
              onChange={e => handleChange('telephone', e.target.value)}
              className="rounded-xl"
              placeholder="0555 12 34 56"
              data-testid="input-telephone"
            />
          </div>
          <div className="space-y-2 col-span-2">
            <label className="text-sm font-medium">Adresse</label>
            <Input
              value={formData.adresse || ''}
              onChange={e => handleChange('adresse', e.target.value)}
              className="rounded-xl"
              placeholder="Cité 1er Novembre, Alger"
              data-testid="input-adresse"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Date d'embauche</label>
            <Input
              type="date"
              value={formData.hireDate || ''}
              onChange={e => handleChange('hireDate', e.target.value)}
              className="rounded-xl"
              data-testid="input-hireDate"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Date de naissance</label>
            <Input
              type="date"
              value={formData.birthDate || ''}
              onChange={e => handleChange('birthDate', e.target.value)}
              className="rounded-xl"
              data-testid="input-birthDate"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Lieu de naissance</label>
            <Input
              value={formData.lieuNaissance || ''}
              onChange={e => handleChange('lieuNaissance', e.target.value)}
              className="rounded-xl"
              placeholder="Alger"
              data-testid="input-lieuNaissance"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Sexe</label>
            <Select value={formData.sexe || ''} onValueChange={(val) => handleChange('sexe', val)}>
              <SelectTrigger className="rounded-xl" data-testid="select-sexe">
                <SelectValue placeholder="Sélectionner..." />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="masculin">Masculin</SelectItem>
                <SelectItem value="feminin">Féminin</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Statut Familial</label>
            <Select value={formData.familialStatus || ''} onValueChange={(val) => handleChange('familialStatus', val)}>
              <SelectTrigger className="rounded-xl" data-testid="select-familialStatus">
                <SelectValue placeholder="Sélectionner..." />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="celibataire">Célibataire</SelectItem>
                <SelectItem value="marie">Marié(e)</SelectItem>
                <SelectItem value="divorce">Divorcé(e)</SelectItem>
                <SelectItem value="veuf">Veuf/Veuve</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Groupe Sanguin</label>
            <Select value={formData.bloodType || ''} onValueChange={(val) => handleChange('bloodType', val)}>
              <SelectTrigger className="rounded-xl" data-testid="select-bloodType">
                <SelectValue placeholder="Sélectionner..." />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="O+">O+</SelectItem>
                <SelectItem value="O-">O-</SelectItem>
                <SelectItem value="A+">A+</SelectItem>
                <SelectItem value="A-">A-</SelectItem>
                <SelectItem value="B+">B+</SelectItem>
                <SelectItem value="B-">B-</SelectItem>
                <SelectItem value="AB+">AB+</SelectItem>
                <SelectItem value="AB-">AB-</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>
      <DialogFooter>
        <Button type="button" variant="ghost" onClick={onSuccess}>Annuler</Button>
        <Button type="submit" disabled={isPending} className="bg-primary rounded-xl" data-testid="button-submit-employee">
          {isPending ? "En cours..." : isEdit ? "Enregistrer les modifications" : "Créer l'Employé"}
        </Button>
      </DialogFooter>
    </form>
  );
}
