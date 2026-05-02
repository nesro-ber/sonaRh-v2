import { useAuth } from "@/store/use-auth";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Palmtree, Clock, Calendar, RotateCcw, Info } from "lucide-react";
import { useConges, useMyDemandes } from "@/hooks/use-api";
import { motion } from "framer-motion";
import { format, differenceInCalendarDays, parseISO } from "date-fns";
import { fr } from "date-fns/locale";
import { Badge } from "@/components/ui/badge";

const typeCongeLabel: Record<string, string> = {
  annuel: "Congé annuel",
  maladie: "Congé maladie",
  maternite: "Congé maternité",
  paternite: "Congé paternité",
  exceptionnel: "Congé exceptionnel",
  sans_solde: "Sans solde",
};

const stepLabel: Record<string, string> = {
  a_responsable: "En attente du responsable",
  a_rh: "En attente RH",
  a_admin: "En attente Admin",
  termine: "Terminé",
};

export function LeavesPage() {
  const { user } = useAuth();
  const { data: conges = [], isLoading } = useConges();
  const { data: demandes = [] } = useMyDemandes();

  const myConges = conges.filter(c => c.user_id === user.id);

  // Take fresh soldes from the most recent /api/conges entry of the current user.
  // Fallback to the auth-cached LaravelUser if the agent has no conge yet.
  const latestMine = myConges
    .slice()
    .sort((a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime())[0];

  const soldeAnnuel =
    latestMine?.user?.solde_conge_annuel ?? user.laravelUser?.solde_conge_annuel ?? 0;
  const soldeRecuperation =
    latestMine?.user?.solde_recuperation ?? user.laravelUser?.solde_recuperation ?? 0;

  const pendingLeaveDemandes = demandes.filter(
    d => d.user_id === user.id
      && d.type_demande === 'conge'
      && d.statut_demande === 'en_attente'
  );

  const container = {
    hidden: { opacity: 0 },
    show: { opacity: 1, transition: { staggerChildren: 0.1 } }
  };

  const item = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0 }
  };

  function getStatusBadge(statut: string, step: string) {
    if (statut === 'approuvee') {
      return (
        <Badge className="rounded-full px-3 bg-green-100 text-green-700 hover:bg-green-100">
          Approuvée
        </Badge>
      );
    }
    if (statut === 'rejetee') {
      return (
        <Badge variant="destructive" className="rounded-full px-3">
          Refusée
        </Badge>
      );
    }
    return (
      <Badge className="rounded-full px-3 bg-orange-100 text-orange-700 hover:bg-orange-100">
        {stepLabel[step] ?? "En attente"}
      </Badge>
    );
  }

  return (
    <div className="space-y-8 pb-8">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold text-foreground">Gestion des Congés</h1>
        <p className="text-muted-foreground text-lg">Consultez votre solde et l'historique de vos absences.</p>
      </div>

      <motion.div
        variants={container}
        initial="hidden"
        animate="show"
        className="grid gap-6 md:grid-cols-3"
      >
        <motion.div variants={item}>
          <Card className="enterprise-shadow rounded-2xl border-none">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Solde Congé Annuel</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold" data-testid="text-solde-annuel">
                {soldeAnnuel} Jours
              </div>
              <p className="text-xs text-muted-foreground">Disponible</p>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div variants={item}>
          <Card className="enterprise-shadow rounded-2xl border-none">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Solde Récupération</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold" data-testid="text-solde-recuperation">
                {soldeRecuperation} Jours
              </div>
              <p className="text-xs text-muted-foreground">Disponible</p>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div variants={item}>
          <Card className="enterprise-shadow rounded-2xl border-none">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Demandes congés</CardTitle>
            </CardHeader>
            <CardContent>
              {pendingLeaveDemandes.length > 0 ? (
                <>
                  <div className="text-3xl font-bold" data-testid="text-pending-count">
                    {pendingLeaveDemandes.length}
                  </div>
                  <p className="text-xs text-muted-foreground">En cours</p>
                </>
              ) : (
                <>
                  <div className="text-3xl font-bold text-slate-400" data-testid="text-pending-count">Aucune</div>
                  <p className="text-xs text-muted-foreground">Pas de demande en attente</p>
                </>
              )}
            </CardContent>
          </Card>
        </motion.div>
      </motion.div>

      <Card className="enterprise-shadow rounded-2xl border-none">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5 text-primary" />
            Historique des Congés
          </CardTitle>
          <CardDescription>Liste de vos demandes de congés passées et actuelles</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="relative overflow-x-auto">
            <table className="w-full text-sm text-left text-slate-500">
              <thead className="text-xs text-slate-700 uppercase bg-slate-50 rounded-lg">
                <tr>
                  <th className="px-6 py-4 font-semibold">Type</th>
                  <th className="px-6 py-4 font-semibold">Date début</th>
                  <th className="px-6 py-4 font-semibold">Date fin</th>
                  <th className="px-6 py-4 font-semibold">Durée</th>
                  <th className="px-6 py-4 font-semibold">Statut</th>
                  <th className="px-6 py-4 font-semibold">Commentaire</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {isLoading ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-10 text-center text-slate-400">
                      Chargement...
                    </td>
                  </tr>
                ) : myConges.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-10 text-center">
                      <div className="flex flex-col items-center gap-2">
                        <Info className="h-8 w-8 text-slate-200" />
                        <p className="text-slate-400">Aucun historique de congés trouvé</p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  myConges.map((conge) => {
                    const debut = parseISO(conge.date_debut);
                    const fin = parseISO(conge.date_fin);
                    const duree = differenceInCalendarDays(fin, debut) + 1;
                    const statut = conge.demande?.statut_demande ?? 'en_attente';
                    const step = conge.demande?.current_step ?? '';
                    const commentaire = conge.demande?.commentaire_traitement ?? conge.commentaire ?? '';

                    return (
                      <tr key={conge.id} className="bg-white hover:bg-slate-50 transition-colors" data-testid={`row-conge-${conge.id}`}>
                        <td className="px-6 py-4 font-medium text-slate-900">
                          {typeCongeLabel[conge.type_conge] ?? conge.type_conge}
                        </td>
                        <td className="px-6 py-4">
                          {format(debut, 'dd MMM yyyy', { locale: fr })}
                        </td>
                        <td className="px-6 py-4">
                          {format(fin, 'dd MMM yyyy', { locale: fr })}
                        </td>
                        <td className="px-6 py-4">
                          {duree} jour{duree > 1 ? 's' : ''}
                        </td>
                        <td className="px-6 py-4">
                          {getStatusBadge(statut, step)}
                        </td>
                        <td className="px-6 py-4 text-sm text-slate-600 italic">
                          {commentaire || '—'}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
