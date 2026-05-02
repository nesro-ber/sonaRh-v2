import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { motion } from "framer-motion";
import { Loader2, Mail, Lock, ChevronRight } from "lucide-react";

import { useLogin } from "@/hooks/use-auth";
import { api } from "@shared/routes";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { FAKE_USERS } from "@/store/use-auth";

import sonatrachLogo from "@assets/Sonatrach_(1)_1772795537787.png";

type LoginFormValues = z.infer<typeof api.auth.login.input>;

export default function LoginPage() {
  const { mutate: login, isPending } = useLogin();
  const [isFocused, setIsFocused] = useState<string | null>(null);

  const form = useForm<LoginFormValues>({
    resolver: zodResolver(api.auth.login.input),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const onSubmit = (data: LoginFormValues) => {
    login(data);
  };

  return (
    <div className="flex min-h-screen w-full bg-white font-sans overflow-hidden">

      {/* LEFT PANEL - 60% Corporate Presentation */}
      <div className="hidden lg:flex lg:w-[60%] relative flex-col justify-between bg-white p-12 xl:p-20 overflow-hidden border-r border-[#A0A0A0]/10">

        {/* Subtle Background Pattern */}
        <div className="absolute inset-0 z-0 opacity-[0.03] pointer-events-none flex items-center justify-center">
          <svg width="600" height="600" viewBox="0 0 200 200" fill="none" xmlns="http://www.w3.org/2000/svg" className="text-[#FF6600]">
            <path d="M40 60 L160 60 L160 140 L40 140 Z" stroke="currentColor" strokeWidth="2" />
            <path d="M60 80 L140 80 L140 120 L60 120 Z" fill="currentColor" />
          </svg>
        </div>

        {/* Soft Orange Glows */}
        <div className="absolute -top-24 -left-24 w-96 h-96 bg-[#FF6600]/5 rounded-full blur-[100px] z-0 pointer-events-none" />
        <div className="absolute -bottom-24 -right-24 w-96 h-96 bg-[#FF6600]/5 rounded-full blur-[100px] z-0 pointer-events-none" />

        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6 }}
          className="relative z-10"
        >
          <img
            src={sonatrachLogo}
            alt="Sonatrach Logo"
            className="h-20 mb-12 drop-shadow-sm transition-transform hover:scale-105 duration-300 cursor-pointer"
          />
        </motion.div>

        <div className="relative z-10 max-w-2xl mt-auto">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.2 }}
          >
            <h1 className="text-5xl xl:text-7xl font-extrabold text-zinc-900 leading-tight mb-6">
              SONATRACH <br />
              <span className="text-[#FF6600] relative">
                Employee Portal
                <motion.span
                  initial={{ width: 0 }}
                  animate={{ width: '100%' }}
                  transition={{ duration: 1, delay: 1 }}
                  className="absolute bottom-2 left-0 h-2 bg-[#FF6600]/10 -z-10"
                />
              </span>
            </h1>
            <p className="text-xl text-zinc-500 font-light mb-8 max-w-lg border-l-4 border-[#FF6600] pl-6 py-1">
              Plateforme interne de gestion des employés. <br />
              <span className="text-sm text-[#A0A0A0] mt-2 block font-medium">
                Accès sécurisé réservé aux collaborateurs, agents, RH et responsables.
              </span>
            </p>
          </motion.div>

          {/* Demo Credentials */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.6 }}
            className="bg-zinc-50 border border-zinc-200 rounded-2xl p-6 space-y-2"
          >
            <p className="text-xs font-bold text-zinc-400 uppercase tracking-widest mb-3">Comptes de démonstration</p>
            {FAKE_USERS.map((u) => (
              <button
                key={u.email}
                type="button"
                onClick={() => {
                  form.setValue('email', u.email);
                  form.setValue('password', u.password);
                }}
                className="w-full flex items-center justify-between px-4 py-2.5 rounded-xl hover:bg-white hover:shadow-sm border border-transparent hover:border-zinc-200 transition-all duration-200 text-left group"
              >
                <div className="flex flex-col">
                  <span className="text-sm font-semibold text-zinc-700 group-hover:text-[#FF6600] transition-colors">{u.fullName}</span>
                  <span className="text-xs text-zinc-400">{u.email}</span>
                </div>
                <span className={`text-[10px] font-bold uppercase px-2 py-1 rounded-full ${
                  u.role === 'admin' ? 'bg-purple-100 text-purple-600' :
                  u.role === 'manager' ? 'bg-blue-100 text-blue-600' :
                  u.role === 'hr' ? 'bg-green-100 text-green-600' :
                  'bg-orange-100 text-orange-600'
                }`}>
                  {u.role === 'hr' ? 'RH' : u.role}
                </span>
              </button>
            ))}
          </motion.div>
        </div>

        <div className="relative z-10 flex items-center justify-between border-t border-zinc-100 pt-8 mt-16">
          <p className="text-sm text-[#A0A0A0]">© {new Date().getFullYear()} Sonatrach. Tous droits réservés.</p>
          <div className="flex gap-4 items-center">
            <motion.span
              animate={{ scale: [1, 1.2, 1] }}
              transition={{ repeat: Infinity, duration: 2 }}
              className="h-2.5 w-2.5 rounded-full bg-[#FF6600]"
            />
            <span className="h-2.5 w-2.5 rounded-full bg-zinc-200" />
            <span className="h-2.5 w-2.5 rounded-full bg-zinc-200" />
          </div>
        </div>
      </div>

      {/* RIGHT PANEL - 40% Login Form */}
      <div className="w-full lg:w-[40%] relative flex flex-col justify-center bg-zinc-50/30 p-6 sm:p-12 lg:p-16">

        {/* Mobile Logo */}
        <div className="lg:hidden w-full flex justify-center mb-8">
          <img src={sonatrachLogo} alt="Sonatrach" className="h-16" />
        </div>

        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, delay: 0.4 }}
          className="w-full max-w-[440px] mx-auto xl:mr-12 xl:ml-auto"
        >
          <div className="bg-white rounded-[2rem] shadow-[0_20px_50px_rgba(0,0,0,0.05)] border border-[#A0A0A0]/10 p-8 sm:p-12 relative overflow-hidden group hover:shadow-[0_25px_60px_rgba(0,0,0,0.08)] transition-shadow duration-500">

            {/* Top decorative bar */}
            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: '0%' }}
              transition={{ duration: 0.8, delay: 0.6 }}
              className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-[#FF6600] to-[#FF8C33]"
            />

            <div className="mb-10">
              <h2 className="text-3xl font-bold text-zinc-900 mb-2">Connexion</h2>
              <p className="text-[#A0A0A0] text-sm font-medium">Veuillez saisir vos identifiants pour accéder à votre espace.</p>
            </div>

            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">

                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem className="space-y-2">
                      <FormLabel className="text-zinc-700 font-semibold text-sm">Adresse email</FormLabel>
                      <FormControl>
                        <div className="relative">
                          <Mail className={`absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 transition-all duration-300 ${isFocused === 'email' ? 'text-[#FF6600] scale-110' : 'text-[#A0A0A0]'}`} />
                          <Input
                            placeholder="prenom.nom@sonatrach.dz"
                            className="pl-12 h-14 rounded-xl border-zinc-200 text-base shadow-sm focus-visible:ring-[#FF6600]/20 focus-visible:border-[#FF6600] transition-all bg-zinc-50/50 focus:bg-white hover:border-[#A0A0A0]/50"
                            data-testid="input-email"
                            {...field}
                            onFocus={() => setIsFocused('email')}
                            onBlur={() => { field.onBlur(); setIsFocused(null); }}
                          />
                          {isFocused === 'email' && (
                            <motion.div
                              className="absolute inset-0 rounded-xl bg-[#FF6600]/5 -z-10 pointer-events-none"
                              initial={{ opacity: 0 }}
                              animate={{ opacity: 1 }}
                            />
                          )}
                        </div>
                      </FormControl>
                      <FormMessage className="text-red-500 font-medium text-xs" />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="password"
                  render={({ field }) => (
                    <FormItem className="space-y-2">
                      <div className="flex items-center justify-between">
                        <FormLabel className="text-zinc-700 font-semibold text-sm">Mot de passe</FormLabel>
                        <a href="#" className="text-xs font-bold text-[#FF6600] hover:text-[#E65C00] transition-colors">Oublié ?</a>
                      </div>
                      <FormControl>
                        <div className="relative">
                          <Lock className={`absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 transition-all duration-300 ${isFocused === 'password' ? 'text-[#FF6600] scale-110' : 'text-[#A0A0A0]'}`} />
                          <Input
                            type="password"
                            placeholder="••••••••"
                            className="pl-12 h-14 rounded-xl border-zinc-200 text-base shadow-sm focus-visible:ring-[#FF6600]/20 focus-visible:border-[#FF6600] transition-all bg-zinc-50/50 focus:bg-white hover:border-[#A0A0A0]/50"
                            data-testid="input-password"
                            {...field}
                            onFocus={() => setIsFocused('password')}
                            onBlur={() => { field.onBlur(); setIsFocused(null); }}
                          />
                          {isFocused === 'password' && (
                            <motion.div
                              className="absolute inset-0 rounded-xl bg-[#FF6600]/5 -z-10 pointer-events-none"
                              initial={{ opacity: 0 }}
                              animate={{ opacity: 1 }}
                            />
                          )}
                        </div>
                      </FormControl>
                      <FormMessage className="text-red-500 font-medium text-xs" />
                    </FormItem>
                  )}
                />

                <Button
                  type="submit"
                  disabled={isPending}
                  data-testid="button-submit"
                  className="w-full h-14 mt-4 bg-[#FF6600] hover:bg-[#E65C00] text-white rounded-xl text-lg font-bold shadow-xl shadow-[#FF6600]/20 transition-all duration-300 hover:shadow-2xl hover:shadow-[#FF6600]/30 active:scale-[0.98] group overflow-hidden relative"
                >
                  <motion.div className="absolute inset-0 bg-white/10 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-700" />
                  {isPending ? (
                    <span className="flex items-center gap-2">
                      <Loader2 className="h-5 w-5 animate-spin" />
                      Connexion en cours...
                    </span>
                  ) : (
                    <span className="flex items-center justify-center gap-2">
                      Accéder au portail
                      <ChevronRight className="h-5 w-5 group-hover:translate-x-1 transition-transform" />
                    </span>
                  )}
                </Button>
              </form>
            </Form>

            {/* Help text */}
            <div className="mt-10 text-center bg-zinc-50/80 rounded-2xl p-4 border border-zinc-100 transition-colors">
              <p className="text-[11px] text-[#A0A0A0] leading-relaxed">
                Besoin d'aide ? Contactez l'assistance technique <br />
                <span className="font-bold text-zinc-600 hover:text-[#FF6600] cursor-pointer transition-colors">support.it@sonatrach.dz</span>
              </p>
            </div>

          </div>
        </motion.div>
      </div>
    </div>
  );
}
