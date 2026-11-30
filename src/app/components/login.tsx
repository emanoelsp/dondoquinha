"use client"

import type React from "react"
import { useState, useEffect, useRef } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  X,
  Mail,
  Lock,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Sparkles,
  KeyRound,
} from "lucide-react"
import {
  loginCustomer,
  sendCustomerPasswordResetEmail,
} from "../../services/clienteService"
import { isValidEmail } from "../clientes/utilitarios/mascaras"

export interface OpenLoginEventDetail {
  email?: string
  welcomeMessage?: string
}

interface LoginComponentProps {
  onClose: () => void
  initialEmail?: string
  welcomeMessage?: string
}

export default function LoginComponent({
  onClose,
  initialEmail = "",
  welcomeMessage = "",
}: LoginComponentProps) {
  const router = useRouter()
  const [email, setEmail] = useState(initialEmail)
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isSendingRecovery, setIsSendingRecovery] = useState(false)
  const [errorMessage, setErrorMessage] = useState("")
  const [successMessage, setSuccessMessage] = useState("")
  const [recoveryMessage, setRecoveryMessage] = useState("")

  const emailInputRef = useRef<HTMLInputElement>(null)
  const passwordInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (initialEmail) {
      setEmail(initialEmail)
      const timer = setTimeout(() => {
        passwordInputRef.current?.focus()
      }, 60)
      return () => clearTimeout(timer)
    } else {
      const timer = setTimeout(() => {
        emailInputRef.current?.focus()
      }, 60)
      return () => clearTimeout(timer)
    }
  }, [initialEmail])

  const emailIsValid = email.trim().length > 0 && isValidEmail(email)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMessage("")

    if (!isValidEmail(email)) {
      setErrorMessage("Por favor, informe um endereço de e-mail válido.")
      return
    }
    if (!password || password.length < 6) {
      setErrorMessage("Digite sua senha (mínimo de 6 caracteres).")
      passwordInputRef.current?.focus()
      return
    }

    setIsSubmitting(true)
    setRecoveryMessage("")
    try {
      await loginCustomer(email, password)
      setSuccessMessage("Login realizado com sucesso! Carregando sua conta...")
      setTimeout(() => {
        onClose()
        router.push("/clientes")
      }, 900)
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Não foi possível entrar. Verifique seu e-mail e senha."
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleRecoverPassword = async () => {
    setErrorMessage("")
    setRecoveryMessage("")

    if (!isValidEmail(email)) {
      setErrorMessage(
        "Digite seu e-mail no campo abaixo para enviarmos o link de recuperação de senha."
      )
      emailInputRef.current?.focus()
      return
    }

    setIsSendingRecovery(true)
    try {
      await sendCustomerPasswordResetEmail(email)
      setRecoveryMessage(
        `E-mail de recuperação enviado para ${email.trim().toLowerCase()}! Verifique sua caixa de entrada para redefinir sua senha.`
      )
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Não foi possível enviar o e-mail de recuperação agora."
      )
    } finally {
      setIsSendingRecovery(false)
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="login-modal-title"
      className="fixed inset-0 bg-black/50 flex justify-center items-center z-50 p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="bg-white rounded-2xl shadow-xl max-w-3xl w-full flex flex-col md:flex-row overflow-hidden border border-pink-100">
        {/* Coluna Esquerda Institucional */}
        <div className="bg-pink-500 text-white p-6 sm:p-8 md:w-5/12 flex flex-col justify-between">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-medium text-pink-100 mb-2">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Clube Dondoquinha</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight mb-3">
              Bem-vinda de volta!
            </h2>
            <p className="text-sm text-pink-100 leading-relaxed">
              Acesse sua conta para acompanhar seus pedidos, gerenciar seu endereço e
              aproveitar nossas coleções exclusivas.
            </p>
          </div>

          <div className="hidden md:block pt-6 border-t border-pink-400/50 text-xs text-pink-100">
            Compra 100% segura · Atendimento dedicado para mamães
          </div>
        </div>

        {/* Coluna Direita — Formulário de Login */}
        <div className="bg-white p-6 sm:p-8 md:w-7/12">
          <div className="flex justify-between items-center mb-5">
            <div>
              <h3
                id="login-modal-title"
                className="text-2xl font-bold text-pink-800 tracking-tight"
              >
                Entrar na sua conta
              </h3>
              <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
                {initialEmail
                  ? "Seu e-mail já está preenchido. Digite apenas sua senha."
                  : "Informe seu e-mail e senha cadastrados."}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar janela de login"
              className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-xl text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>

          {welcomeMessage && !successMessage && (
            <div
              role="status"
              className="mb-5 flex items-start gap-2.5 rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-3 text-xs sm:text-sm font-medium text-emerald-800"
            >
              <CheckCircle2
                className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <span>{welcomeMessage}</span>
            </div>
          )}

          {errorMessage && (
            <div
              role="alert"
              className="mb-5 flex items-start gap-2.5 rounded-xl bg-red-50 border border-red-200 px-3.5 py-3 text-xs sm:text-sm font-medium text-red-700"
            >
              <AlertCircle
                className="h-4 w-4 text-red-600 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <span>{errorMessage}</span>
            </div>
          )}

          {successMessage && (
            <div
              role="status"
              className="mb-5 flex items-center gap-2.5 rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-3 text-xs sm:text-sm font-medium text-emerald-800"
            >
              <CheckCircle2
                className="h-4 w-4 text-emerald-600 shrink-0"
                aria-hidden="true"
              />
              <span>{successMessage}</span>
            </div>
          )}

          {recoveryMessage && (
            <div
              role="status"
              className="mb-5 flex items-start gap-2.5 rounded-xl bg-amber-50 border border-amber-200 px-3.5 py-3 text-xs sm:text-sm font-semibold text-amber-900"
            >
              <CheckCircle2
                className="h-4 w-4 text-amber-600 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <span>{recoveryMessage}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5" noValidate>
            {/* E-mail */}
            <div>
              <div className="flex items-center justify-between gap-2 mb-2">
                <label
                  htmlFor="login-email"
                  className="block text-sm font-semibold text-gray-700"
                >
                  E-mail
                </label>
                {emailIsValid && (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                    {initialEmail ? "Preenchido" : "Válido"}
                  </span>
                )}
              </div>
              <div className="relative group">
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute inset-y-0 left-0 flex items-center pl-4 transition-colors ${
                    emailIsValid
                      ? "text-emerald-600"
                      : "text-gray-400 group-focus-within:text-pink-500"
                  }`}
                >
                  <Mail className="h-5 w-5" />
                </span>
                <input
                  ref={emailInputRef}
                  type="email"
                  id="login-email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="seuemail@exemplo.com"
                  className={`block w-full h-12 pl-12 pr-10 text-base sm:text-sm text-gray-900 border rounded-xl shadow-sm transition-all focus:outline-none focus:ring-4 ${
                    emailIsValid
                      ? "border-emerald-400 bg-emerald-50/25 focus:bg-white focus:border-emerald-500 focus:ring-emerald-500/15"
                      : "border-gray-200 bg-gray-50/60 hover:bg-white focus:bg-white focus:border-pink-500 focus:ring-pink-500/15"
                  }`}
                  required
                />
                {emailIsValid && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3.5"
                  >
                    <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                  </span>
                )}
              </div>
            </div>

            {/* Senha + Botão Recuperar Senha */}
            <div>
              <div className="flex items-center justify-between gap-2 mb-2">
                <label
                  htmlFor="login-password"
                  className="block text-sm font-semibold text-gray-700"
                >
                  Senha
                </label>
                <button
                  type="button"
                  onClick={handleRecoverPassword}
                  disabled={isSendingRecovery}
                  className="inline-flex items-center gap-1 text-xs font-bold text-pink-600 hover:text-pink-700 underline underline-offset-2 transition-colors disabled:opacity-50"
                >
                  <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {isSendingRecovery ? "Enviando e-mail..." : "Recuperar senha"}
                  </span>
                </button>
              </div>
              <div className="relative group">
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-4 text-gray-400 group-focus-within:text-pink-500 transition-colors"
                >
                  <Lock className="h-5 w-5" />
                </span>
                <input
                  ref={passwordInputRef}
                  type={showPassword ? "text" : "password"}
                  id="login-password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Digite sua senha"
                  className="block w-full h-12 pl-12 pr-12 text-base sm:text-sm text-gray-900 bg-gray-50/60 hover:bg-white focus:bg-white border border-gray-200 hover:border-pink-300 focus:border-pink-500 rounded-xl shadow-sm transition-all focus:outline-none focus:ring-4 focus:ring-pink-500/15"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
                  className="absolute inset-y-0 right-0 min-w-[48px] min-h-[48px] flex items-center justify-center text-gray-400 hover:text-pink-600 rounded-r-xl focus:outline-none"
                >
                  {showPassword ? (
                    <EyeOff className="h-5 w-5" aria-hidden="true" />
                  ) : (
                    <Eye className="h-5 w-5" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            <div className="space-y-2.5">
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full h-12 inline-flex items-center justify-center gap-2 px-6 rounded-xl shadow-sm text-sm font-semibold text-white bg-pink-500 hover:bg-pink-600 disabled:bg-pink-300 focus:outline-none focus:ring-4 focus:ring-pink-500/25 transition-all"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>Entrando...</span>
                  </>
                ) : (
                  <span>Entrar</span>
                )}
              </button>

              <button
                type="button"
                onClick={handleRecoverPassword}
                disabled={isSendingRecovery}
                className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 rounded-xl border border-pink-200 bg-pink-50/40 hover:bg-pink-50 text-xs sm:text-sm font-bold text-pink-700 transition-colors disabled:opacity-50"
              >
                {isSendingRecovery ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>Enviando e-mail de recuperação...</span>
                  </>
                ) : (
                  <>
                    <KeyRound className="h-4 w-4 text-pink-500" aria-hidden="true" />
                    <span>Esqueci minha senha · Recuperar senha</span>
                  </>
                )}
              </button>
            </div>
          </form>

          {!initialEmail && (
            <div className="mt-5 pt-4 border-t border-gray-100 text-center space-y-2.5">
              <Link
                href="/clientes/cadastro"
                onClick={onClose}
                className="w-full h-11 inline-flex items-center justify-center px-4 rounded-xl text-sm font-semibold text-pink-600 bg-pink-50/60 border border-pink-200 hover:bg-pink-100/70 transition-colors"
              >
                Criar uma nova conta
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
