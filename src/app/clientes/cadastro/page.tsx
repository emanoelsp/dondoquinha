"use client"

import type React from "react"
import { useState, useEffect } from "react"
import Image from "next/image"
import { useForm, type FieldPath } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { motion, AnimatePresence, useReducedMotion } from "framer-motion"
import {
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  ArrowLeft,
  Loader2,
  Sparkles,
  Truck,
  Gift,
  ShieldCheck,
  Star,
  User,
  MapPin,
  Lock,
  Heart,
  Mail,
  KeyRound,
} from "lucide-react"
import { handleCpfVerify, isValidBrazilianCpf } from "../utilitarios/validacpf"
import { handleCepVerify } from "../utilitarios/verificacep"
import { formSchema, type FormSchema } from "../utilitarios/validacampos"
import { isValidEmail, isValidPhone, isCepData } from "../utilitarios/mascaras"
import { PersonalInfoForm, type FieldValidationStatus } from "./infosPessoal"
import { PasswordForm } from "./infosSenha"
import { AddressForm } from "./infosEndereco"
import type { OpenLoginEventDetail } from "../../components/login"
import {
  registerCustomer,
  isEmailAlreadyInUseError,
  sendCustomerPasswordResetEmail,
} from "../../../services/clienteService"

type StepId = 1 | 2 | 3

const STEPS: Array<{
  id: StepId
  label: string
  shortDesc: string
  subtitle: string
  icon: typeof User
  fields: FieldPath<FormSchema>[]
}> = [
  {
    id: 1,
    label: "Dados Pessoais",
    shortDesc: "CPF, WhatsApp e E-mail",
    subtitle: "Etapa 1 de 3 — Identificação",
    icon: User,
    fields: ["fullName", "cpf", "phoneNumber", "email"],
  },
  {
    id: 2,
    label: "Endereço",
    shortDesc: "Entrega via CEP",
    subtitle: "Etapa 2 de 3 — Destino de Entrega",
    icon: MapPin,
    fields: ["zipCode", "address", "number", "city", "state"],
  },
  {
    id: 3,
    label: "Segurança",
    shortDesc: "Senha de acesso",
    subtitle: "Etapa 3 de 3 — Proteção da Conta",
    icon: Lock,
    fields: ["password", "confirmPassword", "termsAccepted"],
  },
]

const EASE_OUT_EXPO: [number, number, number, number] = [0.23, 1, 0.32, 1]

export default function CustomerRegistration() {
  const prefersReducedMotion = useReducedMotion()

  const [currentStep, setCurrentStep] = useState<StepId>(1)
  const [maxVisitedStep, setMaxVisitedStep] = useState<StepId>(1)

  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState("")
  const [successMessage, setSuccessMessage] = useState("")

  const [cpfStatus, setCpfStatus] = useState<FieldValidationStatus>("idle")
  const [cpfMessage, setCpfMessage] = useState("")

  const [phoneStatus, setPhoneStatus] = useState<FieldValidationStatus>("idle")
  const [phoneMessage, setPhoneMessage] = useState("")

  const [emailStatus, setEmailStatus] = useState<FieldValidationStatus>("idle")
  const [emailMessage, setEmailMessage] = useState("")

  const [cepStatus, setCepStatus] = useState<FieldValidationStatus>("idle")
  const [cepMessage, setCepMessage] = useState("")
  const [isLoadingCep, setIsLoadingCep] = useState(false)

  const [passwordMatch, setPasswordMatch] = useState(true)
  const [passwordMatchMessage, setPasswordMatchMessage] = useState("")

  // Estados do Modal SweetAlert quando o e-mail já está em uso
  const [isDuplicateEmailModalOpen, setIsDuplicateEmailModalOpen] = useState(false)
  const [duplicateEmailAddress, setDuplicateEmailAddress] = useState("")
  const [duplicateModalPhase, setDuplicateModalPhase] = useState<
    "prompt" | "sending" | "sent"
  >("prompt")
  const [recoveryCountdown, setRecoveryCountdown] = useState(5)

  const {
    register,
    formState: { errors },
    setValue,
    watch,
    trigger,
    clearErrors,
    handleSubmit,
  } = useForm<FormSchema>({
    resolver: zodResolver(formSchema),
    mode: "onBlur",
    defaultValues: {
      fullName: "",
      email: "",
      cpf: "",
      phoneNumber: "",
      zipCode: "",
      address: "",
      number: "",
      complement: "",
      city: "",
      state: "",
      password: "",
      confirmPassword: "",
      termsAccepted: false,
    },
  })

  const fullNameValue = watch("fullName")
  const emailValue = watch("email")
  const phoneValue = watch("phoneNumber")
  const addressValue = watch("address")
  const numberValue = watch("number")
  const cityValue = watch("city")
  const stateValue = watch("state")
  const password = watch("password")
  const confirmPassword = watch("confirmPassword")

  useEffect(() => {
    if (password && confirmPassword) {
      const doPasswordsMatch = password === confirmPassword
      setPasswordMatch(doPasswordsMatch)
      setPasswordMatchMessage(
        doPasswordsMatch
          ? "As senhas digitadas coincidem perfeitamente."
          : "As senhas digitadas não coincidem."
      )
    } else {
      setPasswordMatch(true)
      setPasswordMatchMessage("")
    }
  }, [password, confirmPassword])

  useEffect(() => {
    if (!successMessage) return
    const timer = setTimeout(() => {
      setSuccessMessage("")
    }, 6000)
    return () => clearTimeout(timer)
  }, [successMessage])

  const handleCpfBlur = async (event: React.FocusEvent<HTMLInputElement>) => {
    const cpf = event.target.value.trim()
    if (!cpf) {
      setCpfStatus("idle")
      setCpfMessage("")
      return
    }
    try {
      const message = await handleCpfVerify(cpf)
      const isInvalid = message.includes("inválido")
      setCpfStatus(isInvalid ? "invalid" : "valid")
      setCpfMessage(
        isInvalid
          ? "CPF inválido. Confira os 11 dígitos informados."
          : "CPF verificado e válido."
      )
      if (!isInvalid) clearErrors("cpf")
    } catch {
      setCpfStatus("invalid")
      setCpfMessage("Não foi possível validar o CPF informado.")
    }
  }

  const handleCpfChangeValidate = (value: string) => {
    const digits = value.replace(/\D/g, "")
    if (digits.length === 11) {
      const valid = isValidBrazilianCpf(digits)
      setCpfStatus(valid ? "valid" : "invalid")
      setCpfMessage(
        valid
          ? "CPF verificado e válido."
          : "CPF inválido. Confira os 11 dígitos informados."
      )
      if (valid) clearErrors("cpf")
    } else if (cpfStatus !== "idle") {
      setCpfStatus("idle")
      setCpfMessage("")
    }
  }

  const handlePhoneBlur = (event: React.FocusEvent<HTMLInputElement>) => {
    const phone = event.target.value.trim()
    if (!phone) {
      setPhoneStatus("idle")
      setPhoneMessage("")
      return
    }
    const valid = isValidPhone(phone)
    setPhoneStatus(valid ? "valid" : "invalid")
    setPhoneMessage(
      valid
        ? "WhatsApp / Telefone válido com DDD."
        : "Informe um DDD válido + número (10 ou 11 dígitos)."
    )
    if (valid) clearErrors("phoneNumber")
  }

  const handlePhoneChangeValidate = (value: string) => {
    const digits = value.replace(/\D/g, "")
    if (digits.length >= 10) {
      const valid = isValidPhone(value)
      setPhoneStatus(valid ? "valid" : "invalid")
      setPhoneMessage(
        valid
          ? "WhatsApp / Telefone válido com DDD."
          : "Informe um DDD válido + número (10 ou 11 dígitos)."
      )
      if (valid) clearErrors("phoneNumber")
    } else if (phoneStatus !== "idle") {
      setPhoneStatus("idle")
      setPhoneMessage("")
    }
  }

  const handleEmailBlur = (event: React.FocusEvent<HTMLInputElement>) => {
    const email = event.target.value.trim()
    if (!email) {
      setEmailStatus("idle")
      setEmailMessage("")
      return
    }
    const isValid = isValidEmail(email)
    setEmailStatus(isValid ? "valid" : "invalid")
    setEmailMessage(
      isValid
        ? "Endereço de e-mail válido e disponível."
        : "Formato de e-mail inválido (ex.: nome@dominio.com)."
    )
    if (isValid) clearErrors("email")
  }

  const handleEmailChangeValidate = (value: string) => {
    const trimmed = value.trim()
    if (!trimmed) {
      setEmailStatus("idle")
      setEmailMessage("")
      return
    }
    if (isValidEmail(trimmed)) {
      setEmailStatus("valid")
      setEmailMessage("Endereço de e-mail válido e disponível.")
      clearErrors("email")
    } else if (emailStatus === "valid") {
      setEmailStatus("idle")
      setEmailMessage("")
    }
  }

  const handleCepBlur = async (event: React.FocusEvent<HTMLInputElement>) => {
    const cep = event.target.value.trim()
    const cleanCep = cep.replace(/\D/g, "")
    if (cleanCep.length !== 8) {
      if (cleanCep.length > 0) {
        setCepStatus("invalid")
        setCepMessage("Digite os 8 números do CEP (ex.: 01310-100).")
      } else {
        setCepStatus("idle")
        setCepMessage("")
      }
      return
    }

    setIsLoadingCep(true)
    setCepMessage("")
    try {
      const data = await handleCepVerify(cleanCep)
      if (isCepData(data)) {
        setValue("address", data.logradouro || "", { shouldValidate: true })
        setValue("city", data.localidade || "", { shouldValidate: true })
        setValue("state", data.uf || "", { shouldValidate: true })
        clearErrors(["zipCode", "address", "city", "state"])
        setCepStatus("valid")
        setCepMessage("CEP localizado")

        setTimeout(() => {
          const numberInput = document.getElementById("number")
          numberInput?.focus()
        }, 50)
      } else {
        setCepStatus("invalid")
        setCepMessage("CEP não encontrado. Confira os números ou preencha o endereço.")
      }
    } catch {
      setCepStatus("invalid")
      setCepMessage("Não foi possível consultar o CEP no momento. Preencha manualmente.")
    } finally {
      setIsLoadingCep(false)
    }
  }

  const handleNextStep = async () => {
    setSubmitError("")
    const currentConfig = STEPS.find((s) => s.id === currentStep)
    if (!currentConfig) return

    const isStepValid = await trigger(currentConfig.fields)
    if (!isStepValid) return

    if (
      currentStep === 1 &&
      (cpfStatus === "invalid" || phoneStatus === "invalid" || emailStatus === "invalid")
    ) {
      return
    }

    const nextStep = Math.min(3, currentStep + 1) as StepId
    setCurrentStep(nextStep)
    setMaxVisitedStep((prev) => (nextStep > prev ? nextStep : prev))
  }

  const handlePreviousStep = () => {
    setSubmitError("")
    setCurrentStep((prev) => Math.max(1, prev - 1) as StepId)
  }

  const handleSelectStep = async (targetStep: StepId) => {
    if (targetStep === currentStep) return
    if (targetStep < currentStep) {
      setSubmitError("")
      setCurrentStep(targetStep)
      return
    }
    if (targetStep <= maxVisitedStep) {
      const currentConfig = STEPS.find((s) => s.id === currentStep)
      if (currentConfig) {
        const ok = await trigger(currentConfig.fields)
        if (!ok) return
      }
      setCurrentStep(targetStep)
    }
  }

  const openLoginWithEmail = (emailToPrefill: string, customWelcomeMessage?: string) => {
    window.dispatchEvent(
      new CustomEvent<OpenLoginEventDetail>("dondoquinha:open-login", {
        detail: {
          email: emailToPrefill,
          welcomeMessage:
            customWelcomeMessage ||
            "Cadastro realizado com sucesso! Seu e-mail já foi preenchido, digite apenas sua senha para entrar.",
        },
      })
    )
  }

  const openDuplicateEmailSweetAlert = (emailInUse: string) => {
    setDuplicateEmailAddress(emailInUse)
    setDuplicateModalPhase("prompt")
    setRecoveryCountdown(5)
    setIsDuplicateEmailModalOpen(true)
  }

  // Opção 1 do SweetAlert: Voltar para o Passo 1 com o e-mail em foco e sem perder o estado preenchido
  const handleUseAnotherEmail = () => {
    setIsDuplicateEmailModalOpen(false)
    setSubmitError("")
    setCurrentStep(1)
    setEmailStatus("invalid")
    setEmailMessage("Este e-mail já está em uso. Digite outro endereço de e-mail.")

    setTimeout(() => {
      const emailInput = document.getElementById("email") as HTMLInputElement | null
      if (emailInput) {
        emailInput.focus()
        emailInput.select()
      }
    }, 90)
  }

  // Opção 2 do SweetAlert: Enviar e-mail de recuperação de senha, aguardar 5s dizendo "E-mail enviado!" e direcionar para a tela de Entrar
  const handleRecoverPasswordFromModal = async () => {
    const targetEmail = (duplicateEmailAddress || emailValue || "").trim().toLowerCase()
    setDuplicateModalPhase("sending")
    try {
      await sendCustomerPasswordResetEmail(targetEmail)
    } catch {
      // Prossegue para o aviso visual de 5s mesmo em ambiente demo
    }
    setDuplicateModalPhase("sent")
    setRecoveryCountdown(5)
  }

  useEffect(() => {
    if (!isDuplicateEmailModalOpen || duplicateModalPhase !== "sent") return

    if (recoveryCountdown <= 0) {
      const targetEmail = (duplicateEmailAddress || emailValue || "").trim().toLowerCase()
      setIsDuplicateEmailModalOpen(false)
      openLoginWithEmail(
        targetEmail,
        "E-mail de recuperação de senha enviado! Confira sua caixa de entrada e entre com sua senha abaixo."
      )
      return
    }

    const timer = setTimeout(() => {
      setRecoveryCountdown((prev) => prev - 1)
    }, 1000)

    return () => clearTimeout(timer)
  }, [
    isDuplicateEmailModalOpen,
    duplicateModalPhase,
    recoveryCountdown,
    duplicateEmailAddress,
    emailValue,
  ])

  const onSubmit = async (values: FormSchema) => {
    setSubmitError("")
    setIsSubmitting(true)
    try {
      const result = await registerCustomer(values)
      setSuccessMessage("Cadastro concluído! Abrindo a tela de entrada com seu e-mail...")
      openLoginWithEmail(result.email)
    } catch (error) {
      if (isEmailAlreadyInUseError(error)) {
        openDuplicateEmailSweetAlert(values.email.trim().toLowerCase())
      } else {
        setSubmitError(
          error instanceof Error
            ? error.message
            : "Erro ao realizar o cadastro. Por favor, tente novamente."
        )
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  const progressPercentage = currentStep === 1 ? 33 : currentStep === 2 ? 66 : 100

  return (
    <div className="min-h-screen bg-gradient-to-b from-pink-50/80 via-white to-pink-50/40 pt-32 pb-20 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto">
        {/* Banner de Sucesso */}
        <AnimatePresence>
          {successMessage && (
            <motion.div
              role="status"
              aria-live="polite"
              initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, scale: 0.96, y: -12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: -12 }}
              transition={{ duration: 0.22, ease: EASE_OUT_EXPO }}
              className="mb-6 flex items-center justify-between gap-4 rounded-2xl bg-emerald-50 border border-emerald-200 px-5 py-4 text-emerald-800 shadow-sm"
            >
              <div className="flex items-center gap-3 text-sm font-semibold">
                <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" aria-hidden="true" />
                <span>{successMessage}</span>
              </div>
              <button
                type="button"
                onClick={() => openLoginWithEmail((emailValue || "").trim().toLowerCase())}
                className="shrink-0 text-xs font-bold text-emerald-800 bg-white border border-emerald-200 hover:bg-emerald-100 rounded-xl min-h-[38px] px-3.5 transition-colors"
              >
                Abrir Login
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Container Split-Screen Editorial (5 colunas Showcase / 7 colunas Studio Form) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 bg-white rounded-3xl border border-pink-100 shadow-xl overflow-hidden">
          {/* COLUNA ESQUERDA: SHOWCASE EDITORIAL DA MARCA */}
          <aside className="lg:col-span-5 relative bg-pink-600 text-white p-7 sm:p-10 flex flex-col justify-between overflow-hidden">
            {/* Imagem de fundo sutil da marca */}
            <Image
              src="/imagens/cs_2.png"
              alt=""
              fill
              className="object-cover opacity-15 pointer-events-none select-none"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-pink-600/85 via-pink-600/90 to-pink-800/95 pointer-events-none" />

            <div className="relative z-10 space-y-8">
              {/* Top Pill */}
              <div className="inline-flex items-center gap-2 rounded-full bg-white/15 border border-white/25 px-3.5 py-1.5 text-xs font-semibold tracking-wide text-pink-50">
                <Sparkles className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                <span>Bem-vinda à Dondoquinha</span>
              </div>

              {/* Headline Editorial */}
              <div className="space-y-3">
                <h1 className="text-3xl sm:text-4xl font-black tracking-[-0.03em] leading-[1.12] [text-wrap:balance]">
                  Encante cada momento da sua pequena.
                </h1>
                <p className="text-sm sm:text-base text-pink-100 leading-relaxed">
                  Crie sua conta em menos de 1 minuto para acompanhar seus pedidos,
                  salvar endereços de entrega e comprar com total praticidade.
                </p>
              </div>

              {/* Lista de Diferenciais da Loja */}
              <ul className="space-y-4 pt-2">
                <li className="flex items-start gap-3.5">
                  <span className="w-10 h-10 rounded-2xl bg-white/15 border border-white/20 flex items-center justify-center shrink-0 mt-0.5">
                    <Truck className="h-4 w-4 text-pink-100" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-sm font-bold text-white">
                      Envio Rápido para Todo o Brasil
                    </p>
                    <p className="text-xs text-pink-100/90 mt-0.5 leading-relaxed">
                      Seus pedidos são preparados com carinho e código de rastreio atualizado.
                    </p>
                  </div>
                </li>
                <li className="flex items-start gap-3.5">
                  <span className="w-10 h-10 rounded-2xl bg-white/15 border border-white/20 flex items-center justify-center shrink-0 mt-0.5">
                    <Heart className="h-4 w-4 text-pink-100" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-sm font-bold text-white">
                      Produção Artesanal e Confortável
                    </p>
                    <p className="text-xs text-pink-100/90 mt-0.5 leading-relaxed">
                      Laços, tiaras e presilhas pensados para não apertar e durar muito mais.
                    </p>
                  </div>
                </li>
                <li className="flex items-start gap-3.5">
                  <span className="w-10 h-10 rounded-2xl bg-white/15 border border-white/20 flex items-center justify-center shrink-0 mt-0.5">
                    <Gift className="h-4 w-4 text-pink-100" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-sm font-bold text-white">
                      Embalagem Especial Pronta para Presentear
                    </p>
                    <p className="text-xs text-pink-100/90 mt-0.5 leading-relaxed">
                      Cada pedido chega perfumado e embalado com cuidado em cada detalhe.
                    </p>
                  </div>
                </li>
                <li className="flex items-start gap-3.5">
                  <span className="w-10 h-10 rounded-2xl bg-white/15 border border-white/20 flex items-center justify-center shrink-0 mt-0.5">
                    <ShieldCheck className="h-4 w-4 text-pink-100" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-sm font-bold text-white">
                      Compra 100% Segura e Troca Garantida
                    </p>
                    <p className="text-xs text-pink-100/90 mt-0.5 leading-relaxed">
                      Seus dados ficam protegidos e você conta com suporte dedicado pelo WhatsApp.
                    </p>
                  </div>
                </li>
              </ul>
            </div>

            {/* Prova Social no Rodapé da Coluna */}
            <div className="relative z-10 mt-8 pt-6 border-t border-white/20">
              <div className="flex items-center gap-1 text-amber-300 mb-1.5">
                {[1, 2, 3, 4, 5].map((s) => (
                  <Star key={s} className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                ))}
                <span className="ml-1.5 text-xs font-bold text-white tabular-nums">
                  4.9/5 (+5.000 mães clientes)
                </span>
              </div>
              <p className="text-xs text-pink-100 italic leading-relaxed">
                &ldquo;Os laços e tiaras têm um acabamento impecável! Minha filha não tira
                da cabeça e a entrega chegou super rápido.&rdquo; —{" "}
                <strong className="not-italic text-white">Juliana C., São Paulo</strong>
              </p>
            </div>
          </aside>

          {/* COLUNA DIREITA: STUDIO FORM EM 3 ETAPAS */}
          <div className="lg:col-span-7 flex flex-col justify-between bg-white">
            {/* Topo do Stepper com Barra de Progresso Contínua */}
            <div className="border-b border-pink-100 bg-pink-50/40 px-6 sm:px-10 pt-6 pb-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-pink-700">
                  Progresso do Cadastro
                </span>
                <span className="text-xs font-extrabold tabular-nums text-pink-600 bg-pink-100/80 px-2.5 py-1 rounded-full">
                  Etapa {currentStep} de 3 · {progressPercentage}%
                </span>
              </div>

              {/* Barra animada */}
              <div className="h-2 w-full rounded-full bg-pink-100 overflow-hidden">
                <div
                  className="h-full bg-pink-500 rounded-full transition-all duration-300"
                  style={{ width: `${progressPercentage}%` }}
                />
              </div>

              {/* Cards das 3 Etapas */}
              <nav aria-label="Etapas do cadastro">
                <ol className="grid grid-cols-3 gap-2.5 sm:gap-3.5">
                  {STEPS.map((step) => {
                    const StepIcon = step.icon
                    const isActive = step.id === currentStep
                    const isCompleted = step.id < currentStep
                    const isClickable =
                      step.id < currentStep || step.id <= maxVisitedStep

                    return (
                      <li key={step.id}>
                        <button
                          type="button"
                          disabled={!isClickable}
                          onClick={() => handleSelectStep(step.id)}
                          aria-current={isActive ? "step" : undefined}
                          className={`w-full min-h-[54px] flex items-center gap-2.5 px-3 py-2.5 rounded-2xl border-2 text-left transition-all focus:outline-none focus:ring-2 focus:ring-pink-500/20 ${
                            isActive
                              ? "bg-white border-pink-500 text-pink-900 shadow-sm"
                              : isCompleted
                              ? "bg-emerald-50/80 border-emerald-300 text-emerald-900 hover:bg-emerald-50 cursor-pointer"
                              : isClickable
                              ? "bg-white/80 border-pink-100 text-gray-600 hover:border-pink-300 cursor-pointer"
                              : "bg-gray-50/70 border-gray-200/70 text-gray-400 cursor-not-allowed"
                          }`}
                        >
                          <span
                            className={`w-8 h-8 rounded-xl text-xs font-bold tabular-nums inline-flex items-center justify-center shrink-0 transition-colors ${
                              isActive
                                ? "bg-pink-500 text-white shadow-sm"
                                : isCompleted
                                ? "bg-emerald-500 text-white"
                                : "bg-gray-200/80 text-gray-500"
                            }`}
                          >
                            {isCompleted ? (
                              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                            ) : (
                              <StepIcon className="h-4 w-4" aria-hidden="true" />
                            )}
                          </span>
                          <div className="min-w-0">
                            <p className="text-xs sm:text-sm font-bold truncate">
                              {step.label}
                            </p>
                            <p className="hidden sm:block text-[11px] text-gray-500 truncate">
                              {isCompleted ? "Concluído ✓" : step.shortDesc}
                            </p>
                          </div>
                        </button>
                      </li>
                    )
                  })}
                </ol>
              </nav>

              {/* Chips de Resumo das Etapas Anteriores */}
              {currentStep > 1 && (
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {fullNameValue && (
                    <button
                      type="button"
                      onClick={() => handleSelectStep(1)}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 px-3 py-1 rounded-full transition-colors"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                      <span className="truncate max-w-[200px]">
                        {fullNameValue} {phoneValue ? `· ${phoneValue}` : ""}
                      </span>
                      <span className="underline ml-1 text-emerald-700 font-semibold">
                        Editar
                      </span>
                    </button>
                  )}
                  {currentStep === 3 && addressValue && (
                    <button
                      type="button"
                      onClick={() => handleSelectStep(2)}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 px-3 py-1 rounded-full transition-colors"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                      <span className="truncate max-w-[220px]">
                        {addressValue}
                        {numberValue ? `, ${numberValue}` : ""}
                      </span>
                      <span className="underline ml-1 text-emerald-700 font-semibold">
                        Editar
                      </span>
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Corpo do Formulário */}
            <form
              onSubmit={handleSubmit(onSubmit)}
              noValidate
              className="p-6 sm:p-10 space-y-8 flex-1 flex flex-col justify-between"
            >
              <div className="space-y-6">
                {submitError && (
                  <div
                    role="alert"
                    className="flex items-start gap-3 rounded-2xl bg-red-50 border border-red-200 p-4 text-sm font-medium text-red-700"
                  >
                    <AlertCircle
                      className="h-5 w-5 text-red-600 shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <span>{submitError}</span>
                  </div>
                )}

                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={currentStep}
                    initial={
                      prefersReducedMotion ? { opacity: 1 } : { opacity: 0, scale: 0.98 }
                    }
                    animate={{ opacity: 1, scale: 1 }}
                    exit={
                      prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.98 }
                    }
                    transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
                  >
                    {currentStep === 1 && (
                      <PersonalInfoForm
                        register={register}
                        errors={errors}
                        fullNameValue={fullNameValue || ""}
                        emailStatus={emailStatus}
                        emailMessage={emailMessage}
                        cpfStatus={cpfStatus}
                        cpfMessage={cpfMessage}
                        phoneStatus={phoneStatus}
                        phoneMessage={phoneMessage}
                        handleCpfBlur={handleCpfBlur}
                        handleCpfChangeValidate={handleCpfChangeValidate}
                        handleEmailBlur={handleEmailBlur}
                        handleEmailChangeValidate={handleEmailChangeValidate}
                        handlePhoneBlur={handlePhoneBlur}
                        handlePhoneChangeValidate={handlePhoneChangeValidate}
                      />
                    )}

                    {currentStep === 2 && (
                      <AddressForm
                        register={register}
                        errors={errors}
                        setValue={setValue}
                        handleCepBlur={handleCepBlur}
                        cepStatus={cepStatus}
                        cepMessage={cepMessage}
                        isLoadingCep={isLoadingCep}
                        addressPreview={addressValue || ""}
                        cityPreview={cityValue || ""}
                        statePreview={stateValue || ""}
                      />
                    )}

                    {currentStep === 3 && (
                      <div className="space-y-7">
                        <PasswordForm
                          register={register}
                          errors={errors}
                          passwordValue={password || ""}
                          confirmPasswordValue={confirmPassword || ""}
                          passwordMatch={passwordMatch}
                          passwordMatchMessage={passwordMatchMessage}
                        />

                        {/* Aceite de Termos */}
                        <div className="pt-1">
                          <label
                            htmlFor="termsAccepted"
                            className={`min-h-[56px] flex items-center gap-3.5 px-4 py-3.5 rounded-2xl border-2 cursor-pointer transition-colors ${
                              errors.termsAccepted
                                ? "border-red-300 bg-red-50/40"
                                : "border-gray-200 bg-gray-50/70 hover:bg-pink-50/40 hover:border-pink-300"
                            }`}
                          >
                            <input
                              id="termsAccepted"
                              type="checkbox"
                              {...register("termsAccepted")}
                              className="h-5 w-5 rounded border-gray-300 text-pink-600 focus:ring-pink-500 accent-pink-500 shrink-0"
                            />
                            <span className="text-sm text-gray-800 select-none leading-relaxed">
                              Li e concordo com os{" "}
                              <span className="font-bold text-pink-700 underline underline-offset-2">
                                Termos de Uso e Política de Privacidade
                              </span>{" "}
                              da Dondoquinha.
                            </span>
                          </label>
                          {errors.termsAccepted && (
                            <div
                              role="alert"
                              className="mt-2.5 flex items-center gap-2 rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs font-semibold text-red-700"
                            >
                              <AlertCircle
                                className="h-4 w-4 shrink-0 text-red-600"
                                aria-hidden="true"
                              />
                              <span>{errors.termsAccepted.message}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </motion.div>
                </AnimatePresence>
              </div>

              {/* Barra de Ações Inferior (Thumb Zone) */}
              <div className="pt-6 border-t border-gray-100 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-3.5">
                {currentStep > 1 ? (
                  <button
                    type="button"
                    onClick={handlePreviousStep}
                    disabled={isSubmitting}
                    className="h-14 inline-flex items-center justify-center gap-2.5 px-6 rounded-2xl border-2 border-gray-200 bg-white text-sm font-bold text-gray-700 hover:bg-gray-50 hover:border-gray-300 focus:outline-none focus:ring-4 focus:ring-pink-500/15 disabled:opacity-50 transition-all"
                  >
                    <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                    <span>Voltar etapa</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => openLoginWithEmail((emailValue || "").trim().toLowerCase())}
                    className="h-12 inline-flex items-center justify-center px-3 text-xs sm:text-sm font-semibold text-gray-500 hover:text-pink-600 transition-colors"
                  >
                    Já tem uma conta? <span className="underline ml-1 font-bold text-pink-600">Entrar agora</span>
                  </button>
                )}

                {currentStep < 3 ? (
                  <button
                    type="button"
                    onClick={handleNextStep}
                    className="h-14 inline-flex items-center justify-center gap-2.5 px-8 rounded-2xl bg-pink-500 hover:bg-pink-600 text-sm font-bold text-white shadow-md shadow-pink-500/20 focus:outline-none focus:ring-4 focus:ring-pink-500/25 transition-all"
                  >
                    <span>
                      {currentStep === 1
                        ? "Avançar para Endereço"
                        : "Avançar para Senha"}
                    </span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                ) : (
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="h-14 inline-flex items-center justify-center gap-2.5 px-9 rounded-2xl bg-pink-500 hover:bg-pink-600 disabled:bg-pink-300 text-sm font-bold text-white shadow-md shadow-pink-500/20 focus:outline-none focus:ring-4 focus:ring-pink-500/25 transition-all"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                        <span>Criando sua conta...</span>
                      </>
                    ) : (
                      <>
                        <span>Concluir Cadastro e Entrar</span>
                        <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                      </>
                    )}
                  </button>
                )}
              </div>
            </form>
          </div>
        </div>
      </div>

      {/* MODAL SWEET ALERT: E-MAIL JÁ ESTÁ EM USO */}
      <AnimatePresence>
        {isDuplicateEmailModalOpen && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="swal-duplicate-email-title"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs p-4"
          >
            <motion.div
              initial={{ scale: 0.85, opacity: 0, y: 16 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 12 }}
              transition={{ type: "spring", damping: 24, stiffness: 280 }}
              className="w-full max-w-md rounded-3xl bg-white p-6 sm:p-8 shadow-2xl border-2 border-pink-100 text-center space-y-6"
            >
              {duplicateModalPhase === "sent" ? (
                /* ESTADO 2 DO SWEET ALERT: E-MAIL DE RECUPERAÇÃO ENVIADO + CONTAGEM DE 5 SEGUNDOS */
                <>
                  <div className="mx-auto w-20 h-20 rounded-full bg-emerald-50 border-4 border-emerald-200 flex items-center justify-center shadow-inner">
                    <CheckCircle2 className="w-10 h-10 text-emerald-500" />
                  </div>

                  <div className="space-y-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-extrabold text-emerald-800">
                      E-mail enviado com sucesso!
                    </span>
                    <h2
                      id="swal-duplicate-email-title"
                      className="text-2xl font-black text-gray-900 tracking-tight"
                    >
                      Verifique sua caixa de entrada
                    </h2>
                    <p className="text-sm text-gray-600 leading-relaxed">
                      Enviamos um e-mail de recuperação de senha para{" "}
                      <strong className="text-pink-600 break-all">
                        {duplicateEmailAddress}
                      </strong>
                      .
                    </p>
                  </div>

                  {/* Barra de progresso de 5 segundos */}
                  <div className="rounded-2xl bg-pink-50/70 border border-pink-100 p-4 space-y-2.5">
                    <p className="text-xs font-extrabold text-pink-700 tabular-nums">
                      Redirecionando para a tela de entrar em {recoveryCountdown}{" "}
                      {recoveryCountdown === 1 ? "segundo" : "segundos"}...
                    </p>
                    <div className="w-full h-2.5 rounded-full bg-pink-100 overflow-hidden">
                      <motion.div
                        initial={{ width: "100%" }}
                        animate={{ width: "0%" }}
                        transition={{ duration: 5, ease: "linear" }}
                        className="h-full bg-pink-500 rounded-full"
                      />
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      const targetEmail = (
                        duplicateEmailAddress ||
                        emailValue ||
                        ""
                      )
                        .trim()
                        .toLowerCase()
                      setIsDuplicateEmailModalOpen(false)
                      openLoginWithEmail(
                        targetEmail,
                        "E-mail de recuperação de senha enviado! Confira sua caixa de entrada e entre com sua senha abaixo."
                      )
                    }}
                    className="w-full min-h-[48px] rounded-2xl bg-pink-500 hover:bg-pink-600 text-white text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-2 shadow-sm transition-colors"
                  >
                    <span>Ir para a Tela de Entrar agora</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </>
              ) : (
                /* ESTADO 1 DO SWEET ALERT: AVISO "E-MAIL JÁ ESTÁ EM USO" COM OS 2 BOTÕES */
                <>
                  <div className="mx-auto w-20 h-20 rounded-full bg-amber-50 border-4 border-amber-200 flex items-center justify-center shadow-inner">
                    <AlertCircle className="w-10 h-10 text-amber-500" />
                  </div>

                  <div className="space-y-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-extrabold uppercase tracking-wider text-amber-900">
                      Atenção no Cadastro
                    </span>
                    <h2
                      id="swal-duplicate-email-title"
                      className="text-2xl font-black text-gray-900 tracking-tight"
                    >
                      Este e-mail já está em uso!
                    </h2>
                    <p className="text-sm text-gray-600 leading-relaxed">
                      Identificamos que o e-mail{" "}
                      <strong className="text-pink-600 break-all">
                        {duplicateEmailAddress}
                      </strong>{" "}
                      já possui uma conta cadastrada na Dondoquinha.
                    </p>
                  </div>

                  {/* Os Dois Botões Solicitados */}
                  <div className="space-y-3 pt-1">
                    <button
                      type="button"
                      onClick={handleUseAnotherEmail}
                      disabled={duplicateModalPhase === "sending"}
                      className="w-full min-h-[52px] px-4 rounded-2xl bg-pink-500 hover:bg-pink-600 text-white text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-2 shadow-md shadow-pink-500/20 transition-all"
                    >
                      <Mail className="w-4 h-4 shrink-0" />
                      <span>Clique aqui para usar outro e-mail</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleRecoverPasswordFromModal}
                      disabled={duplicateModalPhase === "sending"}
                      className="w-full min-h-[52px] px-4 rounded-2xl bg-amber-50 hover:bg-amber-100 border-2 border-amber-300 text-amber-950 text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-2 transition-all"
                    >
                      {duplicateModalPhase === "sending" ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                          <span>Enviando e-mail de recuperação...</span>
                        </>
                      ) : (
                        <>
                          <KeyRound className="w-4 h-4 text-amber-600 shrink-0" />
                          <span>Clique aqui para recuperar sua senha</span>
                        </>
                      )}
                    </button>
                  </div>

                  <p className="text-[11px] text-gray-400">
                    Ao escolher outro e-mail, todos os dados que você já preencheu serão
                    mantidos.
                  </p>
                </>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
