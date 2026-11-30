import React, { useState } from "react"
import type { UseFormRegister, FieldErrors } from "react-hook-form"
import { Lock, Eye, EyeOff, CheckCircle2, AlertCircle, ShieldCheck } from "lucide-react"
import type { FormSchema } from "../utilitarios/validacampos"

interface PasswordFormProps {
  register: UseFormRegister<FormSchema>
  errors: FieldErrors<FormSchema>
  passwordValue: string
  confirmPasswordValue: string
  passwordMatch: boolean
  passwordMatchMessage: string
}

export const PasswordForm: React.FC<PasswordFormProps> = ({
  register,
  errors,
  passwordValue = "",
  confirmPasswordValue = "",
  passwordMatch,
  passwordMatchMessage,
}) => {
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)

  const hasMinLength = passwordValue.length >= 6
  const hasUppercase = /[A-Z]/.test(passwordValue)
  const hasNumber = /\d/.test(passwordValue)
  const hasSpecial = /[^A-Za-z0-9]/.test(passwordValue)

  const score = [hasMinLength, hasUppercase, hasNumber, hasSpecial].filter(Boolean).length
  const strengthLabels = ["Digite uma senha", "Fraca", "Boa", "Forte", "Blindada"]
  const strengthColors = [
    "bg-gray-200",
    "bg-red-400",
    "bg-amber-400",
    "bg-emerald-400",
    "bg-emerald-500",
  ]

  const showMatchStatus = Boolean(passwordValue && confirmPasswordValue)

  const basePasswordInputClasses =
    "block w-full h-14 pl-14 pr-12 text-base sm:text-sm font-medium text-gray-900 bg-gray-50/70 hover:bg-white focus:bg-white border-2 rounded-2xl transition-all duration-200 placeholder:text-gray-400 placeholder:font-normal focus:outline-none focus:ring-4"

  return (
    <div className="space-y-7">
      <div className="border-b border-pink-100/80 pb-5">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-pink-600 bg-pink-50 border border-pink-200/80 px-3 py-1 rounded-full mb-2">
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          Proteção da Conta
        </span>
        <h3 className="text-xl sm:text-2xl font-extrabold text-gray-900 tracking-tight">
          Defina sua senha de acesso
        </h3>
        <p className="text-sm text-gray-500 mt-1">
          Ao finalizar, abriremos a tela de entrada já com seu e-mail preenchido.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-6">
        {/* Senha */}
        <div>
          <label
            htmlFor="password"
            className="block text-sm font-bold text-gray-800 mb-2"
          >
            Crie sua senha <span className="text-pink-600">*</span>
          </label>
          <div className="relative group">
            <span
              aria-hidden="true"
              className={`pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-xl border flex items-center justify-center transition-all duration-200 ${
                errors.password
                  ? "bg-red-100 text-red-600 border-red-200"
                  : hasMinLength
                  ? "bg-emerald-100 text-emerald-600 border-emerald-200"
                  : "bg-pink-50 text-pink-500 border-pink-100 group-focus-within:bg-pink-500 group-focus-within:text-white"
              }`}
            >
              <Lock className="h-4 w-4" />
            </span>
            <input
              id="password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              placeholder="Mínimo de 6 caracteres"
              aria-invalid={Boolean(errors.password)}
              aria-describedby={errors.password ? "password-error" : "password-rules"}
              {...register("password")}
              className={`${basePasswordInputClasses} ${
                errors.password
                  ? "border-red-400 bg-red-50/40 focus:border-red-500 focus:ring-red-500/15"
                  : hasMinLength
                  ? "border-emerald-400 bg-emerald-50/20 focus:border-emerald-500 focus:ring-emerald-500/15"
                  : "border-gray-200/90 hover:border-pink-300 focus:border-pink-500 focus:ring-pink-500/15"
              }`}
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
              className="absolute inset-y-0 right-0 min-w-[48px] min-h-[48px] flex items-center justify-center text-gray-400 hover:text-pink-600 rounded-r-2xl focus:outline-none transition-colors"
            >
              {showPassword ? (
                <EyeOff className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Eye className="h-5 w-5" aria-hidden="true" />
              )}
            </button>
          </div>
          {errors.password && (
            <div
              id="password-error"
              role="alert"
              className="mt-2.5 flex items-center gap-2 rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs font-semibold text-red-700"
            >
              <AlertCircle className="h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
              <span>{errors.password.message}</span>
            </div>
          )}
        </div>

        {/* Confirmar Senha */}
        <div>
          <div className="flex items-center justify-between gap-2 mb-2">
            <label
              htmlFor="confirmPassword"
              className="block text-sm font-bold text-gray-800"
            >
              Confirmar senha <span className="text-pink-600">*</span>
            </label>
            {showMatchStatus && passwordMatch && (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                Coincidem
              </span>
            )}
            {showMatchStatus && !passwordMatch && (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-700 bg-red-50 border border-red-200 px-2.5 py-0.5 rounded-full">
                <AlertCircle className="h-3.5 w-3.5 text-red-600" aria-hidden="true" />
                Diferentes
              </span>
            )}
          </div>
          <div className="relative group">
            <span
              aria-hidden="true"
              className={`pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-xl border flex items-center justify-center transition-all duration-200 ${
                errors.confirmPassword || (showMatchStatus && !passwordMatch)
                  ? "bg-red-100 text-red-600 border-red-200"
                  : showMatchStatus && passwordMatch
                  ? "bg-emerald-100 text-emerald-600 border-emerald-200"
                  : "bg-pink-50 text-pink-500 border-pink-100 group-focus-within:bg-pink-500 group-focus-within:text-white"
              }`}
            >
              <ShieldCheck className="h-4 w-4" />
            </span>
            <input
              id="confirmPassword"
              type={showConfirmPassword ? "text" : "password"}
              autoComplete="new-password"
              placeholder="Repita a senha criada"
              aria-invalid={Boolean(errors.confirmPassword) || (showMatchStatus && !passwordMatch)}
              aria-describedby={errors.confirmPassword ? "confirmPassword-error" : undefined}
              {...register("confirmPassword")}
              className={`${basePasswordInputClasses} ${
                errors.confirmPassword || (showMatchStatus && !passwordMatch)
                  ? "border-red-400 bg-red-50/40 focus:border-red-500 focus:ring-red-500/15"
                  : showMatchStatus && passwordMatch
                  ? "border-emerald-400 bg-emerald-50/25 focus:border-emerald-500 focus:ring-emerald-500/15"
                  : "border-gray-200/90 hover:border-pink-300 focus:border-pink-500 focus:ring-pink-500/15"
              }`}
            />
            <button
              type="button"
              onClick={() => setShowConfirmPassword((prev) => !prev)}
              aria-label={
                showConfirmPassword
                  ? "Ocultar confirmação de senha"
                  : "Mostrar confirmação de senha"
              }
              className="absolute inset-y-0 right-0 min-w-[48px] min-h-[48px] flex items-center justify-center text-gray-400 hover:text-pink-600 rounded-r-2xl focus:outline-none transition-colors"
            >
              {showConfirmPassword ? (
                <EyeOff className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Eye className="h-5 w-5" aria-hidden="true" />
              )}
            </button>
          </div>
          {(errors.confirmPassword || (showMatchStatus && passwordMatchMessage)) && (
            <div
              id="confirmPassword-error"
              role={showMatchStatus && !passwordMatch ? "alert" : "status"}
              className={`mt-2.5 flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-semibold ${
                errors.confirmPassword || !passwordMatch
                  ? "bg-red-50 border-red-200 text-red-700"
                  : "bg-emerald-50 border-emerald-200 text-emerald-800"
              }`}
            >
              {errors.confirmPassword || !passwordMatch ? (
                <AlertCircle className="h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
              ) : (
                <CheckCircle2
                  className="h-4 w-4 shrink-0 text-emerald-600"
                  aria-hidden="true"
                />
              )}
              <span>{errors.confirmPassword?.message || passwordMatchMessage}</span>
            </div>
          )}
        </div>
      </div>

      {/* Medidor de Força de Senha em 4 barras + Requisitos */}
      <div
        id="password-rules"
        className="rounded-2xl bg-pink-50/50 border border-pink-100 p-5 space-y-3.5"
      >
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-pink-800">
            Nível de proteção da senha
          </span>
          <span className="text-xs font-bold text-pink-700">
            {strengthLabels[score]}
          </span>
        </div>

        <div className="grid grid-cols-4 gap-2">
          {[1, 2, 3, 4].map((level) => (
            <div
              key={level}
              className={`h-2 rounded-full transition-colors duration-200 ${
                score >= level ? strengthColors[score] : "bg-gray-200"
              }`}
            />
          ))}
        </div>

        <div className="flex flex-wrap gap-2 pt-1">
          <span
            className={`inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-full border transition-colors ${
              hasMinLength
                ? "bg-emerald-50 text-emerald-700 border-emerald-200 font-semibold"
                : "bg-white text-gray-600 border-gray-200"
            }`}
          >
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="tabular-nums">6+ caracteres</span>
          </span>
          <span
            className={`inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-full border transition-colors ${
              hasUppercase
                ? "bg-emerald-50 text-emerald-700 border-emerald-200 font-semibold"
                : "bg-white text-gray-600 border-gray-200"
            }`}
          >
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>1 letra maiúscula</span>
          </span>
          <span
            className={`inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-full border transition-colors ${
              hasNumber
                ? "bg-emerald-50 text-emerald-700 border-emerald-200 font-semibold"
                : "bg-white text-gray-600 border-gray-200"
            }`}
          >
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>1 número</span>
          </span>
          <span
            className={`inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-full border transition-colors ${
              hasSpecial
                ? "bg-emerald-50 text-emerald-700 border-emerald-200 font-semibold"
                : "bg-white text-gray-600 border-gray-200"
            }`}
          >
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>1 símbolo (@, #, !)</span>
          </span>
        </div>
      </div>
    </div>
  )
}
