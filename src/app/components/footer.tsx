"use client"

import { useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { LogoEmblem } from "./LogoEmblem"
import {
  Facebook,
  Instagram,
  Youtube,
  MapPin,
  Phone,
  Mail,
  Heart,
  ChevronDown,
  ShieldCheck,
  Truck,
  ArrowUp,
  Clock,
  Sparkles,
} from "lucide-react"

const storeLinks = [
  { label: "Início", href: "/" },
  { label: "Coleção Completa", href: "/produtos" },
  { label: "Acessórios (Tiaras & Laços)", href: "/produtos?acessorios=true" },
  { label: "Kits Exclusivos", href: "/produtos?kits=true" },
  { label: "Outlet com Desconto", href: "/produtos?promocao=true" },
]

const customerLinks = [
  { label: "Meu Perfil e Endereço", href: "/clientes" },
  { label: "Acompanhar Meus Pedidos", href: "/clientes/pedidos" },
  { label: "Avaliar Produtos do Pedido", href: "/avaliacoes" },
  { label: "Suporte, Trocas & Devoluções", href: "/clientes/suporte" },
  { label: "Produtos no Carrinho", href: "/carrinho" },
]

const policyLinks = [
  { label: "Política de Privacidade (LGPD)", href: "/contatos" },
  { label: "Termos de Uso", href: "/contatos" },
]

const socialLinks = [
  { icon: Instagram, href: "https://instagram.com", label: "Instagram" },
  { icon: Facebook, href: "https://facebook.com", label: "Facebook" },
  { icon: Youtube, href: "https://youtube.com", label: "YouTube" },
]

type AccordionId = "loja" | "cliente" | "contato"

export default function Footer() {
  const pathname = usePathname()
  const [openAccordion, setOpenAccordion] = useState<AccordionId | null>("cliente")

  if (pathname?.startsWith("/gestor")) {
    return null
  }

  const toggleAccordion = (id: AccordionId) => {
    setOpenAccordion((prev) => (prev === id ? null : id))
  }

  const scrollToTop = () => {
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" })
    }
  }

  return (
    <footer className="bg-gradient-to-b from-[#230814] via-[#1a0610] to-[#12040b] text-white border-t border-pink-900/40 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
      {/* Corpo Principal do Rodapé */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 lg:gap-10">
          {/* Coluna 1: Nova Logo Remodelada & Identidade da Marca (4 colunas no desktop) */}
          <div className="md:col-span-4 space-y-5">
            <div className="flex items-center justify-between gap-2">
              <Link href="/" className="group inline-flex items-center gap-3">
                <LogoEmblem size="md" />
                <div className="flex flex-col">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xl font-black tracking-[-0.03em] text-white group-hover:text-pink-300 transition-colors leading-none">
                      Dondoquinha
                    </span>
                    <span className="w-1.5 h-1.5 rounded-full bg-pink-400" />
                  </div>
                  <span className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-pink-300 mt-1 leading-none">
                    Acessórios Infantis
                  </span>
                </div>
              </Link>

              <span className="inline-flex md:hidden items-center gap-1 rounded-full bg-pink-500/20 border border-pink-400/30 px-2.5 py-1 text-[11px] font-bold text-pink-200">
                <Sparkles className="w-3 h-3 text-amber-300" />
                Loja Oficial
              </span>
            </div>

            <p className="text-xs sm:text-sm text-pink-100/75 leading-relaxed">
              Acessórios infantis feitos à mão com amor, conforto e acabamento impecável
              para encantar cada momento da sua pequena.
            </p>

            {/* Selos de Confiança */}
            <div className="flex flex-wrap gap-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold px-3 py-1.5 rounded-xl bg-white/5 text-pink-100 border border-white/10">
                <Truck className="w-3.5 h-3.5 text-pink-400" />
                Envio para todo o Brasil
              </span>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold px-3 py-1.5 rounded-xl bg-white/5 text-emerald-200 border border-white/10">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                SSL & LGPD Seguro
              </span>
            </div>

            {/* Redes Sociais com Touch Target 44x44px */}
            <div className="flex items-center gap-2.5 pt-1">
              {socialLinks.map(({ icon: Icon, href, label }) => (
                <a
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={label}
                  className="w-11 h-11 rounded-2xl bg-white/10 hover:bg-pink-500 border border-white/10 flex items-center justify-center transition-colors"
                >
                  <Icon className="w-4 h-4" />
                </a>
              ))}
            </div>
          </div>

          {/* Coluna 2: Explorar Loja (Accordion no Mobile / Aberto no Desktop) */}
          <div className="md:col-span-3 border-t border-white/10 md:border-t-0 pt-4 md:pt-0">
            <button
              type="button"
              onClick={() => toggleAccordion("loja")}
              className="w-full min-h-[44px] md:min-h-0 flex items-center justify-between text-left md:cursor-default"
              aria-expanded={openAccordion === "loja"}
            >
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-pink-400">
                Explorar Coleção
              </h3>
              <ChevronDown
                className={`w-4 h-4 text-pink-300 md:hidden transition-transform duration-200 ${
                  openAccordion === "loja" ? "rotate-180" : ""
                }`}
              />
            </button>

            <ul
              className={`mt-3 md:mt-4 space-y-1.5 ${
                openAccordion === "loja" ? "block" : "hidden md:block"
              }`}
            >
              {storeLinks.map(({ label, href }) => (
                <li key={label}>
                  <Link
                    href={href}
                    className="min-h-[40px] md:min-h-[34px] flex items-center text-xs sm:text-sm text-pink-100/75 hover:text-white transition-colors py-1"
                  >
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Coluna 3: Área da Cliente & Políticas (Accordion no Mobile / Aberto no Desktop) */}
          <div className="md:col-span-2 border-t border-white/10 md:border-t-0 pt-4 md:pt-0">
            <button
              type="button"
              onClick={() => toggleAccordion("cliente")}
              className="w-full min-h-[44px] md:min-h-0 flex items-center justify-between text-left md:cursor-default"
              aria-expanded={openAccordion === "cliente"}
            >
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-pink-400">
                Área da Cliente
              </h3>
              <ChevronDown
                className={`w-4 h-4 text-pink-300 md:hidden transition-transform duration-200 ${
                  openAccordion === "cliente" ? "rotate-180" : ""
                }`}
              />
            </button>

            <ul
              className={`mt-3 md:mt-4 space-y-1.5 ${
                openAccordion === "cliente" ? "block" : "hidden md:block"
              }`}
            >
              {customerLinks.map(({ label, href }) => (
                <li key={label}>
                  <Link
                    href={href}
                    className="min-h-[40px] md:min-h-[34px] flex items-center text-xs sm:text-sm text-pink-100/75 hover:text-white transition-colors py-1"
                  >
                    {label}
                  </Link>
                </li>
              ))}
              {policyLinks.map(({ label, href }) => (
                <li key={label}>
                  <Link
                    href={href}
                    className="min-h-[40px] md:min-h-[34px] flex items-center text-xs text-pink-200/55 hover:text-white transition-colors py-1"
                  >
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Coluna 4: Atendimento & Horários (Accordion no Mobile / Aberto no Desktop) */}
          <div className="md:col-span-3 border-t border-white/10 md:border-t-0 pt-4 md:pt-0">
            <button
              type="button"
              onClick={() => toggleAccordion("contato")}
              className="w-full min-h-[44px] md:min-h-0 flex items-center justify-between text-left md:cursor-default"
              aria-expanded={openAccordion === "contato"}
            >
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-pink-400">
                Central de Atendimento
              </h3>
              <ChevronDown
                className={`w-4 h-4 text-pink-300 md:hidden transition-transform duration-200 ${
                  openAccordion === "contato" ? "rotate-180" : ""
                }`}
              />
            </button>

            <div
              className={`mt-3 md:mt-4 space-y-3.5 ${
                openAccordion === "contato" ? "block" : "hidden md:block"
              }`}
            >
              <a
                href="tel:+5511912345678"
                className="min-h-[44px] flex items-center gap-3 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/10 px-3.5 py-2.5 transition-colors"
              >
                <Phone className="w-4 h-4 text-pink-400 shrink-0" />
                <div>
                  <p className="text-xs font-bold text-white">(11) 91234-5678</p>
                  <p className="text-[11px] text-pink-200/70">WhatsApp e Telefone</p>
                </div>
              </a>

              <a
                href="mailto:contato@dondoquinha.com.br"
                className="min-h-[44px] flex items-center gap-3 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/10 px-3.5 py-2.5 transition-colors"
              >
                <Mail className="w-4 h-4 text-pink-400 shrink-0" />
                <div className="min-w-0">
                  <p className="text-xs font-bold text-white truncate">
                    contato@dondoquinha.com.br
                  </p>
                  <p className="text-[11px] text-pink-200/70">Atendimento por e-mail</p>
                </div>
              </a>

              <div className="rounded-2xl bg-white/5 border border-white/10 p-3.5 space-y-1 text-xs">
                <p className="font-bold text-pink-200 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-pink-400" />
                  Horário de Atendimento
                </p>
                <p className="text-pink-100/70">Seg a Sex: 09h às 18h · Sáb: 10h às 16h</p>
                <p className="text-pink-100/70 flex items-center gap-1.5 pt-0.5">
                  <MapPin className="w-3.5 h-3.5 text-pink-400 shrink-0" />
                  São Paulo – SP · Loja Online 24h
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Barra Inferior + Voltar ao Topo */}
      <div className="border-t border-white/10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="text-center sm:text-left space-y-0.5">
            <p className="text-xs text-pink-100/70 flex items-center justify-center sm:justify-start gap-1.5">
              © {new Date().getFullYear()} Dondoquinha Acessórios Infantis. Feito com{" "}
              <Heart className="w-3.5 h-3.5 text-pink-500 fill-pink-500 shrink-0" /> para
              as pequenas.
            </p>
            <p className="text-[11px] text-pink-200/45">
              CNPJ: 00.000.000/0001-00 · Todos os direitos reservados.
            </p>
          </div>

          <button
            type="button"
            onClick={scrollToTop}
            className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-white/10 hover:bg-pink-500 text-xs font-bold text-white border border-white/15 transition-colors"
            aria-label="Voltar ao topo da página"
          >
            <span>Voltar ao topo</span>
            <ArrowUp className="w-4 h-4" />
          </button>
        </div>
      </div>
    </footer>
  )
}
