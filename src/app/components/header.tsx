"use client"

import type React from "react"
import { useState, useEffect, Suspense } from "react"
import Link from "next/link"
import {
  User,
  Search,
  ShoppingCart,
  Menu,
  X,
  UserPlus,
  ChevronRight,
  Package,
  LogOut,
  ShieldCheck,
  Sparkles,
  ChevronUp,
  ChevronDown,
} from "lucide-react"
import { motion, AnimatePresence } from "framer-motion"
import { useRouter, usePathname, useSearchParams } from "next/navigation"
import LoginComponent, { type OpenLoginEventDetail } from "../components/login"
import { LogoEmblem } from "./LogoEmblem"
import { subscribeToAuthState, logoutCustomer } from "../../services/clienteService"
import { getCartCount, CART_UPDATED_EVENT } from "../../services/cartService"

const navItems = [
  { label: "Início", href: "/" },
  { label: "Coleção", href: "/produtos" },
  { label: "Acessórios", href: "/produtos?acessorios=true" },
  { label: "Outlet", href: "/produtos?promocao=true" },
  { label: "Kits", href: "/produtos?kits=true" },
  { label: "Contatos", href: "/contatos" },
]

function HeaderContent() {
  const [isScrolled, setIsScrolled] = useState(false)
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const [isCustomerBarCollapsed, setIsCustomerBarCollapsed] = useState(false)
  const [isLoginOpen, setIsLoginOpen] = useState(false)
  const [loginPrefillEmail, setLoginPrefillEmail] = useState("")
  const [loginWelcomeMessage, setLoginWelcomeMessage] = useState("")
  const [isLoggedIn, setIsLoggedIn] = useState(false)
  const [cartCount, setCartCount] = useState(0)

  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  const isCustomerArea =
    pathname === "/clientes" ||
    pathname.startsWith("/clientes/pedidos") ||
    pathname.startsWith("/clientes/suporte") ||
    pathname.startsWith("/avaliacoes") ||
    pathname === "/carrinho"
  const showAuthenticatedActions = isLoggedIn || isCustomerArea

  // Botão da Lupa (Buscar) no Menu Principal aparece somente quando Início (/) está ativo
  const showMainSearchButton = pathname === "/"

  const isItemActive = (href: string) => {
    const [path, query] = href.split("?")
    if (pathname !== path) return false
    if (!query) {
      if (path === "/produtos") {
        return (
          !searchParams.get("acessorios") &&
          !searchParams.get("promocao") &&
          !searchParams.get("kits")
        )
      }
      return true
    }
    const params = new URLSearchParams(query)
    for (const [key, value] of params.entries()) {
      if (searchParams.get(key) !== value) return false
    }
    return true
  }

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 50)
    window.addEventListener("scroll", handleScroll)
    return () => window.removeEventListener("scroll", handleScroll)
  }, [])

  useEffect(() => {
    const unsubscribe = subscribeToAuthState((user) => {
      setIsLoggedIn(Boolean(user))
    })
    return () => unsubscribe()
  }, [])

  useEffect(() => {
    const updateCount = () => setCartCount(getCartCount())
    updateCount()
    window.addEventListener(CART_UPDATED_EVENT, updateCount)
    window.addEventListener("storage", updateCount)
    return () => {
      window.removeEventListener(CART_UPDATED_EVENT, updateCount)
      window.removeEventListener("storage", updateCount)
    }
  }, [])

  useEffect(() => {
    setIsMobileMenuOpen(false)
  }, [pathname])

  useEffect(() => {
    const handleOpenLogin = (event: Event) => {
      const customEvent = event as CustomEvent<OpenLoginEventDetail>
      setLoginPrefillEmail(customEvent.detail?.email || "")
      setLoginWelcomeMessage(customEvent.detail?.welcomeMessage || "")
      setIsLoginOpen(true)
    }

    window.addEventListener("dondoquinha:open-login", handleOpenLogin)
    return () => window.removeEventListener("dondoquinha:open-login", handleOpenLogin)
  }, [])

  const handleLogout = async () => {
    await logoutCustomer()
    setIsLoggedIn(false)
    setIsMobileMenuOpen(false)
    router.push("/")
  }

  // Oculta o cabeçalho da vitrine na rota administrativa (/gestor)
  if (pathname?.startsWith("/gestor")) {
    return null
  }

  return (
    <>
      <header className="fixed top-0 left-0 right-0 z-50 bg-white/95 backdrop-blur-md border-b border-pink-100 shadow-xs transition-all duration-300">
        {/* 1. Barra de promoção no topo */}
        <AnimatePresence>
          {!isScrolled && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.22 }}
              className="overflow-hidden bg-gradient-to-r from-pink-600 via-pink-500 to-pink-600 text-white text-[11px] sm:text-xs text-center py-1.5 px-3 font-medium"
            >
              <span className="inline-flex items-center gap-1.5">
                <Sparkles className="w-3 h-3 text-amber-300 shrink-0" />
                <span>
                  Frete{" "}
                  <strong className="underline underline-offset-2">grátis</strong> na
                  primeira compra &nbsp;·&nbsp; Compras acima de R$100 até{" "}
                  <strong>5× sem juros</strong>
                </span>
              </span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* 2. Menu Principal Estilizado */}
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16 sm:h-20 gap-2">
            {/* LOGO REMODELADA (Emblema Vetorial Boutique + Tipografia Editorial Mobile-First) */}
            <Link
              href="/"
              className="group flex items-center gap-2.5 sm:gap-3 py-1.5 pr-2 rounded-2xl focus:outline-none focus:ring-2 focus:ring-pink-400/30 transition-all shrink-0"
            >
              <LogoEmblem size="md" />
              <div className="flex flex-col">
                <div className="flex items-center gap-1">
                  <span className="text-base sm:text-xl font-black tracking-[-0.03em] bg-gradient-to-r from-gray-900 via-pink-950 to-pink-700 bg-clip-text text-transparent group-hover:from-pink-600 group-hover:to-pink-500 transition-all leading-none">
                    Dondoquinha
                  </span>
                  <span className="w-1.5 h-1.5 rounded-full bg-pink-500 shadow-xs shadow-pink-400" />
                </div>
                <span className="text-[9px] sm:text-[10px] font-extrabold uppercase tracking-[0.18em] text-pink-500 mt-0.5 leading-none">
                  Acessórios Infantis
                </span>
              </div>
            </Link>

            {/* Navegação Central Desktop Estilizada */}
            <nav
              aria-label="Menu principal"
              className="hidden lg:flex items-center gap-1 bg-pink-50/60 border border-pink-100/90 rounded-full p-1.5"
            >
              {navItems.map((item) => {
                const active = isItemActive(item.href)
                return (
                  <Link
                    key={item.label}
                    href={item.href}
                    className={`relative px-4 py-2 min-h-[38px] inline-flex items-center text-xs xl:text-sm font-bold rounded-full transition-all duration-200 ${
                      active
                        ? "bg-pink-500 text-white shadow-xs"
                        : "text-gray-600 hover:text-pink-600 hover:bg-white/80"
                    }`}
                  >
                    {item.label}
                  </Link>
                )
              })}
            </nav>

            {/* Ações do Menu Principal (Direita) */}
            <div className="flex items-center gap-1.5 sm:gap-2">
              {showAuthenticatedActions ? (
                /* QUANDO LOGADO: Lupa (só quando Início está ativo) + Botão de Sair */
                <>
                  {showMainSearchButton && (
                    <button
                      type="button"
                      onClick={() => router.push("/produtos")}
                      title="Buscar produtos"
                      aria-label="Buscar produtos"
                      className="w-11 h-11 inline-flex items-center justify-center text-gray-600 hover:text-pink-600 hover:bg-pink-50 rounded-full transition-colors"
                    >
                      <Search className="w-5 h-5" />
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={handleLogout}
                    className="min-h-[44px] px-3.5 sm:px-4 inline-flex items-center justify-center gap-1.5 text-xs sm:text-sm font-bold text-red-600 hover:text-white bg-red-50 hover:bg-red-600 border border-red-200 hover:border-red-600 rounded-full transition-all shadow-2xs"
                    title="Sair da conta"
                    aria-label="Sair da conta"
                  >
                    <LogOut className="w-4 h-4 shrink-0" />
                    <span>Sair</span>
                  </button>

                  {/* Botão em Mobile para Ocultar/Expandir a barra de 4 cards caso deseje mais tela */}
                  <button
                    type="button"
                    onClick={() => setIsCustomerBarCollapsed(!isCustomerBarCollapsed)}
                    className="md:hidden w-11 h-11 inline-flex items-center justify-center rounded-full bg-pink-50 text-pink-600 border border-pink-200"
                    aria-label={
                      isCustomerBarCollapsed
                        ? "Mostrar menu da cliente"
                        : "Recolher menu da cliente"
                    }
                    title="Alternar barra da cliente"
                  >
                    {isCustomerBarCollapsed ? (
                      <ChevronDown className="w-4 h-4" />
                    ) : (
                      <ChevronUp className="w-4 h-4" />
                    )}
                  </button>
                </>
              ) : (
                /* QUANDO NÃO LOGADO: Entrar, Cadastrar, Lupa (antes do carrinho, só quando Início está ativo) e Carrinho */
                <>
                  <button
                    onClick={() => setIsLoginOpen(true)}
                    className="hidden sm:inline-flex min-h-[44px] items-center gap-1.5 px-3.5 py-2 text-sm font-bold text-gray-700 hover:text-pink-600 hover:bg-pink-50 rounded-full transition-colors"
                  >
                    <User className="w-4 h-4 text-pink-500" />
                    Entrar
                  </button>

                  <Link
                    href="/clientes/cadastro"
                    className="hidden sm:inline-flex min-h-[44px] items-center gap-1.5 px-4 py-2 text-sm font-bold text-white bg-pink-500 hover:bg-pink-600 rounded-full shadow-xs transition-colors"
                  >
                    <UserPlus className="w-4 h-4" />
                    Cadastrar
                  </Link>

                  {showMainSearchButton && (
                    <button
                      type="button"
                      onClick={() => router.push("/produtos")}
                      title="Buscar produtos"
                      aria-label="Buscar produtos"
                      className="w-11 h-11 inline-flex items-center justify-center text-gray-600 hover:text-pink-600 hover:bg-pink-50 rounded-full transition-colors"
                    >
                      <Search className="w-5 h-5" />
                    </button>
                  )}

                  <Link
                    href="/carrinho"
                    className={`relative w-11 h-11 inline-flex items-center justify-center rounded-full transition-colors ${
                      pathname === "/carrinho"
                        ? "text-pink-600 bg-pink-100"
                        : "text-gray-600 hover:text-pink-600 hover:bg-pink-50"
                    }`}
                    aria-label="Carrinho de compras"
                    title="Ver produtos no carrinho"
                  >
                    <ShoppingCart className="w-5 h-5" />
                    <span className="absolute top-1 right-1 min-w-[18px] h-[18px] px-1 bg-pink-500 text-white text-[10px] font-bold tabular-nums rounded-full flex items-center justify-center">
                      {cartCount}
                    </span>
                  </Link>
                </>
              )}

              {/* Mobile toggle (44x44px) */}
              <button
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                className="lg:hidden w-11 h-11 inline-flex items-center justify-center text-gray-700 hover:text-pink-600 hover:bg-pink-50 rounded-full transition-colors"
                aria-label="Menu"
              >
                {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>
        </div>

        {/* 3. SUB-MENU DA CLIENTE ABAIXO DO MENU PRINCIPAL (SÓ APARECE DEPOIS DE LOGADO) */}
        {/* Ordem solicitada: 1. Meu Perfil | 2. Meus Pedidos | 3. Suporte & Trocas | 4. Meu Carrinho */}
        {showAuthenticatedActions && !isCustomerBarCollapsed && (
          <div className="bg-gradient-to-r from-[#230814] via-[#2b0b19] to-[#230814] text-white border-t border-pink-900/40 shadow-md">
            <div className="max-w-6xl mx-auto px-3 sm:px-6 lg:px-8 py-2.5 sm:py-3">
              <nav
                aria-label="Acesso rápido da cliente"
                className="grid grid-cols-2 md:grid-cols-4 gap-2 sm:gap-3.5"
              >
                {/* 1. Meu Perfil */}
                <Link
                  href="/clientes"
                  className={`min-h-[52px] sm:min-h-[58px] rounded-2xl p-2.5 sm:p-3 flex items-center gap-2.5 sm:gap-3 border transition-all ${
                    pathname === "/clientes"
                      ? "bg-white/15 border-pink-400 shadow-sm ring-1 ring-pink-400/40"
                      : "bg-white/[0.06] hover:bg-white/[0.12] border-white/10 hover:border-pink-400/40"
                  }`}
                >
                  <span className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-pink-500/25 text-pink-300 flex items-center justify-center shrink-0">
                    <User className="w-4 h-4 sm:w-5 sm:h-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-extrabold text-white truncate">
                      Meu Perfil
                    </p>
                    <p className="text-[10px] sm:text-[11px] text-pink-200/75 truncate">
                      Dados e endereço
                    </p>
                  </div>
                </Link>

                {/* 2. Meus Pedidos */}
                <Link
                  href="/clientes/pedidos"
                  className={`min-h-[52px] sm:min-h-[58px] rounded-2xl p-2.5 sm:p-3 flex items-center gap-2.5 sm:gap-3 border transition-all ${
                    pathname.startsWith("/clientes/pedidos")
                      ? "bg-white/15 border-pink-400 shadow-sm ring-1 ring-pink-400/40"
                      : "bg-white/[0.06] hover:bg-white/[0.12] border-white/10 hover:border-pink-400/40"
                  }`}
                >
                  <span className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-pink-500/25 text-pink-300 flex items-center justify-center shrink-0">
                    <Package className="w-4 h-4 sm:w-5 sm:h-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-extrabold text-white truncate">
                      Meus Pedidos
                    </p>
                    <p className="text-[10px] sm:text-[11px] text-pink-200/75 truncate">
                      Rastrear entrega
                    </p>
                  </div>
                </Link>

                {/* 3. Suporte & Trocas */}
                <Link
                  href="/clientes/suporte"
                  className={`min-h-[52px] sm:min-h-[58px] rounded-2xl p-2.5 sm:p-3 flex items-center gap-2.5 sm:gap-3 border transition-all ${
                    pathname.startsWith("/clientes/suporte")
                      ? "bg-white/15 border-emerald-400 shadow-sm ring-1 ring-emerald-400/40"
                      : "bg-white/[0.06] hover:bg-white/[0.12] border-white/10 hover:border-emerald-400/40"
                  }`}
                >
                  <span className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-emerald-500/20 text-emerald-300 flex items-center justify-center shrink-0">
                    <ShieldCheck className="w-4 h-4 sm:w-5 sm:h-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-extrabold text-white truncate">
                      Suporte & Trocas
                    </p>
                    <p className="text-[10px] sm:text-[11px] text-pink-200/75 truncate">
                      Garantia 30 dias
                    </p>
                  </div>
                </Link>

                {/* 4. Meu Carrinho */}
                <Link
                  href="/carrinho"
                  className={`min-h-[52px] sm:min-h-[58px] rounded-2xl p-2.5 sm:p-3 flex items-center justify-between gap-2 border transition-all ${
                    pathname === "/carrinho"
                      ? "bg-white/15 border-pink-400 shadow-sm ring-1 ring-pink-400/40"
                      : "bg-white/[0.06] hover:bg-white/[0.12] border-white/10 hover:border-pink-400/40"
                  }`}
                >
                  <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                    <span className="relative w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-pink-500/25 text-pink-300 flex items-center justify-center shrink-0">
                      <ShoppingCart className="w-4 h-4 sm:w-5 sm:h-5" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-extrabold text-white truncate">
                        Meu Carrinho
                      </p>
                      <p className="text-[10px] sm:text-[11px] text-pink-200/75 truncate">
                        Finalizar compra
                      </p>
                    </div>
                  </div>
                  <span className="min-w-[24px] h-6 px-1.5 rounded-full bg-pink-500 text-white text-xs font-black tabular-nums flex items-center justify-center shrink-0 shadow-xs">
                    {cartCount}
                  </span>
                </Link>
              </nav>
            </div>
          </div>
        )}
      </header>

      {/* Espaçador automático quando a barra de 4 cards está visível para nunca cobrir o conteúdo da página */}
      {showAuthenticatedActions && !isCustomerBarCollapsed && (
        <div className="h-32 md:h-20" aria-hidden="true" />
      )}

      {/* Mobile drawer com Safe Area e Thumb Zone */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-40 bg-black/40 backdrop-blur-xs"
              onClick={() => setIsMobileMenuOpen(false)}
            />
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", damping: 28, stiffness: 220 }}
              className="fixed top-0 right-0 z-50 h-full w-80 max-w-[88vw] bg-white shadow-2xl flex flex-col pb-[env(safe-area-inset-bottom)]"
            >
              {/* Topo do Drawer Mobile com a Nova Logo */}
              <div className="flex items-center justify-between px-5 py-4 border-b border-pink-100">
                <Link
                  href="/"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="group flex items-center gap-2.5"
                >
                  <LogoEmblem size="sm" />
                  <div className="flex flex-col">
                    <span className="text-base font-black text-gray-900 leading-none">
                      Dondoquinha
                    </span>
                    <span className="text-[9px] font-extrabold uppercase tracking-widest text-pink-500 mt-0.5">
                      Acessórios Infantis
                    </span>
                  </div>
                </Link>
                <button
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="w-11 h-11 inline-flex items-center justify-center text-gray-400 hover:text-pink-600 rounded-full"
                  aria-label="Fechar menu"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <nav className="flex-1 overflow-y-auto py-2 px-3 space-y-1">
                {navItems.map((item) => {
                  const active = isItemActive(item.href)
                  return (
                    <Link
                      key={item.label}
                      href={item.href}
                      className={`min-h-[48px] flex items-center justify-between px-4 py-3 rounded-2xl text-sm font-semibold transition-colors ${
                        active
                          ? "text-pink-700 bg-pink-50 font-bold"
                          : "text-gray-700 hover:text-pink-600 hover:bg-pink-50/60"
                      }`}
                      onClick={() => setIsMobileMenuOpen(false)}
                    >
                      {item.label}
                      <ChevronRight className="w-4 h-4 opacity-50" />
                    </Link>
                  )
                })}
              </nav>

              <div className="p-4 border-t border-pink-100 bg-pink-50/30 space-y-2.5">
                {showAuthenticatedActions ? (
                  <>
                    <div className="grid grid-cols-2 gap-2">
                      <Link
                        href="/clientes"
                        onClick={() => setIsMobileMenuOpen(false)}
                        className="min-h-[48px] flex items-center justify-center gap-2 text-xs font-bold text-pink-700 bg-white border border-pink-200 rounded-2xl hover:bg-pink-50 transition-colors"
                      >
                        <User className="w-4 h-4" />
                        Meu Perfil
                      </Link>
                      <Link
                        href="/clientes/pedidos"
                        onClick={() => setIsMobileMenuOpen(false)}
                        className="min-h-[48px] flex items-center justify-center gap-2 text-xs font-bold text-white bg-pink-500 rounded-2xl hover:bg-pink-600 transition-colors"
                      >
                        <Package className="w-4 h-4" />
                        Meus Pedidos
                      </Link>
                      <Link
                        href="/clientes/suporte"
                        onClick={() => setIsMobileMenuOpen(false)}
                        className="min-h-[48px] flex items-center justify-center gap-2 text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-2xl hover:bg-emerald-100 transition-colors"
                      >
                        <ShieldCheck className="w-4 h-4" />
                        Suporte & Trocas
                      </Link>
                      <Link
                        href="/carrinho"
                        onClick={() => setIsMobileMenuOpen(false)}
                        className="min-h-[48px] flex items-center justify-center gap-2 text-xs font-bold text-pink-700 bg-pink-100 border border-pink-200 rounded-2xl hover:bg-pink-200 transition-colors"
                      >
                        <ShoppingCart className="w-4 h-4" />
                        Carrinho ({cartCount})
                      </Link>
                    </div>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="min-h-[48px] flex items-center justify-center gap-2 w-full text-xs font-bold text-red-600 bg-white border border-red-200 rounded-2xl hover:bg-red-50 transition-colors"
                    >
                      <LogOut className="w-4 h-4" />
                      Sair da Minha Conta
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      onClick={() => {
                        setIsLoginOpen(true)
                        setIsMobileMenuOpen(false)
                      }}
                      className="min-h-[48px] flex items-center justify-center gap-2 w-full text-sm font-bold text-pink-600 bg-white border border-pink-300 rounded-2xl hover:bg-pink-50 transition-colors"
                    >
                      <User className="w-4 h-4" />
                      Entrar
                    </button>
                    <Link
                      href="/clientes/cadastro"
                      className="min-h-[48px] flex items-center justify-center gap-2 w-full text-sm font-bold text-white bg-pink-500 rounded-2xl hover:bg-pink-600 transition-colors"
                      onClick={() => setIsMobileMenuOpen(false)}
                    >
                      <UserPlus className="w-4 h-4" />
                      Cadastrar
                    </Link>
                  </>
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {isLoginOpen && (
        <LoginComponent
          initialEmail={loginPrefillEmail}
          welcomeMessage={loginWelcomeMessage}
          onClose={() => {
            setIsLoginOpen(false)
            setLoginPrefillEmail("")
            setLoginWelcomeMessage("")
          }}
        />
      )}
    </>
  )
}

export default function Header() {
  return (
    <Suspense fallback={<div className="h-24 sm:h-28 bg-white border-b border-pink-100" />}>
      <HeaderContent />
    </Suspense>
  )
}
