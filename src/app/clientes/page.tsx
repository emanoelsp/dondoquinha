"use client"

import type React from "react"
import { useState, useEffect } from "react"
import Link from "next/link"
import Image from "next/image"
import { useRouter } from "next/navigation"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"
import { motion, AnimatePresence, useReducedMotion } from "framer-motion"
import {
  User,
  Mail,
  CreditCard,
  Phone,
  Calendar,
  MapPin,
  Home,
  Hash,
  Building2,
  Map,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  Package,
  ShoppingCart,
  Trash2,
  Loader2,
  ExternalLink,
  ShieldCheck,
  Save,
  ChevronDown,
  ChevronUp,
  Edit3,
} from "lucide-react"
import { isValidBrazilianCpf } from "./utilitarios/validacpf"
import { handleCepVerify } from "./utilitarios/verificacep"
import {
  maskCPF,
  maskPhone,
  maskCEP,
  isValidEmail,
  isValidPhone,
  isCepData,
} from "./utilitarios/mascaras"
import {
  subscribeToAuthState,
  getCustomerProfile,
  updateCustomerProfile,
  deleteCustomerAccount,
  DEFAULT_CUSTOMER_PROFILE,
} from "../../services/clienteService"

const profileSchema = z.object({
  fullName: z
    .string()
    .min(2, { message: "Informe seu nome e sobrenome." })
    .regex(/^[a-zA-ZÀ-ÿ\s]+$/, { message: "O nome deve conter apenas letras." }),
  email: z.string().email({ message: "Informe um endereço de e-mail válido." }),
  cpf: z
    .string()
    .regex(/^\d{3}\.\d{3}\.\d{3}-\d{2}$/, {
      message: "Formato esperado: 000.000.000-00",
    })
    .refine((val) => isValidBrazilianCpf(val), {
      message: "CPF inválido. Verifique os dígitos.",
    }),
  phoneNumber: z.string().refine((val) => isValidPhone(val), {
    message: "Informe um WhatsApp/Telefone válido com DDD.",
  }),
  birthDate: z.string().optional(),
  zipCode: z.string().regex(/^\d{5}-\d{3}$/, {
    message: "Formato esperado: 00000-000",
  }),
  address: z.string().min(3, { message: "Informe a rua ou avenida." }),
  number: z.string().min(1, { message: "Informe o número." }),
  complement: z.string().optional(),
  city: z.string().min(2, { message: "Informe a cidade." }),
  state: z.string().length(2, { message: "Use a sigla do estado (ex.: SP)." }),
})

type ProfileSchema = z.infer<typeof profileSchema>
type ActiveSection = "pessoal" | "endereco"

const EASE_OUT_EXPO: [number, number, number, number] = [0.23, 1, 0.32, 1]

export default function CustomerProfile() {
  const prefersReducedMotion = useReducedMotion()
  const router = useRouter()

  const [activeSection, setActiveSection] = useState<ActiveSection>("pessoal")
  const [isSummaryExpanded, setIsSummaryExpanded] = useState(false)
  const [isPersonalCardCompact, setIsPersonalCardCompact] = useState(false)
  const [isAddressCardCompact, setIsAddressCardCompact] = useState(false)

  const [currentUid, setCurrentUid] = useState<string | null>(null)
  const [isLoadingProfile, setIsLoadingProfile] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isLoadingCep, setIsLoadingCep] = useState(false)
  const [cepStatus, setCepStatus] = useState<"idle" | "valid" | "invalid">("valid")
  const [cepMessage, setCepMessage] = useState("Endereço verificado")
  const [feedbackBanner, setFeedbackBanner] = useState<{
    type: "success" | "error"
    message: string
  } | null>(null)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    clearErrors,
    formState: { errors },
  } = useForm<ProfileSchema>({
    resolver: zodResolver(profileSchema),
    mode: "onChange",
    defaultValues: {
      fullName: DEFAULT_CUSTOMER_PROFILE.fullName,
      email: DEFAULT_CUSTOMER_PROFILE.email,
      cpf: DEFAULT_CUSTOMER_PROFILE.cpf,
      phoneNumber: DEFAULT_CUSTOMER_PROFILE.phoneNumber,
      birthDate: DEFAULT_CUSTOMER_PROFILE.birthDate,
      zipCode: DEFAULT_CUSTOMER_PROFILE.zipCode,
      address: DEFAULT_CUSTOMER_PROFILE.address,
      number: DEFAULT_CUSTOMER_PROFILE.number,
      complement: DEFAULT_CUSTOMER_PROFILE.complement,
      city: DEFAULT_CUSTOMER_PROFILE.city,
      state: DEFAULT_CUSTOMER_PROFILE.state,
    },
  })

  const fullNameValue = watch("fullName")
  const emailValue = watch("email")
  const cpfValue = watch("cpf")
  const phoneValue = watch("phoneNumber")
  const birthDateValue = watch("birthDate")
  const addressValue = watch("address")
  const numberValue = watch("number")
  const complementValue = watch("complement")
  const cityValue = watch("city")
  const stateValue = watch("state")
  const zipCodeValue = watch("zipCode")

  useEffect(() => {
    const unsubscribe = subscribeToAuthState(async (user) => {
      setCurrentUid(user?.uid || null)
      const data = await getCustomerProfile(user?.uid, user?.email)
      reset({
        fullName: data.fullName,
        email: data.email,
        cpf: data.cpf,
        phoneNumber: data.phoneNumber,
        birthDate: data.birthDate || "1992-05-14",
        zipCode: data.zipCode,
        address: data.address,
        number: data.number,
        complement: data.complement,
        city: data.city,
        state: data.state,
      })
      setIsLoadingProfile(false)
    })

    return () => unsubscribe()
  }, [reset])

  useEffect(() => {
    if (!feedbackBanner) return
    const timer = setTimeout(() => setFeedbackBanner(null), 5000)
    return () => clearTimeout(timer)
  }, [feedbackBanner])

  const handleCepLookup = async (rawCep: string) => {
    const cleanCep = rawCep.replace(/\D/g, "")
    if (cleanCep.length !== 8) {
      setCepStatus("invalid")
      setCepMessage("Digite os 8 dígitos do CEP (ex.: 01310-100).")
      return
    }

    setIsLoadingCep(true)
    try {
      const data = await handleCepVerify(cleanCep)
      if (isCepData(data)) {
        setValue("address", data.logradouro || "", { shouldValidate: true })
        setValue("city", data.localidade || "", { shouldValidate: true })
        setValue("state", data.uf || "", { shouldValidate: true })
        clearErrors(["zipCode", "address", "city", "state"])
        setCepStatus("valid")
        setCepMessage("CEP localizado")
      } else {
        setCepStatus("invalid")
        setCepMessage("CEP não encontrado. Verifique os números informados.")
      }
    } catch {
      setCepStatus("invalid")
      setCepMessage("Não foi possível consultar o CEP agora. Preencha manualmente.")
    } finally {
      setIsLoadingCep(false)
    }
  }

  const onSubmit = async (values: ProfileSchema) => {
    setIsSubmitting(true)
    setFeedbackBanner(null)
    try {
      await updateCustomerProfile(currentUid, values)
      setFeedbackBanner({
        type: "success",
        message:
          activeSection === "pessoal"
            ? "Seus dados pessoais foram salvos com sucesso!"
            : "Seu endereço de entrega foi atualizado com sucesso!",
      })
    } catch {
      setFeedbackBanner({
        type: "error",
        message: "Não foi possível salvar as alterações. Tente novamente.",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDeleteAccount = async () => {
    await deleteCustomerAccount(currentUid)
    setShowDeleteConfirm(false)
    router.push("/")
  }

  const initials =
    (fullNameValue || "Cliente Dondoquinha")
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() || "")
      .join("") || "DD"

  const isNameValid = !errors.fullName && (fullNameValue || "").trim().length >= 3
  const isCpfValid = !errors.cpf && isValidBrazilianCpf(cpfValue || "")
  const isPhoneValid = !errors.phoneNumber && isValidPhone(phoneValue || "")
  const isEmailValid = !errors.email && isValidEmail(emailValue || "")

  const baseInputClasses =
    "block w-full h-14 pl-14 pr-11 text-base sm:text-sm font-medium text-gray-900 border-2 rounded-2xl transition-all duration-200 placeholder:text-gray-400 focus:outline-none focus:ring-4"

  const getFieldStateClasses = (hasErr: boolean, isValid: boolean) => {
    if (hasErr) {
      return "border-red-400 bg-red-50/40 focus:bg-white focus:border-red-500 focus:ring-red-500/15"
    }
    if (isValid) {
      return "border-emerald-400 bg-emerald-50/25 focus:bg-white focus:border-emerald-500 focus:ring-emerald-500/15"
    }
    return "border-gray-200/90 bg-gray-50/70 hover:bg-white hover:border-pink-300 focus:bg-white focus:border-pink-500 focus:ring-pink-500/15"
  }

  const getIconBadgeClasses = (hasErr: boolean, isValid: boolean) => {
    if (hasErr) return "bg-red-100 text-red-600 border-red-200"
    if (isValid) return "bg-emerald-100 text-emerald-600 border-emerald-200"
    return "bg-pink-50 text-pink-500 border-pink-100 group-focus-within:bg-pink-500 group-focus-within:text-white group-focus-within:border-pink-500"
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-pink-50/80 via-white to-pink-50/40 pt-24 sm:pt-32 pb-28 sm:pb-20 px-3 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto space-y-5 sm:space-y-6">
        {/* Notificação de Sucesso ou Erro */}
        <AnimatePresence>
          {feedbackBanner && (
            <motion.div
              role="status"
              aria-live="polite"
              initial={
                prefersReducedMotion ? { opacity: 1 } : { opacity: 0, scale: 0.96, y: -12 }
              }
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={
                prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: -12 }
              }
              transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
              className={`flex items-center justify-between gap-3 rounded-2xl border px-4 sm:px-5 py-3.5 shadow-xs ${
                feedbackBanner.type === "success"
                  ? "bg-emerald-50 border-emerald-200 text-emerald-900"
                  : "bg-red-50 border-red-200 text-red-900"
              }`}
            >
              <div className="flex items-center gap-3 text-xs sm:text-sm font-bold">
                {feedbackBanner.type === "success" ? (
                  <CheckCircle2
                    className="h-5 w-5 text-emerald-600 shrink-0"
                    aria-hidden="true"
                  />
                ) : (
                  <AlertCircle className="h-5 w-5 text-red-600 shrink-0" aria-hidden="true" />
                )}
                <span>{feedbackBanner.message}</span>
              </div>
              <button
                type="button"
                onClick={() => setFeedbackBanner(null)}
                className="min-h-[36px] px-2.5 text-xs font-bold underline opacity-80 hover:opacity-100"
              >
                Fechar
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* CARD SUPERIOR EDITORIAL DA CLIENTE (Compacto no Mobile + Expansível / Completo no Desktop) */}
        <section className="relative rounded-3xl bg-pink-600 text-white p-5 sm:p-7 shadow-xl overflow-hidden border border-pink-500">
          <Image
            src="/imagens/cs_2.png"
            alt=""
            fill
            className="object-cover opacity-15 pointer-events-none select-none"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-pink-600/95 via-pink-600/90 to-pink-800/95 pointer-events-none" />

          <div className="relative z-10 space-y-5">
            {/* Linha Principal: Avatar + Nome + Ações Rápidas + Botão SAIR */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-center gap-3.5 sm:gap-4 min-w-0">
                <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-white text-pink-600 font-black text-lg sm:text-xl flex items-center justify-center shadow-md shrink-0">
                  {initials}
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5 mb-1">
                    <span className="inline-flex items-center gap-1 text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-emerald-200 bg-emerald-400/20 border border-emerald-300/30 px-2.5 py-0.5 rounded-full">
                      <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                      Conta Verificada
                    </span>
                    <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-semibold text-pink-100 bg-white/15 px-2.5 py-0.5 rounded-full">
                      <Sparkles className="h-3 w-3 text-amber-300" />
                      Cliente Dondoquinha
                    </span>
                  </div>
                  <h1 className="text-lg sm:text-2xl font-black text-white truncate">
                    {fullNameValue || "Cliente Dondoquinha"}
                  </h1>
                  <p className="text-xs sm:text-sm text-pink-100 truncate">{emailValue}</p>
                </div>
              </div>

              {/* Botões de Ação com Área Segura de Clique (>= 44px) — Botão Sair fica exclusivamente no Menu Principal */}
              <div className="grid grid-cols-2 sm:flex items-center gap-2 sm:gap-2.5">
                <Link
                  href="/clientes/pedidos"
                  className="min-h-[44px] px-3.5 sm:px-4 rounded-2xl bg-white/15 hover:bg-white/25 border border-white/25 text-xs font-bold text-white flex items-center justify-center gap-1.5 transition-colors"
                >
                  <Package className="h-4 w-4 text-amber-300 shrink-0" />
                  <span>Pedidos</span>
                </Link>

                <Link
                  href="/carrinho"
                  className="min-h-[44px] px-3.5 sm:px-4 rounded-2xl bg-white/15 hover:bg-white/25 border border-white/25 text-xs font-bold text-white flex items-center justify-center gap-1.5 transition-colors"
                >
                  <ShoppingCart className="h-4 w-4 text-pink-200 shrink-0" />
                  <span>Carrinho</span>
                </Link>
              </div>
            </div>

            {/* Botão Mobile para Expandir/Suprimir o Resumo Rápido */}
            <div className="md:hidden pt-1 border-t border-white/15 flex items-center justify-between">
              <span className="text-xs text-pink-100 font-medium truncate">
                📍 {cityValue || "São Paulo"} / {stateValue || "SP"} · {phoneValue}
              </span>
              <button
                type="button"
                onClick={() => setIsSummaryExpanded(!isSummaryExpanded)}
                className="min-h-[38px] px-3 rounded-xl bg-white/15 text-xs font-bold text-white inline-flex items-center gap-1 shrink-0"
              >
                <span>{isSummaryExpanded ? "Ocultar resumo" : "Ver resumo"}</span>
                {isSummaryExpanded ? (
                  <ChevronUp className="w-3.5 h-3.5" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" />
                )}
              </button>
            </div>

            {/* Faixa de Cards de Resumo (Sempre visível no Desktop / Expansível no Mobile) */}
            <div
              className={`grid grid-cols-1 md:grid-cols-3 gap-3 pt-2 border-t border-white/20 ${
                isSummaryExpanded ? "grid" : "hidden md:grid"
              }`}
            >
              <div className="rounded-2xl bg-white/10 border border-white/20 p-3.5 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-pink-200">
                    CPF & WhatsApp
                  </p>
                  <p className="text-xs font-bold text-white truncate mt-0.5 tabular-nums">
                    {cpfValue || "---"} · {phoneValue || "---"}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setActiveSection("pessoal")
                    setIsPersonalCardCompact(false)
                  }}
                  className="min-h-[36px] px-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-[11px] font-bold text-white shrink-0"
                >
                  Editar
                </button>
              </div>

              <div className="rounded-2xl bg-white/10 border border-white/20 p-3.5 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-pink-200">
                    Endereço de Entrega
                  </p>
                  <p className="text-xs font-bold text-white truncate mt-0.5">
                    {addressValue || "Rua não informada"}
                    {numberValue ? `, ${numberValue}` : ""} ({cityValue}/{stateValue})
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setActiveSection("endereco")
                    setIsAddressCardCompact(false)
                  }}
                  className="min-h-[36px] px-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-[11px] font-bold text-white shrink-0"
                >
                  Alterar
                </button>
              </div>

              <div className="rounded-2xl bg-white/10 border border-white/20 p-3.5 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-pink-200">
                    Segurança da Conta
                  </p>
                  <p className="text-xs font-bold text-emerald-200 truncate mt-0.5 flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                    Sessão ativa e protegida
                  </p>
                </div>
                <span className="min-h-[32px] px-2.5 inline-flex items-center rounded-xl bg-emerald-400/20 border border-emerald-300/30 text-[11px] font-bold text-emerald-100 shrink-0">
                  Protegida
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* CARD PRINCIPAL DO FORMULÁRIO (Abas Grandes + Opção de Resumir/Expandir Card) */}
        <div className="bg-white rounded-3xl border border-pink-100 shadow-xl overflow-hidden">
          {/* Seletor de Abas com Área de Toque >= 56px */}
          <div className="border-b border-pink-100 bg-pink-50/40 p-4 sm:px-8 sm:py-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-pink-700">
                  Gerenciar Informações
                </span>
                <h2 className="text-lg sm:text-2xl font-extrabold text-gray-900 tracking-tight">
                  {activeSection === "pessoal"
                    ? "1. Dados Pessoais da Cliente"
                    : "2. Endereço de Entrega"}
                </h2>
              </div>

              {/* Botão de Suprimir / Expandir Card para Mobile UX */}
              <button
                type="button"
                onClick={() =>
                  activeSection === "pessoal"
                    ? setIsPersonalCardCompact(!isPersonalCardCompact)
                    : setIsAddressCardCompact(!isAddressCardCompact)
                }
                className="min-h-[42px] px-3.5 rounded-xl bg-white border border-pink-200 hover:bg-pink-50 text-xs font-bold text-pink-700 inline-flex items-center gap-1.5 transition-colors"
              >
                {(
                  activeSection === "pessoal"
                    ? isPersonalCardCompact
                    : isAddressCardCompact
                ) ? (
                  <>
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Expandir formulário</span>
                  </>
                ) : (
                  <>
                    <ChevronUp className="w-3.5 h-3.5" />
                    <span>Resumir visualização</span>
                  </>
                )}
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5 sm:gap-4">
              <button
                type="button"
                onClick={() => setActiveSection("pessoal")}
                className={`min-h-[56px] flex items-center gap-2.5 sm:gap-3.5 px-3.5 sm:px-5 py-3 rounded-2xl border-2 text-left transition-all ${
                  activeSection === "pessoal"
                    ? "bg-white border-pink-500 text-pink-900 shadow-sm"
                    : "bg-white/80 border-pink-100 text-gray-600 hover:border-pink-300"
                }`}
              >
                <span
                  className={`w-9 h-9 sm:w-10 sm:h-10 rounded-xl inline-flex items-center justify-center shrink-0 ${
                    activeSection === "pessoal"
                      ? "bg-pink-500 text-white"
                      : "bg-pink-100 text-pink-600"
                  }`}
                >
                  <User className="h-4 w-4 sm:h-5 sm:w-5" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-extrabold truncate">
                    Dados Pessoais
                  </p>
                  <p className="text-[11px] text-gray-500 truncate">
                    Nome, CPF, WhatsApp e E-mail
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setActiveSection("endereco")}
                className={`min-h-[56px] flex items-center gap-2.5 sm:gap-3.5 px-3.5 sm:px-5 py-3 rounded-2xl border-2 text-left transition-all ${
                  activeSection === "endereco"
                    ? "bg-white border-pink-500 text-pink-900 shadow-sm"
                    : "bg-white/80 border-pink-100 text-gray-600 hover:border-pink-300"
                }`}
              >
                <span
                  className={`w-9 h-9 sm:w-10 sm:h-10 rounded-xl inline-flex items-center justify-center shrink-0 ${
                    activeSection === "endereco"
                      ? "bg-pink-500 text-white"
                      : "bg-pink-100 text-pink-600"
                  }`}
                >
                  <MapPin className="h-4 w-4 sm:h-5 sm:w-5" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-extrabold truncate">
                    Endereço de Entrega
                  </p>
                  <p className="text-[11px] text-gray-500 truncate">
                    CEP automático, rua e número
                  </p>
                </div>
              </button>
            </div>
          </div>

          {/* Conteúdo do Formulário ou Card Resumido */}
          {isLoadingProfile ? (
            <div className="p-6 sm:p-8 space-y-5 animate-pulse">
              <div className="h-6 w-48 bg-pink-100 rounded-lg" />
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="h-14 bg-gray-100 rounded-2xl md:col-span-2" />
                <div className="h-14 bg-gray-100 rounded-2xl" />
                <div className="h-14 bg-gray-100 rounded-2xl" />
              </div>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit(onSubmit)}
              noValidate
              className="p-5 sm:p-8 space-y-7"
            >
              <AnimatePresence mode="wait" initial={false}>
                {activeSection === "pessoal" ? (
                  <motion.div
                    key="pessoal"
                    initial={
                      prefersReducedMotion ? { opacity: 1 } : { opacity: 0, scale: 0.99 }
                    }
                    animate={{ opacity: 1, scale: 1 }}
                    exit={
                      prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.99 }
                    }
                    transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
                    className="space-y-6"
                  >
                    {isPersonalCardCompact ? (
                      /* MODO RESUMIDO (Compact Card para leitura rápida em celular) */
                      <div className="rounded-2xl bg-pink-50/50 border-2 border-pink-100 p-5 space-y-4">
                        <div className="flex items-center justify-between">
                          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Dados Pessoais Verificados
                          </span>
                          <button
                            type="button"
                            onClick={() => setIsPersonalCardCompact(false)}
                            className="min-h-[40px] px-4 rounded-xl bg-pink-500 text-white text-xs font-bold inline-flex items-center gap-1.5"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            Editar campos
                          </button>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                          <div className="p-3.5 rounded-xl bg-white border border-pink-100">
                            <p className="text-[11px] font-bold uppercase text-gray-400">
                              Nome Completo
                            </p>
                            <p className="font-bold text-gray-900 mt-0.5">{fullNameValue}</p>
                          </div>
                          <div className="p-3.5 rounded-xl bg-white border border-pink-100">
                            <p className="text-[11px] font-bold uppercase text-gray-400">
                              CPF & Nascimento
                            </p>
                            <p className="font-bold text-gray-900 mt-0.5 tabular-nums">
                              {cpfValue} · {birthDateValue || "Não informado"}
                            </p>
                          </div>
                          <div className="p-3.5 rounded-xl bg-white border border-pink-100">
                            <p className="text-[11px] font-bold uppercase text-gray-400">
                              WhatsApp / Celular
                            </p>
                            <p className="font-bold text-gray-900 mt-0.5 tabular-nums">
                              {phoneValue}
                            </p>
                          </div>
                          <div className="p-3.5 rounded-xl bg-white border border-pink-100">
                            <p className="text-[11px] font-bold uppercase text-gray-400">
                              E-mail Principal
                            </p>
                            <p className="font-bold text-gray-900 mt-0.5 truncate">
                              {emailValue}
                            </p>
                          </div>
                        </div>
                      </div>
                    ) : (
                      /* MODO EXPANDIDO (Formulário Completo de Edição) */
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-5">
                        {/* Nome Completo */}
                        <div className="md:col-span-2">
                          <div className="flex items-center justify-between gap-2 mb-2">
                            <label
                              htmlFor="fullName"
                              className="block text-sm font-bold text-gray-800"
                            >
                              Nome e sobrenome <span className="text-pink-600">*</span>
                            </label>
                            {isNameValid && (
                              <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                                <CheckCircle2
                                  className="h-3.5 w-3.5 text-emerald-600"
                                  aria-hidden="true"
                                />
                                Verificado
                              </span>
                            )}
                          </div>
                          <div className="relative group">
                            <span
                              aria-hidden="true"
                              className={`pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-xl border flex items-center justify-center transition-all ${getIconBadgeClasses(
                                Boolean(errors.fullName),
                                isNameValid
                              )}`}
                            >
                              <User className="h-4 w-4" />
                            </span>
                            <input
                              id="fullName"
                              type="text"
                              {...register("fullName")}
                              className={`${baseInputClasses} ${getFieldStateClasses(
                                Boolean(errors.fullName),
                                isNameValid
                              )}`}
                            />
                            {isNameValid && (
                              <span className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-4">
                                <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                              </span>
                            )}
                          </div>
                          {errors.fullName && (
                            <p className="mt-2 text-xs font-semibold text-red-600">
                              {errors.fullName.message}
                            </p>
                          )}
                        </div>

                        {/* CPF */}
                        <div>
                          <div className="flex items-center justify-between gap-2 mb-2">
                            <label
                              htmlFor="cpf"
                              className="block text-sm font-bold text-gray-800"
                            >
                              CPF <span className="text-pink-600">*</span>
                            </label>
                            {isCpfValid ? (
                              <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                                CPF Válido
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-700 bg-red-50 border border-red-200 px-2.5 py-0.5 rounded-full">
                                <AlertCircle className="h-3.5 w-3.5 text-red-600" />
                                CPF Inválido
                              </span>
                            )}
                          </div>
                          <div className="relative group">
                            <span
                              aria-hidden="true"
                              className={`pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-xl border flex items-center justify-center transition-all ${getIconBadgeClasses(
                                !isCpfValid,
                                isCpfValid
                              )}`}
                            >
                              <CreditCard className="h-4 w-4" />
                            </span>
                            <input
                              id="cpf"
                              type="text"
                              inputMode="numeric"
                              maxLength={14}
                              {...register("cpf", {
                                onChange: (e) => {
                                  e.target.value = maskCPF(e.target.value)
                                },
                              })}
                              className={`${baseInputClasses} tabular-nums ${getFieldStateClasses(
                                !isCpfValid,
                                isCpfValid
                              )}`}
                            />
                          </div>
                          {errors.cpf && (
                            <p className="mt-2 text-xs font-semibold text-red-600">
                              {errors.cpf.message}
                            </p>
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
                            {isPhoneValid ? (
                              <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                                DDD Válido
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-700 bg-red-50 border border-red-200 px-2.5 py-0.5 rounded-full">
                                <AlertCircle className="h-3.5 w-3.5 text-red-600" />
                                Verifique
                              </span>
                            )}
                          </div>
                          <div className="relative group">
                            <span
                              aria-hidden="true"
                              className={`pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-xl border flex items-center justify-center transition-all ${getIconBadgeClasses(
                                !isPhoneValid,
                                isPhoneValid
                              )}`}
                            >
                              <Phone className="h-4 w-4" />
                            </span>
                            <input
                              id="phoneNumber"
                              type="tel"
                              inputMode="tel"
                              maxLength={15}
                              {...register("phoneNumber", {
                                onChange: (e) => {
                                  e.target.value = maskPhone(e.target.value)
                                },
                              })}
                              className={`${baseInputClasses} tabular-nums ${getFieldStateClasses(
                                !isPhoneValid,
                                isPhoneValid
                              )}`}
                            />
                          </div>
                          {errors.phoneNumber && (
                            <p className="mt-2 text-xs font-semibold text-red-600">
                              {errors.phoneNumber.message}
                            </p>
                          )}
                        </div>

                        {/* E-mail */}
                        <div>
                          <div className="flex items-center justify-between gap-2 mb-2">
                            <label
                              htmlFor="email"
                              className="block text-sm font-bold text-gray-800"
                            >
                              E-mail principal <span className="text-pink-600">*</span>
                            </label>
                            {isEmailValid && (
                              <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                                E-mail Válido
                              </span>
                            )}
                          </div>
                          <div className="relative group">
                            <span
                              aria-hidden="true"
                              className={`pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-xl border flex items-center justify-center transition-all ${getIconBadgeClasses(
                                Boolean(errors.email),
                                isEmailValid
                              )}`}
                            >
                              <Mail className="h-4 w-4" />
                            </span>
                            <input
                              id="email"
                              type="email"
                              {...register("email")}
                              className={`${baseInputClasses} ${getFieldStateClasses(
                                Boolean(errors.email),
                                isEmailValid
                              )}`}
                            />
                          </div>
                          {errors.email && (
                            <p className="mt-2 text-xs font-semibold text-red-600">
                              {errors.email.message}
                            </p>
                          )}
                        </div>

                        {/* Data de Nascimento */}
                        <div>
                          <div className="flex items-center justify-between gap-2 mb-2">
                            <label
                              htmlFor="birthDate"
                              className="block text-sm font-bold text-gray-800"
                            >
                              Data de Nascimento
                            </label>
                            <span className="text-xs text-gray-400">Opcional</span>
                          </div>
                          <div className="relative group">
                            <span
                              aria-hidden="true"
                              className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-xl border bg-pink-50 text-pink-500 border-pink-100 flex items-center justify-center"
                            >
                              <Calendar className="h-4 w-4" />
                            </span>
                            <input
                              id="birthDate"
                              type="date"
                              {...register("birthDate")}
                              className={`${baseInputClasses} border-gray-200/90 bg-gray-50/70 hover:bg-white hover:border-pink-300 focus:bg-white focus:border-pink-500 focus:ring-pink-500/15`}
                            />
                          </div>
                        </div>
                      </div>
                    )}
                  </motion.div>
                ) : (
                  <motion.div
                    key="endereco"
                    initial={
                      prefersReducedMotion ? { opacity: 1 } : { opacity: 0, scale: 0.99 }
                    }
                    animate={{ opacity: 1, scale: 1 }}
                    exit={
                      prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.99 }
                    }
                    transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
                    className="space-y-6"
                  >
                    {/* Card de Endereço Localizado */}
                    {cepStatus === "valid" && addressValue && (
                      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-emerald-50/90 border border-emerald-200 px-4 py-3.5 text-emerald-900">
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="w-10 h-10 rounded-xl bg-emerald-500 text-white flex items-center justify-center shrink-0">
                            <MapPin className="h-5 w-5" aria-hidden="true" />
                          </span>
                          <div className="min-w-0">
                            <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                              {cepMessage || "Endereço de Entrega Ativo"}
                            </p>
                            <p className="text-sm font-bold text-emerald-950 truncate">
                              {addressValue}
                              {numberValue ? `, ${numberValue}` : ""}
                              {complementValue ? ` · ${complementValue}` : ""} — {cityValue} /{" "}
                              {stateValue}
                            </p>
                          </div>
                        </div>
                        <a
                          href="https://buscacepinter.correios.com.br/app/endereco/index.php"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="min-h-[38px] inline-flex items-center gap-1.5 text-xs font-bold text-emerald-800 bg-white border border-emerald-200 rounded-xl px-3 py-1.5"
                        >
                          <span>Buscar outro CEP</span>
                          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                        </a>
                      </div>
                    )}

                    {isAddressCardCompact ? (
                      <div className="rounded-2xl bg-pink-50/50 border-2 border-pink-100 p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                        <div className="space-y-1">
                          <p className="text-xs font-bold uppercase text-pink-600">
                            Endereço Resumido
                          </p>
                          <p className="text-base font-extrabold text-gray-900">
                            {addressValue}, {numberValue}{" "}
                            {complementValue ? `(${complementValue})` : ""}
                          </p>
                          <p className="text-xs text-gray-600">
                            {cityValue} / {stateValue} · CEP {zipCodeValue}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setIsAddressCardCompact(false)}
                          className="min-h-[44px] px-4 rounded-xl bg-pink-500 text-white text-xs font-bold inline-flex items-center gap-1.5"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          Editar endereço
                        </button>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-6 gap-x-6 gap-y-5">
                        {/* CEP */}
                        <div className="sm:col-span-2">
                          <div className="flex items-center justify-between gap-2 mb-2">
                            <label
                              htmlFor="zipCode"
                              className="block text-sm font-bold text-gray-800"
                            >
                              CEP <span className="text-pink-600">*</span>
                            </label>
                            {isLoadingCep && (
                              <span className="inline-flex items-center gap-1 text-xs font-semibold text-pink-600">
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                Buscando...
                              </span>
                            )}
                          </div>
                          <div className="relative group">
                            <span
                              aria-hidden="true"
                              className={`pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-xl border flex items-center justify-center transition-all ${getIconBadgeClasses(
                                cepStatus === "invalid" || Boolean(errors.zipCode),
                                cepStatus === "valid"
                              )}`}
                            >
                              <MapPin className="h-4 w-4" />
                            </span>
                            <input
                              id="zipCode"
                              type="text"
                              inputMode="numeric"
                              maxLength={9}
                              {...register("zipCode", {
                                onChange: (e) => {
                                  const masked = maskCEP(e.target.value)
                                  e.target.value = masked
                                  if (masked.replace(/\D/g, "").length === 8) {
                                    handleCepLookup(masked)
                                  }
                                },
                              })}
                              className={`${baseInputClasses} tabular-nums ${getFieldStateClasses(
                                cepStatus === "invalid" || Boolean(errors.zipCode),
                                cepStatus === "valid"
                              )}`}
                            />
                          </div>
                        </div>

                        {/* Rua / Avenida */}
                        <div className="sm:col-span-4">
                          <label
                            htmlFor="address"
                            className="block text-sm font-bold text-gray-800 mb-2"
                          >
                            Rua / Avenida <span className="text-pink-600">*</span>
                          </label>
                          <div className="relative group">
                            <span
                              aria-hidden="true"
                              className={`pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-xl border flex items-center justify-center transition-all ${getIconBadgeClasses(
                                Boolean(errors.address),
                                Boolean(addressValue)
                              )}`}
                            >
                              <Home className="h-4 w-4" />
                            </span>
                            <input
                              id="address"
                              type="text"
                              {...register("address")}
                              className={`${baseInputClasses} ${getFieldStateClasses(
                                Boolean(errors.address),
                                Boolean(addressValue)
                              )}`}
                            />
                          </div>
                        </div>

                        {/* Número */}
                        <div className="sm:col-span-2">
                          <label
                            htmlFor="number"
                            className="block text-sm font-bold text-gray-800 mb-2"
                          >
                            Número <span className="text-pink-600">*</span>
                          </label>
                          <div className="relative group">
                            <span
                              aria-hidden="true"
                              className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-xl border bg-pink-50 text-pink-500 border-pink-100 flex items-center justify-center"
                            >
                              <Hash className="h-4 w-4" />
                            </span>
                            <input
                              id="number"
                              type="text"
                              {...register("number")}
                              className={`${baseInputClasses} tabular-nums ${getFieldStateClasses(
                                Boolean(errors.number),
                                Boolean(numberValue)
                              )}`}
                            />
                          </div>
                        </div>

                        {/* Complemento */}
                        <div className="sm:col-span-4">
                          <label
                            htmlFor="complement"
                            className="block text-sm font-bold text-gray-800 mb-2"
                          >
                            Complemento / Referência
                          </label>
                          <div className="relative group">
                            <span
                              aria-hidden="true"
                              className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-xl border bg-pink-50 text-pink-500 border-pink-100 flex items-center justify-center"
                            >
                              <Building2 className="h-4 w-4" />
                            </span>
                            <input
                              id="complement"
                              type="text"
                              placeholder="Apto, bloco, condomínio..."
                              {...register("complement")}
                              className={`${baseInputClasses} border-gray-200/90 bg-gray-50/70 hover:bg-white hover:border-pink-300 focus:bg-white focus:border-pink-500 focus:ring-pink-500/15`}
                            />
                          </div>
                        </div>

                        {/* Cidade */}
                        <div className="sm:col-span-4">
                          <label
                            htmlFor="city"
                            className="block text-sm font-bold text-gray-800 mb-2"
                          >
                            Cidade <span className="text-pink-600">*</span>
                          </label>
                          <div className="relative group">
                            <span
                              aria-hidden="true"
                              className={`pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-xl border flex items-center justify-center ${getIconBadgeClasses(
                                Boolean(errors.city),
                                Boolean(cityValue)
                              )}`}
                            >
                              <Map className="h-4 w-4" />
                            </span>
                            <input
                              id="city"
                              type="text"
                              {...register("city")}
                              className={`${baseInputClasses} ${getFieldStateClasses(
                                Boolean(errors.city),
                                Boolean(cityValue)
                              )}`}
                            />
                          </div>
                        </div>

                        {/* Estado */}
                        <div className="sm:col-span-2">
                          <label
                            htmlFor="state"
                            className="block text-sm font-bold text-gray-800 mb-2"
                          >
                            Estado (UF) <span className="text-pink-600">*</span>
                          </label>
                          <div className="relative group">
                            <span
                              aria-hidden="true"
                              className={`pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-xl border flex items-center justify-center ${getIconBadgeClasses(
                                Boolean(errors.state),
                                Boolean(stateValue)
                              )}`}
                            >
                              <MapPin className="h-4 w-4" />
                            </span>
                            <input
                              id="state"
                              type="text"
                              maxLength={2}
                              {...register("state")}
                              className={`${baseInputClasses} uppercase ${getFieldStateClasses(
                                Boolean(errors.state),
                                Boolean(stateValue)
                              )}`}
                            />
                          </div>
                        </div>
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Barra Inferior de Ações (Thumb Zone Mobile + Desktop) */}
              <div className="pt-6 border-t border-gray-100 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-3.5">
                <div className="flex flex-wrap items-center justify-between sm:justify-start gap-2">
                  <button
                    type="button"
                    onClick={() => setShowDeleteConfirm(true)}
                    className="min-h-[48px] inline-flex items-center justify-center gap-2 px-4 rounded-2xl text-xs font-bold text-red-600 hover:bg-red-50 border border-transparent hover:border-red-200 transition-colors"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                    <span>Excluir conta</span>
                  </button>
                </div>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                  {activeSection === "pessoal" ? (
                    <button
                      type="button"
                      onClick={() => setActiveSection("endereco")}
                      className="min-h-[52px] inline-flex items-center justify-center gap-2 px-6 rounded-2xl border-2 border-pink-200 bg-pink-50/60 hover:bg-pink-100/70 text-sm font-bold text-pink-700 transition-colors"
                    >
                      <MapPin className="h-4 w-4" aria-hidden="true" />
                      <span>Ver Endereço de Entrega</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setActiveSection("pessoal")}
                      className="min-h-[52px] inline-flex items-center justify-center gap-2 px-6 rounded-2xl border-2 border-gray-200 bg-white hover:bg-gray-50 text-sm font-bold text-gray-700 transition-colors"
                    >
                      <User className="h-4 w-4" aria-hidden="true" />
                      <span>Voltar aos Dados Pessoais</span>
                    </button>
                  )}

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="min-h-[52px] inline-flex items-center justify-center gap-2.5 px-8 rounded-2xl bg-pink-500 hover:bg-pink-600 disabled:bg-pink-300 text-sm font-bold text-white shadow-md shadow-pink-500/20 focus:outline-none focus:ring-4 focus:ring-pink-500/25 transition-all"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                        <span>Salvando alterações...</span>
                      </>
                    ) : (
                      <>
                        <Save className="h-4 w-4" aria-hidden="true" />
                        <span>Salvar Alterações</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </form>
          )}
        </div>
      </div>

      {/* Modal de Confirmação de Exclusão */}
      <AnimatePresence>
        {showDeleteConfirm && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-7 shadow-2xl border border-red-100 space-y-5"
            >
              <div className="w-12 h-12 rounded-2xl bg-red-100 text-red-600 flex items-center justify-center">
                <Trash2 className="h-6 w-6" aria-hidden="true" />
              </div>
              <div className="space-y-1.5">
                <h3 className="text-xl font-extrabold text-gray-900">
                  Confirmar exclusão da conta?
                </h3>
                <p className="text-sm text-gray-600 leading-relaxed">
                  Tem certeza que deseja excluir sua conta Dondoquinha? Seus dados salvos e
                  endereços cadastrados serão removidos permanentemente.
                </p>
              </div>
              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowDeleteConfirm(false)}
                  className="min-h-[44px] px-5 rounded-xl border border-gray-200 text-sm font-bold text-gray-700 hover:bg-gray-50"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={handleDeleteAccount}
                  className="min-h-[44px] px-5 rounded-xl bg-red-600 hover:bg-red-700 text-sm font-bold text-white shadow-sm"
                >
                  Sim, excluir conta
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  )
}
