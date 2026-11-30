"use client"

import { useState, useEffect, useMemo, useCallback } from "react"
import { AnimatePresence, motion } from "framer-motion"
import {
  Users,
  UserCheck,
  UserX,
  UserPlus,
  MapPin,
  Cake,
  ShieldCheck,
  Search,
  RefreshCw,
  Edit3,
  Trash2,
  Power,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  HelpCircle,
  X,
  Calendar,
  ChevronRight,
  Loader2,
  Building2,
} from "lucide-react"
import {
  listAllCustomersFromDb,
  updateCustomerByAdmin,
  toggleCustomerStatusByAdmin,
  deleteCustomerByAdmin,
  type CustomerProfileData,
} from "../../services/clienteService"
import { isValidBrazilianCpf } from "../clientes/utilitarios/validacpf"

export type ClientesSubTab = "dashboard" | "lista"

interface ClientesGestorProps {
  subTab: ClientesSubTab
  onChangeSubTab: (sub: ClientesSubTab) => void
  globalSearch?: string
}

type SweetAlertType = "success" | "warning" | "error" | "question" | "danger"

interface SweetAlertState {
  open: boolean
  type: SweetAlertType
  title: string
  description: string
  validationErrors?: string[]
  requireConfirmationText?: string
  confirmLabel: string
  cancelLabel?: string
  onConfirm?: () => Promise<void> | void
}

function formatCpfMask(value: string): string {
  const digits = value.replace(/\D/g, "").slice(0, 11)
  if (digits.length <= 3) return digits
  if (digits.length <= 6) return `${digits.slice(0, 3)}.${digits.slice(3)}`
  if (digits.length <= 9) {
    return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6)}`
  }
  return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6, 9)}-${digits.slice(9, 11)}`
}

function formatPhoneMask(value: string): string {
  const digits = value.replace(/\D/g, "").slice(0, 11)
  if (digits.length === 0) return ""
  if (digits.length <= 2) return `(${digits}`
  if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`
  if (digits.length <= 10) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`
  }
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7, 11)}`
}

function formatCepMask(value: string): string {
  const digits = value.replace(/\D/g, "").slice(0, 8)
  if (digits.length <= 5) return digits
  return `${digits.slice(0, 5)}-${digits.slice(5, 8)}`
}

function calculateAge(birthDate?: string): number | null {
  if (!birthDate) return null
  const parts = birthDate.split("-")
  if (parts.length !== 3) return null
  const year = Number(parts[0])
  const month = Number(parts[1]) - 1
  const day = Number(parts[2])
  if (Number.isNaN(year) || Number.isNaN(month) || Number.isNaN(day)) return null
  const today = new Date()
  let age = today.getFullYear() - year
  const m = today.getMonth() - month
  if (m < 0 || (m === 0 && today.getDate() < day)) {
    age--
  }
  return age >= 0 && age < 120 ? age : null
}

function isCustomerComplete(c: CustomerProfileData): boolean {
  return Boolean(
    c.fullName &&
      c.email &&
      c.cpf &&
      c.phoneNumber &&
      c.zipCode &&
      c.address &&
      c.number &&
      c.city &&
      c.state
  )
}

export default function ClientesGestor({
  subTab,
  onChangeSubTab,
  globalSearch = "",
}: ClientesGestorProps) {
  const [customers, setCustomers] = useState<CustomerProfileData[]>([])
  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<string | null>(null)
  const [localSearch, setLocalSearch] = useState<string>("")
  const [statusFilter, setStatusFilter] = useState<"todos" | "ativo" | "inativo">(
    "todos"
  )
  const [selectedSegmentTab, setSelectedSegmentTab] = useState<
    "localizacao" | "idade" | "qualidade"
  >("localizacao")

  // Cliente selecionado para abrir ficha completa (Editar / Desativar / Excluir)
  const [selectedCustomer, setSelectedCustomer] =
    useState<CustomerProfileData | null>(null)
  const [formState, setFormState] = useState<CustomerProfileData | null>(null)
  const [isLoadingCep, setIsLoadingCep] = useState<boolean>(false)
  const [isProcessingAction, setIsProcessingAction] = useState<boolean>(false)

  // Estado do Modal SweetAlert Customizado
  const [sweetAlert, setSweetAlert] = useState<SweetAlertState>({
    open: false,
    type: "question",
    title: "",
    description: "",
    confirmLabel: "OK",
  })
  const [confirmationInput, setConfirmationInput] = useState<string>("")

  const fetchCustomers = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const list = await listAllCustomersFromDb()
      setCustomers(list)
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Não foi possível carregar os clientes da base de dados."
      )
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchCustomers()
  }, [fetchCustomers])

  const openCustomerDrawer = (customer: CustomerProfileData) => {
    setSelectedCustomer(customer)
    setFormState({
      ...customer,
      status: customer.status || "ativo",
      active: customer.status !== "inativo",
    })
  }

  const closeCustomerDrawer = () => {
    setSelectedCustomer(null)
    setFormState(null)
  }

  const closeSweetAlert = () => {
    if (isProcessingAction) return
    setSweetAlert((prev) => ({ ...prev, open: false }))
    setConfirmationInput("")
  }

  // Auto-preenchimento de CEP via ViaCEP ao editar o cliente
  const handleCepLookup = async (rawCep: string) => {
    const cleanCep = rawCep.replace(/\D/g, "")
    if (cleanCep.length !== 8) return
    setIsLoadingCep(true)
    try {
      const res = await fetch(`https://viacep.com.br/ws/${cleanCep}/json/`)
      const data = await res.json()
      if (!data.erro) {
        setFormState((prev) =>
          prev
            ? {
                ...prev,
                address: data.logradouro || prev.address,
                city: data.localidade || prev.city,
                state: (data.uf || prev.state).toUpperCase(),
              }
            : prev
        )
      }
    } catch {
      // Mantém preenchimento manual se falhar
    } finally {
      setIsLoadingCep(false)
    }
  }

  // Validação prévia do formulário do cliente antes de salvar
  const validateCustomerForm = (data: CustomerProfileData): string[] => {
    const errors: string[] = []

    if (!data.fullName || data.fullName.trim().length < 3) {
      errors.push("Nome completo deve ter pelo menos 3 caracteres.")
    }
    if (!data.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email.trim())) {
      errors.push("E-mail informado é inválido.")
    }
    const cpfDigits = (data.cpf || "").replace(/\D/g, "")
    if (cpfDigits.length !== 11 || !isValidBrazilianCpf(data.cpf)) {
      errors.push("CPF inválido. Verifique os 11 dígitos informados.")
    }
    const phoneDigits = (data.phoneNumber || "").replace(/\D/g, "")
    if (phoneDigits.length < 10) {
      errors.push("Telefone/WhatsApp deve conter DDD + número (mínimo 10 dígitos).")
    }
    const cepDigits = (data.zipCode || "").replace(/\D/g, "")
    if (cepDigits.length !== 8) {
      errors.push("CEP deve conter 8 dígitos no formato 00000-000.")
    }
    if (!data.address || data.address.trim().length < 2) {
      errors.push("Logradouro/Endereço de entrega é obrigatório.")
    }
    if (!data.number || data.number.trim().length < 1) {
      errors.push("Número do endereço é obrigatório (ou informe S/N).")
    }
    if (!data.city || data.city.trim().length < 2) {
      errors.push("Cidade é obrigatória.")
    }
    if (!data.state || data.state.trim().length !== 2) {
      errors.push("Estado (UF) deve conter a sigla de 2 letras (ex.: SC, SP).")
    }

    return errors
  }

  // Ação 1: Salvar Alterações com Validação Prévia e Confirmação em SweetAlert
  const handleRequestSaveCustomer = () => {
    if (!formState) return

    const validationErrors = validateCustomerForm(formState)
    if (validationErrors.length > 0) {
      setSweetAlert({
        open: true,
        type: "warning",
        title: "Validação do Cadastro",
        description:
          "Antes de salvar as alterações, corrija os campos abaixo:",
        validationErrors,
        confirmLabel: "Entendi, vou corrigir",
      })
      return
    }

    setSweetAlert({
      open: true,
      type: "question",
      title: "Confirmar atualização cadastral?",
      description: `Deseja salvar as alterações feitas no cadastro de "${formState.fullName}"?`,
      confirmLabel: "Sim, salvar alterações",
      cancelLabel: "Cancelar",
      onConfirm: async () => {
        setIsProcessingAction(true)
        try {
          const updated = await updateCustomerByAdmin(formState.uid, formState)
          setCustomers((prev) =>
            prev.map((c) => (c.uid === updated.uid ? updated : c))
          )
          setSelectedCustomer(updated)
          setFormState(updated)
          setIsProcessingAction(false)
          setSweetAlert({
            open: true,
            type: "success",
            title: "Cadastro atualizado!",
            description: `Os dados de "${updated.fullName}" foram salvos.`,
            confirmLabel: "Perfeito",
          })
        } catch (err) {
          setIsProcessingAction(false)
          setSweetAlert({
            open: true,
            type: "error",
            title: "Erro ao atualizar cliente",
            description:
              err instanceof Error
                ? err.message
                : "Não foi possível salvar as alterações.",
            confirmLabel: "Fechar",
          })
        }
      },
    })
  }

  // Ação 2: Desativar ou Reativar Cliente com Confirmação Prévia em SweetAlert
  const handleRequestToggleStatus = (customer: CustomerProfileData) => {
    const currentStatus = customer.status === "inativo" ? "inativo" : "ativo"
    const nextStatus = currentStatus === "ativo" ? "inativo" : "ativo"

    if (nextStatus === "inativo") {
      setSweetAlert({
        open: true,
        type: "warning",
        title: "Desativar cadastro do cliente?",
        description: `Ao desativar "${customer.fullName}", este cliente passará a constar como INATIVO nos indicadores do negócio, mantendo seu histórico preservado.`,
        confirmLabel: "Sim, desativar cliente",
        cancelLabel: "Manter ativo",
        onConfirm: async () => {
          setIsProcessingAction(true)
          try {
            const updated = await toggleCustomerStatusByAdmin(
              customer.uid,
              "inativo"
            )
            setCustomers((prev) =>
              prev.map((c) => (c.uid === updated.uid ? updated : c))
            )
            if (selectedCustomer?.uid === updated.uid) {
              setSelectedCustomer(updated)
              setFormState(updated)
            }
            setIsProcessingAction(false)
            setSweetAlert({
              open: true,
              type: "success",
              title: "Cliente desativado!",
              description: `O cadastro de "${updated.fullName}" foi marcado como inativo na base de dados.`,
              confirmLabel: "OK",
            })
          } catch (err) {
            setIsProcessingAction(false)
            setSweetAlert({
              open: true,
              type: "error",
              title: "Falha ao desativar",
              description:
                err instanceof Error
                  ? err.message
                  : "Não foi possível alterar o status do cliente.",
              confirmLabel: "Fechar",
            })
          }
        },
      })
    } else {
      setSweetAlert({
        open: true,
        type: "question",
        title: "Reativar cadastro do cliente?",
        description: `Deseja reativar o cadastro de "${customer.fullName}" para que volte ao status ATIVO?`,
        confirmLabel: "Sim, reativar cliente",
        cancelLabel: "Cancelar",
        onConfirm: async () => {
          setIsProcessingAction(true)
          try {
            const updated = await toggleCustomerStatusByAdmin(
              customer.uid,
              "ativo"
            )
            setCustomers((prev) =>
              prev.map((c) => (c.uid === updated.uid ? updated : c))
            )
            if (selectedCustomer?.uid === updated.uid) {
              setSelectedCustomer(updated)
              setFormState(updated)
            }
            setIsProcessingAction(false)
            setSweetAlert({
              open: true,
              type: "success",
              title: "Cliente reativado com sucesso!",
              description: `O cadastro de "${updated.fullName}" está novamente ativo na base.`,
              confirmLabel: "Ótimo",
            })
          } catch (err) {
            setIsProcessingAction(false)
            setSweetAlert({
              open: true,
              type: "error",
              title: "Falha ao reativar",
              description:
                err instanceof Error
                  ? err.message
                  : "Não foi possível reativar o cliente.",
              confirmLabel: "Fechar",
            })
          }
        },
      })
    }
  }

  // Ação 3: Excluir Cliente com Validação Prévia em SweetAlert
  const handleRequestDeleteCustomer = (customer: CustomerProfileData) => {
    setConfirmationInput("")
    setSweetAlert({
      open: true,
      type: "danger",
      title: "Excluir cliente permanentemente?",
      description: `Esta ação removerá definitivamente o cadastro de "${customer.fullName}" (${customer.email}). Digite EXCLUIR abaixo para confirmar:`,
      requireConfirmationText: "EXCLUIR",
      confirmLabel: "Confirmar Exclusão",
      cancelLabel: "Cancelar",
      onConfirm: async () => {
        setIsProcessingAction(true)
        try {
          await deleteCustomerByAdmin(customer.uid, customer.email)
          setCustomers((prev) => prev.filter((c) => c.uid !== customer.uid))
          if (selectedCustomer?.uid === customer.uid) {
            closeCustomerDrawer()
          }
          setIsProcessingAction(false)
          setConfirmationInput("")
          setSweetAlert({
            open: true,
            type: "success",
            title: "Cliente excluído!",
            description: `O cadastro de "${customer.fullName}" foi removido.`,
            confirmLabel: "Concluído",
          })
        } catch (err) {
          setIsProcessingAction(false)
          setSweetAlert({
            open: true,
            type: "error",
            title: "Erro ao excluir cliente",
            description:
              err instanceof Error
                ? err.message
                : "Não foi possível excluir o cadastro.",
            confirmLabel: "Fechar",
          })
        }
      },
    })
  }

  // ============================================================================
  // Cálculo de Insights Reais sobre a Base de Dados do Firestore
  // ============================================================================
  const insights = useMemo(() => {
    const total = customers.length
    const activeCustomers = customers.filter((c) => c.status !== "inativo")
    const inactiveCustomers = customers.filter((c) => c.status === "inativo")

    const now = new Date()
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)

    const newCustomersLast30d = customers.filter((c) => {
      const refDate = c.createdAt || c.updatedAt
      if (!refDate) return true
      const parsed = new Date(refDate)
      return !Number.isNaN(parsed.getTime()) && parsed >= thirtyDaysAgo
    })

    const completeProfiles = customers.filter(isCustomerComplete)
    const completenessRate =
      total > 0 ? Math.round((completeProfiles.length / total) * 100) : 0

    // Distribuição por Estado (UF) e Cidade
    const byLocationMap = new Map<string, { state: string; city: string; count: number }>()
    customers.forEach((c) => {
      const uf = (c.state || "N/I").toUpperCase()
      const city = c.city || "Não informada"
      const key = `${city} - ${uf}`
      const curr = byLocationMap.get(key)
      if (curr) {
        curr.count += 1
      } else {
        byLocationMap.set(key, { state: uf, city, count: 1 })
      }
    })
    const locations = Array.from(byLocationMap.values()).sort(
      (a, b) => b.count - a.count
    )

    // Distribuição por Faixa Etária
    const ageBuckets = [
      { label: "Até 25 anos", count: 0 },
      { label: "26 a 35 anos", count: 0 },
      { label: "36 a 45 anos", count: 0 },
      { label: "Acima de 45 anos", count: 0 },
      { label: "Data não informada", count: 0 },
    ]
    customers.forEach((c) => {
      const age = calculateAge(c.birthDate)
      if (age === null) ageBuckets[4].count += 1
      else if (age <= 25) ageBuckets[0].count += 1
      else if (age <= 35) ageBuckets[1].count += 1
      else if (age <= 45) ageBuckets[2].count += 1
      else ageBuckets[3].count += 1
    })

    // Aniversariantes do mês atual ou com data de nascimento preenchida
    const currentMonth = now.getMonth() + 1
    const birthdaysThisMonth = customers.filter((c) => {
      if (!c.birthDate) return false
      const parts = c.birthDate.split("-")
      return parts.length === 3 && Number(parts[1]) === currentMonth
    })

    return {
      total,
      activeCount: activeCustomers.length,
      inactiveCount: inactiveCustomers.length,
      newLast30dCount: newCustomersLast30d.length,
      completeCount: completeProfiles.length,
      completenessRate,
      locations,
      ageBuckets,
      birthdaysThisMonth,
    }
  }, [customers])

  // Filtro da Lista de Clientes
  const combinedQuery = (localSearch || globalSearch).trim().toLowerCase()
  const filteredCustomers = useMemo(() => {
    return customers.filter((c) => {
      if (statusFilter === "ativo" && c.status === "inativo") return false
      if (statusFilter === "inativo" && c.status !== "inativo") return false
      if (!combinedQuery) return true
      return (
        c.fullName.toLowerCase().includes(combinedQuery) ||
        c.email.toLowerCase().includes(combinedQuery) ||
        c.cpf.toLowerCase().includes(combinedQuery) ||
        c.phoneNumber.toLowerCase().includes(combinedQuery) ||
        c.city.toLowerCase().includes(combinedQuery) ||
        c.state.toLowerCase().includes(combinedQuery)
      )
    })
  }, [customers, statusFilter, combinedQuery])

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="bg-white rounded-3xl p-6 border border-pink-100 shadow-xs animate-pulse space-y-3"
            >
              <div className="h-4 w-32 bg-pink-100 rounded-full" />
              <div className="h-8 w-20 bg-gray-200 rounded-xl" />
              <div className="h-3 w-40 bg-gray-100 rounded-full" />
            </div>
          ))}
        </div>
        <div className="bg-white rounded-3xl p-8 border border-pink-100 shadow-xs animate-pulse space-y-4">
          <div className="h-6 w-56 bg-pink-100 rounded-xl" />
          <div className="h-24 w-full bg-gray-100 rounded-2xl" />
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="bg-white rounded-3xl p-8 border border-rose-200 text-center space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
          <AlertTriangle className="w-6 h-6" />
        </div>
        <h3 className="text-lg font-extrabold text-gray-900">
          Não foi possível carregar os clientes da base
        </h3>
        <p className="text-sm text-gray-600 max-w-md mx-auto">{error}</p>
        <button
          type="button"
          onClick={fetchCustomers}
          className="min-h-[44px] px-5 py-2.5 rounded-2xl bg-pink-500 hover:bg-pink-600 text-white text-xs font-extrabold inline-flex items-center gap-2 cursor-pointer"
        >
          <RefreshCw className="w-4 h-4" />
          <span>Tentar novamente</span>
        </button>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Cabeçalho contextual do módulo de Clientes */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-white p-5 sm:p-6 rounded-3xl border border-pink-100 shadow-xs">
        <div>
          <h3 className="text-xl sm:text-2xl font-black text-gray-900">
            {subTab === "dashboard"
              ? "Dashboard de Clientes"
              : "Lista de Clientes"}
          </h3>
          <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
            {subTab === "dashboard"
              ? "Indicadores de cadastros, retenção e localização."
              : "Consulte, edite, desative ou exclua cadastros de clientes."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={fetchCustomers}
            className="min-h-[42px] px-4 py-2 rounded-2xl border border-pink-200 bg-white hover:bg-pink-50 text-xs font-extrabold text-pink-700 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Atualizar</span>
          </button>

          {subTab === "dashboard" ? (
            <button
              type="button"
              onClick={() => onChangeSubTab("lista")}
              className="min-h-[42px] px-4 py-2 rounded-2xl bg-pink-500 hover:bg-pink-600 text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
            >
              <Users className="w-4 h-4" />
              <span>Ver Lista de Clientes ({customers.length})</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onChangeSubTab("dashboard")}
              className="min-h-[42px] px-4 py-2 rounded-2xl bg-pink-50 border border-pink-200 hover:bg-pink-100 text-pink-700 text-xs font-extrabold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <span>← Voltar ao Dashboard de Clientes</span>
            </button>
          )}
        </div>
      </div>

      {/* ===================================================================== */}
      {/* VISÃO 1: DASHBOARD DE INSIGHTS DE CLIENTES                            */}
      {/* ===================================================================== */}
      {subTab === "dashboard" && (
        <div className="space-y-6">
          {/* Linha 1: Os 3 KPIs originais + 3 KPIs Essenciais para Gestão do E-commerce */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {/* KPI 1: Novos Clientes */}
            <div className="bg-white p-6 rounded-3xl border border-pink-100 shadow-xs flex flex-col justify-between">
              <div className="flex items-center justify-between mb-3">
                <h4 className="text-xs font-extrabold uppercase tracking-wider text-gray-500">
                  Novos Clientes (Últimos 30 dias)
                </h4>
                <span className="w-10 h-10 rounded-2xl bg-pink-50 text-pink-600 flex items-center justify-center">
                  <UserPlus className="w-5 h-5" />
                </span>
              </div>
              <div className="text-3xl font-black text-gray-900 tabular-nums">
                +{insights.newLast30dCount}
              </div>
              <p className="text-xs font-bold text-emerald-600 mt-2">
                {insights.total > 0
                  ? `${Math.round(
                      (insights.newLast30dCount / insights.total) * 100
                    )}% da base total cadastrada recentemente`
                  : "Aguardando novos cadastros"}
              </p>
            </div>

            {/* KPI 2: Clientes Ativos / Recorrentes */}
            <div className="bg-white p-6 rounded-3xl border border-pink-100 shadow-xs flex flex-col justify-between">
              <div className="flex items-center justify-between mb-3">
                <h4 className="text-xs font-extrabold uppercase tracking-wider text-gray-500">
                  Clientes Ativos & Recorrentes
                </h4>
                <span className="w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                  <UserCheck className="w-5 h-5" />
                </span>
              </div>
              <div className="text-3xl font-black text-gray-900 tabular-nums">
                {insights.activeCount}
              </div>
              <p className="text-xs font-bold text-emerald-600 mt-2">
                {insights.total > 0
                  ? `${Math.round(
                      (insights.activeCount / insights.total) * 100
                    )}% da base apta para compras e campanhas`
                  : "Nenhum cliente ativo"}
              </p>
            </div>

            {/* KPI 3: Clientes Inativos */}
            <div className="bg-white p-6 rounded-3xl border border-pink-100 shadow-xs flex flex-col justify-between">
              <div className="flex items-center justify-between mb-3">
                <h4 className="text-xs font-extrabold uppercase tracking-wider text-gray-500">
                  Clientes Inativos / Desativados
                </h4>
                <span className="w-10 h-10 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center">
                  <UserX className="w-5 h-5" />
                </span>
              </div>
              <div className="text-3xl font-black text-gray-900 tabular-nums">
                {insights.inactiveCount}
              </div>
              <p className="text-xs font-bold text-gray-500 mt-2">
                {insights.inactiveCount === 0
                  ? "0% de perda — todos os clientes estão ativos"
                  : `${insights.inactiveCount} cadastro(s) desativado(s) pelo gestor`}
              </p>
            </div>

            {/* KPI 4 (Essencial): Qualidade Cadastral & Prontidão de Envio (Correios/NF-e) */}
            <div className="bg-white p-6 rounded-3xl border border-pink-100 shadow-xs flex flex-col justify-between">
              <div className="flex items-center justify-between mb-3">
                <h4 className="text-xs font-extrabold uppercase tracking-wider text-gray-500">
                  Prontidão Logística (CEP + CPF + Tel)
                </h4>
                <span className="w-10 h-10 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                  <ShieldCheck className="w-5 h-5" />
                </span>
              </div>
              <div className="text-3xl font-black text-gray-900 tabular-nums">
                {insights.completenessRate}%
              </div>
              <p className="text-xs font-bold text-indigo-600 mt-2">
                {insights.completeCount} de {insights.total} cliente(s) prontos para etiqueta Correios
              </p>
            </div>

            {/* KPI 5 (Essencial): Alcance Geográfico (Cidades / Estados) */}
            <div className="bg-white p-6 rounded-3xl border border-pink-100 shadow-xs flex flex-col justify-between">
              <div className="flex items-center justify-between mb-3">
                <h4 className="text-xs font-extrabold uppercase tracking-wider text-gray-500">
                  Praças Atendidas (Cidades / UF)
                </h4>
                <span className="w-10 h-10 rounded-2xl bg-sky-50 text-sky-600 flex items-center justify-center">
                  <MapPin className="w-5 h-5" />
                </span>
              </div>
              <div className="text-3xl font-black text-gray-900 tabular-nums">
                {insights.locations.length}
              </div>
              <p className="text-xs font-bold text-sky-700 mt-2 truncate">
                {insights.locations[0]
                  ? `Principal praça: ${insights.locations[0].city} - ${insights.locations[0].state}`
                  : "Nenhuma cidade registrada"}
              </p>
            </div>

            {/* KPI 6 (Essencial): Aniversariantes do Mês (CRM & Fidelização) */}
            <div className="bg-white p-6 rounded-3xl border border-pink-100 shadow-xs flex flex-col justify-between">
              <div className="flex items-center justify-between mb-3">
                <h4 className="text-xs font-extrabold uppercase tracking-wider text-gray-500">
                  Aniversariantes do Mês (Cupom CRM)
                </h4>
                <span className="w-10 h-10 rounded-2xl bg-pink-50 text-pink-600 flex items-center justify-center">
                  <Cake className="w-5 h-5" />
                </span>
              </div>
              <div className="text-3xl font-black text-gray-900 tabular-nums">
                {insights.birthdaysThisMonth.length}
              </div>
              <p className="text-xs font-bold text-pink-600 mt-2">
                {insights.birthdaysThisMonth.length > 0
                  ? "Oportunidade ativa para envio de mimo/cupom"
                  : "Nenhum aniversariante neste mês"}
              </p>
            </div>
          </div>

          {/* Linha 2: Segmentação de Clientes Interativa + Acesso Rápido aos Clientes Reais */}
          <div className="grid gap-6 lg:grid-cols-12">
            {/* Painel de Segmentação de Clientes (Idade, Localização, Qualidade/Frequência) */}
            <div className="lg:col-span-7 bg-white p-6 rounded-3xl border border-pink-100 shadow-xs space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-base font-extrabold text-gray-900">
                  Segmentação de Clientes
                </h4>

                <div className="flex flex-wrap gap-1.5">
                  {[
                    { id: "localizacao", label: "Localização" },
                    { id: "idade", label: "Idade / Faixa Etária" },
                    { id: "qualidade", label: "Engajamento & Cadastro" },
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() =>
                        setSelectedSegmentTab(
                          tab.id as "localizacao" | "idade" | "qualidade"
                        )
                      }
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                        selectedSegmentTab === tab.id
                          ? "border-pink-500 bg-pink-500 text-white"
                          : "border-gray-200 text-gray-600 hover:border-pink-300"
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              {selectedSegmentTab === "localizacao" && (
                <div className="space-y-3">
                  {insights.locations.map((loc) => {
                    const pct =
                      insights.total > 0
                        ? Math.round((loc.count / insights.total) * 100)
                        : 0
                    return (
                      <div
                        key={`${loc.city}-${loc.state}`}
                        className="p-3.5 rounded-2xl bg-pink-50/40 border border-pink-100 space-y-2"
                      >
                        <div className="flex items-center justify-between text-xs font-bold">
                          <span className="inline-flex items-center gap-1.5 text-gray-800">
                            <MapPin className="w-3.5 h-3.5 text-pink-600" />
                            {loc.city} ({loc.state})
                          </span>
                          <span className="text-pink-700 tabular-nums">
                            {loc.count} cliente(s) · {pct}%
                          </span>
                        </div>
                        <div className="w-full h-2 rounded-full bg-pink-100 overflow-hidden">
                          <div
                            className="h-full bg-pink-500 rounded-full"
                            style={{ width: `${Math.max(pct, 6)}%` }}
                          />
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}

              {selectedSegmentTab === "idade" && (
                <div className="space-y-3">
                  {insights.ageBuckets.map((bucket) => {
                    const pct =
                      insights.total > 0
                        ? Math.round((bucket.count / insights.total) * 100)
                        : 0
                    return (
                      <div
                        key={bucket.label}
                        className="p-3.5 rounded-2xl bg-pink-50/40 border border-pink-100 space-y-2"
                      >
                        <div className="flex items-center justify-between text-xs font-bold">
                          <span className="text-gray-800">{bucket.label}</span>
                          <span className="text-pink-700 tabular-nums">
                            {bucket.count} cliente(s) · {pct}%
                          </span>
                        </div>
                        <div className="w-full h-2 rounded-full bg-pink-100 overflow-hidden">
                          <div
                            className="h-full bg-pink-500 rounded-full"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}

              {selectedSegmentTab === "qualidade" && (
                <div className="space-y-3 text-xs">
                  <div className="p-4 rounded-2xl bg-emerald-50/60 border border-emerald-200 flex items-center justify-between">
                    <div>
                      <p className="font-extrabold text-emerald-900">
                        Cadastros 100% Completos (Logística + Fiscal + Contato)
                      </p>
                      <p className="text-emerald-700 mt-0.5">
                        Clientes com CPF, WhatsApp, CEP, Rua, Número, Cidade e UF preenchidos.
                      </p>
                    </div>
                    <span className="text-lg font-black text-emerald-700 tabular-nums">
                      {insights.completeCount}/{insights.total}
                    </span>
                  </div>

                  <div className="p-4 rounded-2xl bg-pink-50/60 border border-pink-200 flex items-center justify-between">
                    <div>
                      <p className="font-extrabold text-pink-900">
                        Data de Nascimento Preenchida (Campanhas de Aniversário)
                      </p>
                      <p className="text-pink-700 mt-0.5">
                        Permite enviar cupom no mês de aniversário e calcular faixa etária.
                      </p>
                    </div>
                    <span className="text-lg font-black text-pink-700 tabular-nums">
                      {customers.filter((c) => Boolean(c.birthDate)).length}/
                      {insights.total}
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Coluna Direita: Clientes Reais Recentes com clique direto para abrir o cadastro */}
            <div className="lg:col-span-5 bg-white p-6 rounded-3xl border border-pink-100 shadow-xs flex flex-col justify-between space-y-4">
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <h4 className="text-base font-extrabold text-gray-900">
                    Clientes na Base de Dados
                  </h4>
                  <button
                    type="button"
                    onClick={() => onChangeSubTab("lista")}
                    className="text-xs font-extrabold text-pink-600 hover:text-pink-700 underline cursor-pointer"
                  >
                    Abrir lista completa →
                  </button>
                </div>
                <p className="text-xs text-gray-500">
                  Clique sobre o cliente para abrir, editar, desativar ou excluir seu cadastro.
                </p>
              </div>

              <div className="space-y-2.5">
                {customers.slice(0, 5).map((customer) => {
                  const isInactive = customer.status === "inativo"
                  return (
                    <button
                      key={customer.uid}
                      type="button"
                      onClick={() => openCustomerDrawer(customer)}
                      className="w-full text-left p-3.5 rounded-2xl border border-pink-100 hover:border-pink-400 hover:bg-pink-50/40 transition-all flex items-center justify-between gap-3 cursor-pointer group"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-2xl bg-pink-100 text-pink-700 font-black text-sm flex items-center justify-center shrink-0">
                          {(customer.fullName || "C").charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="text-sm font-extrabold text-gray-900 truncate group-hover:text-pink-600">
                              {customer.fullName || "Sem nome"}
                            </p>
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                                isInactive
                                  ? "bg-amber-100 text-amber-800"
                                  : "bg-emerald-100 text-emerald-800"
                              }`}
                            >
                              {isInactive ? "Inativo" : "Ativo"}
                            </span>
                          </div>
                          <p className="text-xs text-gray-500 truncate">
                            {customer.email} · {customer.city}/{customer.state}
                          </p>
                        </div>
                      </div>
                      <ChevronRight className="w-4 h-4 text-gray-400 group-hover:text-pink-600 shrink-0" />
                    </button>
                  )
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* VISÃO 2: SUB-MENU LISTA DE CLIENTES                                   */}
      {/* ===================================================================== */}
      {subTab === "lista" && (
        <div className="bg-white rounded-3xl border border-pink-100 shadow-xs overflow-hidden">
          {/* Barra de Busca e Filtro de Status */}
          <div className="p-4 sm:p-6 border-b border-pink-100 bg-pink-50/30 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-pink-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={localSearch}
                onChange={(e) => setLocalSearch(e.target.value)}
                placeholder="Buscar por nome, e-mail, CPF, telefone ou cidade..."
                className="w-full h-11 pl-10 pr-9 rounded-2xl bg-white border border-pink-200 text-xs sm:text-sm text-gray-800 placeholder:text-gray-400 focus:outline-none focus:border-pink-500"
              />
              {localSearch && (
                <button
                  type="button"
                  onClick={() => setLocalSearch("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              {[
                { id: "todos", label: `Todos (${customers.length})` },
                { id: "ativo", label: `Ativos (${insights.activeCount})` },
                { id: "inativo", label: `Inativos (${insights.inactiveCount})` },
              ].map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() =>
                    setStatusFilter(st.id as "todos" | "ativo" | "inativo")
                  }
                  className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-extrabold border transition-all cursor-pointer ${
                    statusFilter === st.id
                      ? "border-pink-500 bg-pink-500 text-white"
                      : "border-pink-200 bg-white text-gray-700 hover:bg-pink-50"
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>
          </div>

          {/* Lista Geral de Clientes (Infos Lado a Lado em Linha Única para Grandes Listas) */}
          {filteredCustomers.length === 0 ? (
            <div className="p-12 text-center space-y-2">
              <p className="text-base font-extrabold text-gray-900">
                Nenhum cliente encontrado com os filtros aplicados
              </p>
              <p className="text-xs text-gray-500">
                Limpe a busca ou altere o filtro de status acima.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-pink-50/70 border-b border-pink-100 text-[11px] font-extrabold uppercase tracking-wider text-pink-800 whitespace-nowrap">
                    <th className="py-3.5 px-5">Cliente</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4">Idade</th>
                    <th className="py-3.5 px-4">E-mail</th>
                    <th className="py-3.5 px-4">WhatsApp / Tel</th>
                    <th className="py-3.5 px-4">CPF</th>
                    <th className="py-3.5 px-4">Cidade / UF</th>
                    <th className="py-3.5 px-5 text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-pink-100 text-xs sm:text-sm">
                  {filteredCustomers.map((customer) => {
                    const isInactive = customer.status === "inativo"
                    const age = calculateAge(customer.birthDate)
                    return (
                      <tr
                        key={customer.uid}
                        onClick={() => openCustomerDrawer(customer)}
                        className="hover:bg-pink-50/50 transition-colors cursor-pointer group whitespace-nowrap"
                      >
                        {/* Nome + Avatar */}
                        <td className="py-3.5 px-5">
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-pink-500 to-pink-600 text-white font-black text-xs flex items-center justify-center shrink-0">
                              {(customer.fullName || "C").charAt(0).toUpperCase()}
                            </div>
                            <span className="font-extrabold text-gray-900 group-hover:text-pink-600 transition-colors">
                              {customer.fullName || "Cliente sem nome"}
                            </span>
                          </div>
                        </td>

                        {/* Status */}
                        <td className="py-3.5 px-4">
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-extrabold uppercase ${
                              isInactive
                                ? "bg-amber-100 text-amber-800 border border-amber-200"
                                : "bg-emerald-100 text-emerald-800 border border-emerald-200"
                            }`}
                          >
                            {isInactive ? "Inativo" : "Ativo"}
                          </span>
                        </td>

                        {/* Idade */}
                        <td className="py-3.5 px-4 font-bold text-gray-600 tabular-nums">
                          {age !== null ? `${age} anos` : "—"}
                        </td>

                        {/* E-mail */}
                        <td className="py-3.5 px-4 font-medium text-gray-700">
                          {customer.email || "—"}
                        </td>

                        {/* Telefone */}
                        <td className="py-3.5 px-4 font-bold text-gray-700 tabular-nums">
                          {customer.phoneNumber || "—"}
                        </td>

                        {/* CPF */}
                        <td className="py-3.5 px-4 font-medium text-gray-600 tabular-nums">
                          {customer.cpf || "—"}
                        </td>

                        {/* Cidade / UF */}
                        <td className="py-3.5 px-4 font-semibold text-gray-700">
                          {customer.city || "—"}
                          {customer.state ? ` / ${customer.state}` : ""}
                        </td>

                        {/* Ações Lado a Lado */}
                        <td
                          className="py-3.5 px-5 text-right"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="inline-flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => openCustomerDrawer(customer)}
                              className="h-8 px-3 rounded-lg bg-pink-50 border border-pink-200 hover:bg-pink-500 hover:text-white text-pink-700 text-xs font-extrabold inline-flex items-center gap-1 transition-all cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                              <span>Editar</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => handleRequestToggleStatus(customer)}
                              className={`h-8 px-3 rounded-lg border text-xs font-extrabold inline-flex items-center gap-1 transition-all cursor-pointer ${
                                isInactive
                                  ? "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-600 hover:text-white"
                                  : "border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-500 hover:text-white"
                              }`}
                            >
                              <Power className="w-3.5 h-3.5" />
                              <span>{isInactive ? "Reativar" : "Desativar"}</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => handleRequestDeleteCustomer(customer)}
                              className="h-8 px-3 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-600 hover:text-white text-rose-700 text-xs font-extrabold inline-flex items-center gap-1 transition-all cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Excluir</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL / FICHA COMPLETA DO CADASTRO DO CLIENTE (EDITAR/DESATIVAR/EXCLUIR) */}
      {/* ===================================================================== */}
      <AnimatePresence>
        {selectedCustomer && formState && (
          <motion.div
            className="fixed inset-0 z-40 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeCustomerDrawer}
          >
            <motion.div
              className="bg-white w-full max-w-3xl rounded-3xl shadow-2xl border border-pink-100 overflow-hidden my-auto"
              initial={{ scale: 0.95, opacity: 0, y: 16 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 16 }}
              onClick={(e) => e.stopPropagation()}
            >
              {/* Cabeçalho da Ficha Completa do Cliente */}
              <div className="bg-gradient-to-r from-pink-600 to-pink-500 text-white px-6 py-5 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-12 h-12 rounded-2xl bg-white/20 backdrop-blur-xs text-white font-black text-lg flex items-center justify-center shrink-0">
                    {(formState.fullName || "C").charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="text-lg sm:text-xl font-black truncate">
                        {formState.fullName || "Ficha do Cliente"}
                      </h3>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                          formState.status === "inativo"
                            ? "bg-amber-300 text-amber-950"
                            : "bg-emerald-300 text-emerald-950"
                        }`}
                      >
                        {formState.status === "inativo" ? "Inativo" : "Ativo"}
                      </span>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={closeCustomerDrawer}
                  className="w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer"
                  aria-label="Fechar cadastro"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Corpo do Formulário Completo do Cliente */}
              <div className="p-6 max-h-[72vh] overflow-y-auto space-y-6">
                {/* Seção 1: Dados Pessoais */}
                <div className="space-y-4">
                  <h4 className="text-xs font-extrabold uppercase tracking-wider text-pink-600 flex items-center gap-1.5 border-b border-pink-100 pb-2">
                    <Users className="w-4 h-4" />
                    1. Dados Pessoais e Contato
                  </h4>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-bold text-gray-700 mb-1">
                        Nome Completo *
                      </label>
                      <input
                        type="text"
                        value={formState.fullName}
                        onChange={(e) =>
                          setFormState({ ...formState, fullName: e.target.value })
                        }
                        className="w-full h-11 px-3.5 rounded-xl border border-gray-200 text-sm text-gray-900 focus:outline-none focus:border-pink-500"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-gray-700 mb-1">
                        E-mail *
                      </label>
                      <input
                        type="email"
                        value={formState.email}
                        onChange={(e) =>
                          setFormState({ ...formState, email: e.target.value })
                        }
                        className="w-full h-11 px-3.5 rounded-xl border border-gray-200 text-sm text-gray-900 focus:outline-none focus:border-pink-500"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-gray-700 mb-1">
                        CPF *
                      </label>
                      <input
                        type="text"
                        value={formState.cpf}
                        onChange={(e) =>
                          setFormState({
                            ...formState,
                            cpf: formatCpfMask(e.target.value),
                          })
                        }
                        placeholder="000.000.000-00"
                        className="w-full h-11 px-3.5 rounded-xl border border-gray-200 text-sm text-gray-900 focus:outline-none focus:border-pink-500"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-gray-700 mb-1">
                        Telefone / WhatsApp *
                      </label>
                      <input
                        type="text"
                        value={formState.phoneNumber}
                        onChange={(e) =>
                          setFormState({
                            ...formState,
                            phoneNumber: formatPhoneMask(e.target.value),
                          })
                        }
                        placeholder="(00) 00000-0000"
                        className="w-full h-11 px-3.5 rounded-xl border border-gray-200 text-sm text-gray-900 focus:outline-none focus:border-pink-500"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-gray-700 mb-1">
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5 text-pink-500" />
                          Data de Nascimento
                        </span>
                      </label>
                      <input
                        type="date"
                        value={formState.birthDate || ""}
                        onChange={(e) =>
                          setFormState({ ...formState, birthDate: e.target.value })
                        }
                        className="w-full h-11 px-3.5 rounded-xl border border-gray-200 text-sm text-gray-900 focus:outline-none focus:border-pink-500"
                      />
                    </div>
                  </div>
                </div>

                {/* Seção 2: Endereço Completo */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between border-b border-pink-100 pb-2">
                    <h4 className="text-xs font-extrabold uppercase tracking-wider text-pink-600 flex items-center gap-1.5">
                      <Building2 className="w-4 h-4" />
                      2. Endereço de Entrega
                    </h4>
                    {isLoadingCep && (
                      <span className="text-xs font-bold text-pink-600 inline-flex items-center gap-1">
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        Consultando CEP...
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-6 gap-4">
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-bold text-gray-700 mb-1">
                        CEP *
                      </label>
                      <input
                        type="text"
                        value={formState.zipCode}
                        onChange={(e) => {
                          const masked = formatCepMask(e.target.value)
                          setFormState({ ...formState, zipCode: masked })
                          if (masked.replace(/\D/g, "").length === 8) {
                            handleCepLookup(masked)
                          }
                        }}
                        placeholder="00000-000"
                        className="w-full h-11 px-3.5 rounded-xl border border-gray-200 text-sm text-gray-900 focus:outline-none focus:border-pink-500"
                      />
                    </div>

                    <div className="sm:col-span-4">
                      <label className="block text-xs font-bold text-gray-700 mb-1">
                        Endereço / Logradouro *
                      </label>
                      <input
                        type="text"
                        value={formState.address}
                        onChange={(e) =>
                          setFormState({ ...formState, address: e.target.value })
                        }
                        className="w-full h-11 px-3.5 rounded-xl border border-gray-200 text-sm text-gray-900 focus:outline-none focus:border-pink-500"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-xs font-bold text-gray-700 mb-1">
                        Número *
                      </label>
                      <input
                        type="text"
                        value={formState.number}
                        onChange={(e) =>
                          setFormState({ ...formState, number: e.target.value })
                        }
                        className="w-full h-11 px-3.5 rounded-xl border border-gray-200 text-sm text-gray-900 focus:outline-none focus:border-pink-500"
                      />
                    </div>

                    <div className="sm:col-span-4">
                      <label className="block text-xs font-bold text-gray-700 mb-1">
                        Complemento
                      </label>
                      <input
                        type="text"
                        value={formState.complement}
                        onChange={(e) =>
                          setFormState({
                            ...formState,
                            complement: e.target.value,
                          })
                        }
                        placeholder="Apto, Bloco, Casa..."
                        className="w-full h-11 px-3.5 rounded-xl border border-gray-200 text-sm text-gray-900 focus:outline-none focus:border-pink-500"
                      />
                    </div>

                    <div className="sm:col-span-4">
                      <label className="block text-xs font-bold text-gray-700 mb-1">
                        Cidade *
                      </label>
                      <input
                        type="text"
                        value={formState.city}
                        onChange={(e) =>
                          setFormState({ ...formState, city: e.target.value })
                        }
                        className="w-full h-11 px-3.5 rounded-xl border border-gray-200 text-sm text-gray-900 focus:outline-none focus:border-pink-500"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-xs font-bold text-gray-700 mb-1">
                        Estado (UF) *
                      </label>
                      <input
                        type="text"
                        maxLength={2}
                        value={formState.state}
                        onChange={(e) =>
                          setFormState({
                            ...formState,
                            state: e.target.value.toUpperCase(),
                          })
                        }
                        placeholder="SC"
                        className="w-full h-11 px-3.5 rounded-xl border border-gray-200 text-sm uppercase text-gray-900 focus:outline-none focus:border-pink-500"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Rodapé da Ficha: Ações Administrativas com SweetAlert */}
              <div className="px-6 py-4 bg-pink-50/50 border-t border-pink-100 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleRequestToggleStatus(formState)}
                    className={`min-h-[42px] px-4 py-2 rounded-2xl border text-xs font-extrabold inline-flex items-center gap-1.5 transition-all cursor-pointer ${
                      formState.status === "inativo"
                        ? "border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-600 hover:text-white"
                        : "border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-500 hover:text-white"
                    }`}
                  >
                    <Power className="w-4 h-4" />
                    <span>
                      {formState.status === "inativo"
                        ? "Reativar Cliente"
                        : "Desativar Cliente"}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleRequestDeleteCustomer(formState)}
                    className="min-h-[42px] px-4 py-2 rounded-2xl border border-rose-300 bg-rose-50 hover:bg-rose-600 hover:text-white text-rose-700 text-xs font-extrabold inline-flex items-center gap-1.5 transition-all cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span>Excluir Cadastro</span>
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={closeCustomerDrawer}
                    className="min-h-[42px] px-4 py-2 rounded-2xl border border-gray-200 bg-white hover:bg-gray-50 text-xs font-bold text-gray-700 cursor-pointer"
                  >
                    Fechar
                  </button>
                  <button
                    type="button"
                    onClick={handleRequestSaveCustomer}
                    className="min-h-[42px] px-5 py-2 rounded-2xl bg-pink-600 hover:bg-pink-700 text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-md cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Salvar Alterações</span>
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ===================================================================== */}
      {/* MODAL SWEETALERT DE VALIDAÇÃO PRÉVIA E CONFIRMAÇÃO DE AÇÕES           */}
      {/* ===================================================================== */}
      <AnimatePresence>
        {sweetAlert.open && (
          <motion.div
            className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <motion.div
              className="bg-white w-full max-w-md rounded-3xl p-6 sm:p-7 shadow-2xl border border-pink-100 text-center space-y-4"
              initial={{ scale: 0.9, opacity: 0, y: 12 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 12 }}
            >
              {/* Ícone Animado estilo SweetAlert */}
              <div className="mx-auto flex items-center justify-center">
                {sweetAlert.type === "success" && (
                  <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center ring-8 ring-emerald-50">
                    <CheckCircle2 className="w-9 h-9" />
                  </div>
                )}
                {sweetAlert.type === "warning" && (
                  <div className="w-16 h-16 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center ring-8 ring-amber-50">
                    <AlertTriangle className="w-9 h-9" />
                  </div>
                )}
                {sweetAlert.type === "error" && (
                  <div className="w-16 h-16 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center ring-8 ring-rose-50">
                    <XCircle className="w-9 h-9" />
                  </div>
                )}
                {sweetAlert.type === "danger" && (
                  <div className="w-16 h-16 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center ring-8 ring-rose-50">
                    <Trash2 className="w-9 h-9" />
                  </div>
                )}
                {sweetAlert.type === "question" && (
                  <div className="w-16 h-16 rounded-full bg-pink-100 text-pink-600 flex items-center justify-center ring-8 ring-pink-50">
                    <HelpCircle className="w-9 h-9" />
                  </div>
                )}
              </div>

              <h3 className="text-lg sm:text-xl font-black text-gray-900">
                {sweetAlert.title}
              </h3>

              <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">
                {sweetAlert.description}
              </p>

              {/* Lista de erros de validação prévia */}
              {sweetAlert.validationErrors &&
                sweetAlert.validationErrors.length > 0 && (
                  <ul className="text-left bg-amber-50 border border-amber-200 rounded-2xl p-3.5 space-y-1.5 text-xs font-bold text-amber-900">
                    {sweetAlert.validationErrors.map((err, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="text-amber-600">•</span>
                        <span>{err}</span>
                      </li>
                    ))}
                  </ul>
                )}

              {/* Campo de confirmação textual para exclusão definitiva */}
              {sweetAlert.requireConfirmationText && (
                <div className="text-left space-y-1.5">
                  <label className="block text-[11px] font-extrabold uppercase tracking-wider text-rose-700">
                    Confirmação de segurança obrigatória:
                  </label>
                  <input
                    type="text"
                    value={confirmationInput}
                    onChange={(e) =>
                      setConfirmationInput(e.target.value.toUpperCase())
                    }
                    placeholder={`Digite ${sweetAlert.requireConfirmationText} para liberar`}
                    className="w-full h-11 px-3.5 rounded-xl border-2 border-rose-200 text-center text-sm font-black tracking-widest text-rose-700 focus:outline-none focus:border-rose-500"
                  />
                </div>
              )}

              <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 pt-2">
                {sweetAlert.cancelLabel && (
                  <button
                    type="button"
                    disabled={isProcessingAction}
                    onClick={closeSweetAlert}
                    className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 rounded-2xl border border-gray-200 bg-gray-100 hover:bg-gray-200 text-xs font-extrabold text-gray-700 cursor-pointer disabled:opacity-50"
                  >
                    {sweetAlert.cancelLabel}
                  </button>
                )}

                <button
                  type="button"
                  disabled={
                    isProcessingAction ||
                    Boolean(
                      sweetAlert.requireConfirmationText &&
                        confirmationInput.trim() !==
                          sweetAlert.requireConfirmationText
                    )
                  }
                  onClick={async () => {
                    if (sweetAlert.onConfirm) {
                      await sweetAlert.onConfirm()
                    } else {
                      closeSweetAlert()
                    }
                  }}
                  className={`w-full sm:w-auto min-h-[44px] px-6 py-2.5 rounded-2xl text-xs font-extrabold text-white inline-flex items-center justify-center gap-2 shadow-md transition-all cursor-pointer disabled:opacity-40 ${
                    sweetAlert.type === "danger" || sweetAlert.type === "error"
                      ? "bg-rose-600 hover:bg-rose-700"
                      : sweetAlert.type === "warning"
                      ? "bg-amber-600 hover:bg-amber-700"
                      : sweetAlert.type === "success"
                      ? "bg-emerald-600 hover:bg-emerald-700"
                      : "bg-pink-600 hover:bg-pink-700"
                  }`}
                >
                  {isProcessingAction && (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  )}
                  <span>{sweetAlert.confirmLabel}</span>
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

