"use client";

import { useState } from "react";
import { Building2, CheckCircle2, LogIn, ShieldCheck, UserRoundPlus } from "lucide-react";

import {
  loginCompanyAccount,
  registerCompanyAccount,
  type CompanyAccount,
} from "@/lib/company-auth";

type AuthMode = "login" | "register";

export function CompanyAuthScreen({
  onAuthenticated,
}: {
  onAuthenticated: (account: CompanyAccount, message: string) => void;
}) {
  const [mode, setMode] = useState<AuthMode>("login");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [registerForm, setRegisterForm] = useState({
    companyName: "",
    ownerName: "",
    email: "",
    password: "",
  });
  const [loginForm, setLoginForm] = useState({
    email: "",
    password: "",
  });

  async function handleRegister(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSubmitting(true);
    setError(null);

    const result = registerCompanyAccount(registerForm);

    if (!result.account) {
      setError(result.error);
      setIsSubmitting(false);
      return;
    }

    onAuthenticated(result.account, "Empresa cadastrada com sucesso. O dashboard desta conta ja esta protegido.");
    setIsSubmitting(false);
  }

  async function handleLogin(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSubmitting(true);
    setError(null);

    const result = loginCompanyAccount(loginForm);

    if (!result.account) {
      setError(result.error);
      setIsSubmitting(false);
      return;
    }

    onAuthenticated(result.account, "Sessao iniciada com sucesso. Carregando os dados da empresa.");
    setIsSubmitting(false);
  }

  return (
    <main className="min-h-screen px-4 py-5 sm:px-6 lg:px-8">
      <div className="mx-auto grid min-h-[calc(100vh-2.5rem)] max-w-[1500px] overflow-hidden rounded-[36px] border border-white/60 bg-white/55 shadow-soft backdrop-blur-xl xl:grid-cols-[0.95fr_1.05fr]">
        <section className="relative overflow-hidden bg-[linear-gradient(135deg,rgba(26,38,35,0.98),rgba(34,52,47,0.96),rgba(61,85,72,0.92))] px-7 py-8 text-white sm:px-10 lg:px-12">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(255,255,255,0.12),transparent_28%),radial-gradient(circle_at_bottom_left,rgba(183,219,203,0.18),transparent_26%)]" />

          <div className="relative z-10">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.22em] text-white/75">
              <Building2 className="h-3.5 w-3.5 text-brand-200" />
              Painel por empresa
            </div>

            <h1 className="mt-5 max-w-xl font-[family-name:var(--font-heading)] text-5xl font-semibold tracking-tight text-white">
              Cada login agora representa uma empresa com painel proprio.
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-8 text-white/80">
              Cadastre a empresa, entre com a conta certa e mantenha uploads, filtros, relatorios e
              analises separados por organizacao, mesmo usando apenas `localStorage` neste MVP.
            </p>

            <div className="mt-8 grid gap-4 sm:grid-cols-3">
              {[
                "Dashboard protegido por sessao local",
                "Dados importados isolados por empresa",
                "Filtros e relatorios salvos por conta",
              ].map((item) => (
                <div
                  key={item}
                  className="rounded-[24px] border border-white/10 bg-white/8 px-4 py-4 text-sm leading-6 text-white/80"
                >
                  {item}
                </div>
              ))}
            </div>

            <div className="mt-10 rounded-[28px] border border-white/10 bg-black/10 p-5">
              <div className="flex items-center gap-2 text-sm font-semibold text-white">
                <ShieldCheck className="h-4 w-4 text-brand-200" />
                Estrutura desta etapa
              </div>
              <div className="mt-4 space-y-3">
                {[
                  "Cadastro com nome da empresa, responsavel, email e senha",
                  "Login por email e senha com sessao persistida localmente",
                  "Dashboard carregado com o nome da empresa logada",
                  "Persistencia separada por companyId para dados e filtros",
                ].map((item) => (
                  <div
                    key={item}
                    className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white/78"
                  >
                    {item}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="px-6 py-8 sm:px-10 lg:px-12">
          <div className="mx-auto max-w-xl">
            <div className="rounded-full border border-[var(--border)] bg-white/80 p-1 shadow-sm">
              <div className="grid grid-cols-2 gap-1">
                <button
                  type="button"
                  onClick={() => {
                    setMode("login");
                    setError(null);
                  }}
                  className={`rounded-full px-4 py-3 text-sm font-medium transition ${
                    mode === "login"
                      ? "bg-ink-900 text-white"
                      : "text-ink-600 hover:bg-ink-50"
                  }`}
                >
                  Entrar
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode("register");
                    setError(null);
                  }}
                  className={`rounded-full px-4 py-3 text-sm font-medium transition ${
                    mode === "register"
                      ? "bg-ink-900 text-white"
                      : "text-ink-600 hover:bg-ink-50"
                  }`}
                >
                  Cadastrar empresa
                </button>
              </div>
            </div>

            <div className="mt-6 rounded-[32px] border border-[var(--border)] bg-white/82 p-6 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-700">
                  {mode === "login" ? <LogIn className="h-6 w-6" /> : <UserRoundPlus className="h-6 w-6" />}
                </div>
                <div>
                  <h2 className="font-[family-name:var(--font-heading)] text-2xl font-semibold text-ink-900">
                    {mode === "login" ? "Acesse o painel da empresa" : "Crie a conta da empresa"}
                  </h2>
                  <p className="mt-1 text-sm leading-6 text-ink-500">
                    {mode === "login"
                      ? "Entre para abrir o dashboard ja separado para esta empresa."
                      : "Cadastre a empresa para ativar um ambiente proprio de analise comercial."}
                  </p>
                </div>
              </div>

              {error ? (
                <div className="mt-5 rounded-[20px] border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">
                  {error}
                </div>
              ) : null}

              {mode === "login" ? (
                <form className="mt-6 space-y-4" onSubmit={handleLogin}>
                  <label className="block">
                    <span className="text-xs font-semibold uppercase tracking-[0.18em] text-ink-500">
                      Email
                    </span>
                    <input
                      type="email"
                      value={loginForm.email}
                      onChange={(event) =>
                        setLoginForm((current) => ({ ...current, email: event.target.value }))
                      }
                      className="mt-2 h-12 w-full rounded-2xl border border-[var(--border)] bg-white px-4 text-sm text-ink-900 outline-none transition focus:border-brand-400"
                      placeholder="empresa@exemplo.com"
                    />
                  </label>

                  <label className="block">
                    <span className="text-xs font-semibold uppercase tracking-[0.18em] text-ink-500">
                      Senha
                    </span>
                    <input
                      type="password"
                      value={loginForm.password}
                      onChange={(event) =>
                        setLoginForm((current) => ({ ...current, password: event.target.value }))
                      }
                      className="mt-2 h-12 w-full rounded-2xl border border-[var(--border)] bg-white px-4 text-sm text-ink-900 outline-none transition focus:border-brand-400"
                      placeholder="Digite sua senha"
                    />
                  </label>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-ink-900 px-4 text-sm font-medium text-white transition hover:bg-ink-800 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {isSubmitting ? "Entrando..." : "Entrar no dashboard"}
                  </button>
                </form>
              ) : (
                <form className="mt-6 space-y-4" onSubmit={handleRegister}>
                  <label className="block">
                    <span className="text-xs font-semibold uppercase tracking-[0.18em] text-ink-500">
                      Nome da empresa
                    </span>
                    <input
                      type="text"
                      value={registerForm.companyName}
                      onChange={(event) =>
                        setRegisterForm((current) => ({ ...current, companyName: event.target.value }))
                      }
                      className="mt-2 h-12 w-full rounded-2xl border border-[var(--border)] bg-white px-4 text-sm text-ink-900 outline-none transition focus:border-brand-400"
                      placeholder="Ex.: Acme Comercial"
                    />
                  </label>

                  <label className="block">
                    <span className="text-xs font-semibold uppercase tracking-[0.18em] text-ink-500">
                      Responsavel
                    </span>
                    <input
                      type="text"
                      value={registerForm.ownerName}
                      onChange={(event) =>
                        setRegisterForm((current) => ({ ...current, ownerName: event.target.value }))
                      }
                      className="mt-2 h-12 w-full rounded-2xl border border-[var(--border)] bg-white px-4 text-sm text-ink-900 outline-none transition focus:border-brand-400"
                      placeholder="Ex.: Maria Silva"
                    />
                  </label>

                  <label className="block">
                    <span className="text-xs font-semibold uppercase tracking-[0.18em] text-ink-500">
                      Email
                    </span>
                    <input
                      type="email"
                      value={registerForm.email}
                      onChange={(event) =>
                        setRegisterForm((current) => ({ ...current, email: event.target.value }))
                      }
                      className="mt-2 h-12 w-full rounded-2xl border border-[var(--border)] bg-white px-4 text-sm text-ink-900 outline-none transition focus:border-brand-400"
                      placeholder="empresa@exemplo.com"
                    />
                  </label>

                  <label className="block">
                    <span className="text-xs font-semibold uppercase tracking-[0.18em] text-ink-500">
                      Senha
                    </span>
                    <input
                      type="password"
                      value={registerForm.password}
                      onChange={(event) =>
                        setRegisterForm((current) => ({ ...current, password: event.target.value }))
                      }
                      className="mt-2 h-12 w-full rounded-2xl border border-[var(--border)] bg-white px-4 text-sm text-ink-900 outline-none transition focus:border-brand-400"
                      placeholder="Minimo de 6 caracteres"
                    />
                  </label>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-ink-900 px-4 text-sm font-medium text-white transition hover:bg-ink-800 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {isSubmitting ? "Criando empresa..." : "Cadastrar e abrir dashboard"}
                  </button>
                </form>
              )}

              <div className="mt-6 rounded-[22px] border border-[var(--border)] bg-brand-50/60 px-4 py-4">
                <div className="flex items-center gap-2 text-sm font-semibold text-brand-800">
                  <CheckCircle2 className="h-4 w-4" />
                  O que fica salvo por empresa
                </div>
                <p className="mt-2 text-sm leading-6 text-brand-900/80">
                  Uploads, filtros, historico de relatorios e a sessao da empresa logada ficam
                  persistidos localmente neste MVP.
                </p>
              </div>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
