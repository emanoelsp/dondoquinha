import type React from "react"
import type { UseFormRegister, FieldErrors } from "react-hook-form"
import {
  User,
  Mail,
  CreditCard,
  Phone,
  CheckCircle2,
  AlertCircle,
  Sparkles,
} from "lucide-react"
import type { FormSchema } from "../utilitarios/validacampos"
import { maskCPF, maskPhone } from "../utilitarios/mascaras"

export type FieldValidationStatus = "idle" | "valid" | "invalid"

interface PersonalInfoFormProps {
  register: UseFormRegister<FormSchema>
  errors: FieldErrors<FormSchema>
  fullNameValue?: string
  emailStatus: FieldValidationStatus
  emailMessage: string
  cpfStatus: FieldValidationStatus
  cpfMessage: string
  phoneStatus: FieldValidationStatus
  phoneMessage: string
  handleCpfBlur: (event: React.FocusEvent<HTMLInputElement>) => void
  handleCpfChangeValidate?: (value: string) => void
  handleEmailBlur: (event: React.FocusEvent<HTMLInputElement>) => void
  handleEmailChangeValidate?: (value: string) => void
  handlePhoneBlur: (event: React.FocusEvent<HTMLInputElement>) => void
  handlePhoneChangeValidate?: (value: string) => void
}

export const PersonalInfoForm: React.FC<PersonalInfoFormProps> = ({
  register,
  errors,
  fullNameValue = "",
  emailStatus,
  emailMessage,
  cpfStatus,
  cpfMessage,
  phoneStatus,
  phoneMessage,
  handleCpfBlur,
  handleCpfChangeValidate,
  handleEmailBlur,
  handleEmailChangeValidate,
  handlePhoneBlur,
  handlePhoneChangeValidate,
}) => {
  const cpfRegistration = register("cpf")
  const emailRegistration = register("email")
  const phoneRegistration = register("phoneNumber")

  const hasNameError = Boolean(errors.fullName)
  const isNameValid = !hasNameError && fullNameValue.trim().split(/\s+/).length >= 2 && fullNameValue.trim().length >= 5

  const hasCpfError = Boolean(errors.cpf) || cpfStatus === "invalid"
  const isCpfValid = !errors.cpf && cpfStatus === "valid"

  const hasPhoneError = Boolean(errors.phoneNumber) || phoneStatus === "invalid"
  const isPhoneValid = !errors.phoneNumber && phoneStatus === "valid"

  const hasEmailError = Boolean(errors.email) || emailStatus === "invalid"
  const isEmailValid = !errors.email && emailStatus === "valid"

  const baseInputClasses =
    "block w-full h-14 pl-14 pr-11 text-base sm:text-sm font-medium text-gray-900 border-2 rounded-2xl transition-all duration-200 placeholder:text-gray-400 placeholder:font-normal focus:outline-none focus:ring-4"

  const getFieldStateClasses = (isError: boolean, isValid: boolean) => {
    if (isError) {
      return "border-red-400 bg-red-50/40 hover:bg-red-50/60 focus:bg-white focus:border-red-500 focus:ring-red-500/15"
    }
    if (isValid) {
      return "border-emerald-400 bg-emerald-50/30 hover:bg-emerald-50/50 focus:bg-white focus:border-emerald-500 focus:ring-emerald-500/15"
    }
    return "border-gray-200/90 bg-gray-50/70 hover:bg-white hover:border-pink-300 focus:bg-white focus:border-pink-500 focus:ring-pink-500/15"
  }

  const getIconBadgeClasses = (isError: boolean, isValid: boolean) => {
    if (isError) return "bg-red-100 text-red-600 border-red-200"
    if (isValid) return "bg-emerald-100 text-emerald-600 border-emerald-200"
    return "bg-pink-50 text-pink-500 border-pink-100 group-focus-within:bg-pink-500 group-focus-within:text-white group-focus-within:border-pink-500"
  }

  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-pink-100/80 pb-5">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-pink-600 bg-pink-50 border border-pink-200/80 px-3 py-1 rounded-full mb-2">
            <Sparkles className="h-3 w-3" aria-hidden="true" />
            Identificação da Mamãe / Responsável
          </span>
          <h3 className="text-xl sm:text-2xl font-extrabold text-gray-900 tracking-tight">
            Quem vai receber os mimos?
          </h3>
          <p className="text-sm text-gray-500 mt-1">
            Informe seus dados para emissão de nota fiscal e acompanhamento dos seus pedidos.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-6">
        {/* Nome Completo */}
        <div className="sm:col-span-2">
          <div className="flex items-center justify-between gap-2 mb-2">
            <label
              htmlFor="fullName"
              className="block text-sm font-bold text-gray-800"
            >
              Nome e sobrenome <span className="text-pink-600">*</span>
            </label>
            {isNameValid && (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                Completo
              </span>
            )}
          </div>
          <div className="relative group">
            <span
              aria-hidden="true"
              className={`pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-xl border flex items-center justify-center transition-all duration-200 ${getIconBadgeClasses(
                hasNameError,
                isNameValid
              )}`}
            >
              <User className="h-4 w-4" />
            </span>
            <input
              id="fullName"
              type="text"
              autoComplete="name"
              placeholder="Ex.: Mariana Oliveira"
              aria-invalid={hasNameError}
              aria-describedby={hasNameError ? "fullName-error" : undefined}
              {...register("fullName")}
              className={`${baseInputClasses} ${getFieldStateClasses(
                hasNameError,
                isNameValid
              )}`}
            />
            {isNameValid && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-4"
              >
                <CheckCircle2 className="h-5 w-5 text-emerald-600" />
              </span>
            )}
          </div>
          {errors.fullName && (
            <div
              id="fullName-error"
              role="alert"
              className="mt-2.5 flex items-center gap-2 rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs font-semibold text-red-700"
            >
              <AlertCircle className="h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
              <span>{errors.fullName.message}</span>
            </div>
          )}
        </div>

        {/* CPF */}
        <div>
          <div className="flex items-center justify-between gap-2 mb-2">
            <label htmlFor="cpf" className="block text-sm font-bold text-gray-800">
              CPF <span className="text-pink-600">*</span>
            </label>
            {isCpfValid && (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                CPF Válido
              </span>
            )}
            {hasCpfError && (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-700 bg-red-50 border border-red-200 px-2.5 py-0.5 rounded-full">
                <AlertCircle className="h-3.5 w-3.5 text-red-600" aria-hidden="true" />
                CPF Inválido
              </span>
            )}
          </div>
          <div className="relative group">
            <span
              aria-hidden="true"
              className={`pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-xl border flex items-center justify-center transition-all duration-200 ${getIconBadgeClasses(
                hasCpfError,
                isCpfValid
              )}`}
            >
              <CreditCard className="h-4 w-4" />
            </span>
            <input
              id="cpf"
              type="text"
              inputMode="numeric"
              autoComplete="off"
              placeholder="000.000.000-00"
              maxLength={14}
              aria-invalid={hasCpfError}
              aria-describedby={hasCpfError || isCpfValid ? "cpf-feedback" : undefined}
              {...cpfRegistration}
              onBlur={(e) => {
                cpfRegistration.onBlur(e)
                handleCpfBlur(e)
              }}
              onChange={(e) => {
                const masked = maskCPF(e.target.value)
                e.target.value = masked
                cpfRegistration.onChange(e)
                handleCpfChangeValidate?.(masked)
              }}
              className={`${baseInputClasses} tabular-nums ${getFieldStateClasses(
                hasCpfError,
                isCpfValid
              )}`}
            />
            {(isCpfValid || hasCpfError) && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-4"
              >
                {isCpfValid ? (
                  <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                ) : (
                  <AlertCircle className="h-5 w-5 text-red-500" />
                )}
              </span>
            )}
          </div>
          {(hasCpfError || (isCpfValid && cpfMessage)) && (
            <div
              id="cpf-feedback"
              role={hasCpfError ? "alert" : "status"}
              className={`mt-2.5 flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-semibold ${
                hasCpfError
                  ? "bg-red-50 border-red-200 text-red-700"
                  : "bg-emerald-50 border-emerald-200 text-emerald-800"
              }`}
            >
              {hasCpfError ? (
                <AlertCircle className="h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
              ) : (
                <CheckCircle2
                  className="h-4 w-4 shrink-0 text-emerald-600"
                  aria-hidden="true"
                />
              )}
              <span>{errors.cpf?.message || cpfMessage || "CPF inválido."}</span>
            </div>
          )}
        </div>

        {/* Telefone / WhatsApp */}
        <div>
          <div className="flex items-center justify-between gap-2 mb-2">
            <label
              htmlFor="phoneNumber"
              className="block text-sm font-bold text-gray-800"
            >
              WhatsApp / Celular <span className="text-pink-600">*</span>
            </label>
            {isPhoneValid && (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                DDD Válido
              </span>
            )}
            {hasPhoneError && (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-700 bg-red-50 border border-red-200 px-2.5 py-0.5 rounded-full">
                <AlertCircle className="h-3.5 w-3.5 text-red-600" aria-hidden="true" />
                Incompleto
              </span>
            )}
          </div>
          <div className="relative group">
            <span
              aria-hidden="true"
              className={`pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-xl border flex items-center justify-center transition-all duration-200 ${getIconBadgeClasses(
                hasPhoneError,
                isPhoneValid
              )}`}
            >
              <Phone className="h-4 w-4" />
            </span>
            <input
              id="phoneNumber"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              placeholder="(11) 99999-9999"
              maxLength={15}
              aria-invalid={hasPhoneError}
              aria-describedby={
                hasPhoneError || isPhoneValid ? "phoneNumber-feedback" : undefined
              }
              {...phoneRegistration}
              onBlur={(e) => {
                phoneRegistration.onBlur(e)
                handlePhoneBlur(e)
              }}
              onChange={(e) => {
                const masked = maskPhone(e.target.value)
                e.target.value = masked
                phoneRegistration.onChange(e)
                handlePhoneChangeValidate?.(masked)
              }}
              className={`${baseInputClasses} tabular-nums ${getFieldStateClasses(
                hasPhoneError,
                isPhoneValid
              )}`}
            />
            {(isPhoneValid || hasPhoneError) && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-4"
              >
                {isPhoneValid ? (
                  <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                ) : (
                  <AlertCircle className="h-5 w-5 text-red-500" />
                )}
              </span>
            )}
          </div>
          {(hasPhoneError || (isPhoneValid && phoneMessage)) && (
            <div
              id="phoneNumber-feedback"
              role={hasPhoneError ? "alert" : "status"}
              className={`mt-2.5 flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-semibold ${
                hasPhoneError
                  ? "bg-red-50 border-red-200 text-red-700"
                  : "bg-emerald-50 border-emerald-200 text-emerald-800"
              }`}
            >
              {hasPhoneError ? (
                <AlertCircle className="h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
              ) : (
                <CheckCircle2
                  className="h-4 w-4 shrink-0 text-emerald-600"
                  aria-hidden="true"
                />
              )}
              <span>
                {errors.phoneNumber?.message ||
                  phoneMessage ||
                  "Informe um telefone válido com DDD."}
              </span>
            </div>
          )}
        </div>

        {/* E-mail */}
        <div className="sm:col-span-2">
          <div className="flex items-center justify-between gap-2 mb-2">
            <label htmlFor="email" className="block text-sm font-bold text-gray-800">
              E-mail principal <span className="text-pink-600">*</span>
            </label>
            {isEmailValid && (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                E-mail Válido
              </span>
            )}
            {hasEmailError && (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-700 bg-red-50 border border-red-200 px-2.5 py-0.5 rounded-full">
                <AlertCircle className="h-3.5 w-3.5 text-red-600" aria-hidden="true" />
                E-mail Inválido
              </span>
            )}
          </div>
          <div className="relative group">
            <span
              aria-hidden="true"
              className={`pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-xl border flex items-center justify-center transition-all duration-200 ${getIconBadgeClasses(
                hasEmailError,
                isEmailValid
              )}`}
            >
              <Mail className="h-4 w-4" />
            </span>
            <input
              id="email"
              type="email"
              inputMode="email"
              autoComplete="email"
              placeholder="seuemail@exemplo.com"
              aria-invalid={hasEmailError}
              aria-describedby={
                hasEmailError || isEmailValid ? "email-feedback" : undefined
              }
              {...emailRegistration}
              onBlur={(e) => {
                emailRegistration.onBlur(e)
                handleEmailBlur(e)
              }}
              onChange={(e) => {
                emailRegistration.onChange(e)
                handleEmailChangeValidate?.(e.target.value)
              }}
              className={`${baseInputClasses} ${getFieldStateClasses(
                hasEmailError,
                isEmailValid
              )}`}
            />
            {(isEmailValid || hasEmailError) && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-4"
              >
                {isEmailValid ? (
                  <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                ) : (
                  <AlertCircle className="h-5 w-5 text-red-500" />
                )}
              </span>
            )}
          </div>
          {(hasEmailError || (isEmailValid && emailMessage)) && (
            <div
              id="email-feedback"
              role={hasEmailError ? "alert" : "status"}
              className={`mt-2.5 flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-semibold ${
                hasEmailError
                  ? "bg-red-50 border-red-200 text-red-700"
                  : "bg-emerald-50 border-emerald-200 text-emerald-800"
              }`}
            >
              {hasEmailError ? (
                <AlertCircle className="h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
              ) : (
                <CheckCircle2
                  className="h-4 w-4 shrink-0 text-emerald-600"
                  aria-hidden="true"
                />
              )}
              <span>
                {errors.email?.message ||
                  emailMessage ||
                  "Informe um endereço de e-mail válido."}
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
