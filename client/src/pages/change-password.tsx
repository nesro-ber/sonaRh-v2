import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { motion } from "framer-motion";
import { Loader2, Lock, Eye, EyeOff, KeyRound, LogOut } from "lucide-react";

import { useChangePasswordFirstTime } from "@/hooks/use-auth";
import { useAuth } from "@/store/use-auth";
import { Button } from "@/components/ui/button";
import {
  Form, FormControl, FormField, FormItem, FormLabel, FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";

import sonatrachLogo from "@assets/Sonatrach_(1)_1772795537787.png";

const schema = z
  .object({
    password: z.string().min(6, "Le mot de passe doit contenir au moins 6 caractères."),
    password_confirmation: z.string().min(6, "Veuillez confirmer le mot de passe."),
  })
  .refine((d) => d.password === d.password_confirmation, {
    message: "Les mots de passe ne correspondent pas.",
    path: ["password_confirmation"],
  });

type FormValues = z.infer<typeof schema>;

export default function ChangePasswordPage() {
  const { mutate: changePassword, isPending } = useChangePasswordFirstTime();
  const { logout } = useAuth();
  const [showPwd, setShowPwd] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { password: "", password_confirmation: "" },
  });

  const onSubmit = (values: FormValues) => {
    changePassword(values);
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-gradient-to-br from-orange-50 via-white to-orange-50/50 p-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="w-full max-w-md"
      >
        <div className="bg-white rounded-3xl shadow-xl shadow-orange-100/40 border border-orange-100/60 p-8 sm:p-10 space-y-6">
          <div className="flex flex-col items-center text-center space-y-3">
            <img src={sonatrachLogo} alt="Sonatrach" className="h-14" />
            <div className="h-12 w-12 rounded-2xl bg-orange-50 flex items-center justify-center">
              <KeyRound className="h-6 w-6 text-[#FF6600]" />
            </div>
            <h1 className="text-2xl font-bold text-zinc-900">Changement de mot de passe</h1>
            <p className="text-sm text-zinc-500 leading-relaxed">
              Pour des raisons de sécurité, vous devez définir un nouveau mot de passe avant d'accéder à votre espace.
            </p>
          </div>

          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Nouveau mot de passe
                    </FormLabel>
                    <FormControl>
                      <div className="relative">
                        <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                        <Input
                          {...field}
                          type={showPwd ? "text" : "password"}
                          placeholder="Au moins 6 caractères"
                          autoComplete="new-password"
                          className="pl-10 pr-10 h-12 rounded-xl border-slate-200 focus:ring-orange-200 focus:border-[#FF6600]"
                          data-testid="input-new-password"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPwd((s) => !s)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                          tabIndex={-1}
                          aria-label={showPwd ? "Masquer le mot de passe" : "Afficher le mot de passe"}
                        >
                          {showPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="password_confirmation"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Confirmer le mot de passe
                    </FormLabel>
                    <FormControl>
                      <div className="relative">
                        <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                        <Input
                          {...field}
                          type={showConfirm ? "text" : "password"}
                          placeholder="Retapez le mot de passe"
                          autoComplete="new-password"
                          className="pl-10 pr-10 h-12 rounded-xl border-slate-200 focus:ring-orange-200 focus:border-[#FF6600]"
                          data-testid="input-confirm-password"
                        />
                        <button
                          type="button"
                          onClick={() => setShowConfirm((s) => !s)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                          tabIndex={-1}
                          aria-label={showConfirm ? "Masquer le mot de passe" : "Afficher le mot de passe"}
                        >
                          {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <Button
                type="submit"
                disabled={isPending}
                className="w-full h-12 rounded-xl bg-[#FF6600] hover:bg-[#e85d00] text-white font-bold gap-2 shadow-lg shadow-orange-200"
                data-testid="button-submit-change-password"
              >
                {isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Mise à jour...
                  </>
                ) : (
                  "Confirmer le nouveau mot de passe"
                )}
              </Button>
            </form>
          </Form>

          <div className="pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={logout}
              className="w-full flex items-center justify-center gap-1.5 text-xs font-medium text-slate-400 hover:text-slate-600 transition-colors"
              data-testid="button-logout-from-change-password"
            >
              <LogOut className="h-3.5 w-3.5" />
              Se déconnecter
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
