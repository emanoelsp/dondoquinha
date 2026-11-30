'use client'

import { useState } from 'react'
import Link from 'next/link'
import {
  Clock, HelpCircle, Mail, MessageCircle, Phone,
  ShoppingCart, Building, MapPin, Lightbulb,
  AlertTriangle, ThumbsUp, ChevronDown, Headphones, Send, CheckCircle2
} from 'lucide-react'
import { submitCustomerSupportTicket } from '../../services/contactService'

const faqs = [
  {
    q: 'Como posso rastrear meu pedido?',
    a: 'Acesse "Histórico de Pedidos" após fazer login na sua conta. Você receberá também um e-mail com o código de rastreamento assim que o pedido for despachado.',
  },
  {
    q: 'Qual é a política de devolução?',
    a: 'Aceitamos devoluções em até 30 dias após o recebimento para a maioria dos itens, desde que estejam em perfeito estado. Confira nossa página de Devoluções para mais detalhes.',
  },
  {
    q: 'Vocês fazem entregas internacionais?',
    a: 'Sim, enviamos para todo o mundo! Os custos e prazos de entrega variam de acordo com a localização. O frete é calculado no checkout.',
  },
  {
    q: 'Como faço para trocar um produto?',
    a: 'Entre em contato com nosso suporte em até 30 dias após o recebimento. Realizamos a troca de forma rápida e sem complicação.',
  },
  {
    q: 'Qual o prazo de entrega?',
    a: 'O prazo médio é de 5 a 10 dias úteis para todo o Brasil. Regiões Sul e Sudeste costumam receber em 3 a 5 dias úteis.',
  },
]

export default function ContactSection() {
  const [openFaq, setOpenFaq] = useState<number | null>(null)
  const [feedbackType, setFeedbackType] = useState<string>('melhoria')
  const [feedbackMessage, setFeedbackMessage] = useState<string>('')
  const [feedbackSentId, setFeedbackSentId] = useState<string | null>(null)
  const [isSending, setIsSending] = useState<boolean>(false)

  const handleSendFeedback = async () => {
    if (!feedbackMessage.trim() || isSending) return
    setIsSending(true)
    try {
      const ticketId = await submitCustomerSupportTicket({
        name: 'Visitante / Cliente Dondoquinha',
        email: 'contato@dondoquinha.com.br',
        phone: '',
        subject: feedbackType || 'melhoria',
        rating: 5,
        message: feedbackMessage.trim(),
      })
      setFeedbackSentId(ticketId)
      setFeedbackMessage('')
    } finally {
      setIsSending(false)
    }
  }

  return (
    <div className="mt-36 min-h-screen bg-gray-50">
      {/* Hero */}
      <div className="bg-gradient-to-r from-pink-600 to-pink-400 text-white">
        <div className="max-w-5xl mx-auto px-4 py-14 text-center">
          <h1 className="text-4xl md:text-5xl font-bold mb-3">Como podemos ajudar?</h1>
          <p className="text-pink-100 text-lg max-w-xl mx-auto">
            Estamos aqui para você. Escolha a melhor forma de entrar em contato.
          </p>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 py-12 space-y-12">

        {/* Cards de contato rápido */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[
            { icon: Mail, label: 'E-mail', value: 'contato@dondoquinha.com.br', href: 'mailto:contato@dondoquinha.com.br', sub: 'Respondemos em até 24h' },
            { icon: Phone, label: 'Telefone', value: '(11) 91234-5678', href: 'tel:+5511912345678', sub: 'Seg–Sex 9h–18h · Sáb 10h–16h' },
            { icon: MessageCircle, label: 'Chat ao Vivo', value: 'Iniciar conversa', href: '#', sub: 'Disponível 24/7' },
          ].map(({ icon: Icon, label, value, href, sub }) => (
            <a
              key={label}
              href={href}
              className="group flex flex-col items-center text-center bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-md hover:border-pink-200 p-6 transition-all duration-200"
            >
              <div className="w-12 h-12 bg-pink-100 group-hover:bg-pink-500 rounded-full flex items-center justify-center mb-4 transition-colors duration-200">
                <Icon className="w-6 h-6 text-pink-500 group-hover:text-white transition-colors duration-200" />
              </div>
              <span className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-1">{label}</span>
              <span className="text-sm font-semibold text-gray-800 mb-1">{value}</span>
              <span className="text-xs text-gray-400">{sub}</span>
            </a>
          ))}
        </div>

        {/* Informações + Horários */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Informações da empresa */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
            <div className="flex items-center gap-2 mb-5">
              <div className="w-8 h-8 bg-pink-100 rounded-full flex items-center justify-center">
                <Building className="w-4 h-4 text-pink-600" />
              </div>
              <h2 className="font-bold text-gray-800">Informações da Empresa</h2>
            </div>
            <dl className="space-y-3 text-sm">
              <div>
                <dt className="text-xs font-semibold text-gray-400 uppercase tracking-wide">CNPJ</dt>
                <dd className="text-gray-700 mt-0.5">12.345.678/0001-90</dd>
              </div>
              <div>
                <dt className="text-xs font-semibold text-gray-400 uppercase tracking-wide">Razão Social</dt>
                <dd className="text-gray-700 mt-0.5">Dondoquinha Acessórios Infantis LTDA</dd>
              </div>
              <div className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-pink-400 mt-0.5 flex-shrink-0" />
                <div>
                  <dt className="text-xs font-semibold text-gray-400 uppercase tracking-wide">Endereço</dt>
                  <dd className="text-gray-700 mt-0.5">Rua das Flores, 123 · São Paulo – SP · CEP 01234-567</dd>
                </div>
              </div>
            </dl>
          </div>

          {/* Horário */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
            <div className="flex items-center gap-2 mb-5">
              <div className="w-8 h-8 bg-pink-100 rounded-full flex items-center justify-center">
                <Clock className="w-4 h-4 text-pink-600" />
              </div>
              <h2 className="font-bold text-gray-800">Horário de Atendimento</h2>
            </div>
            <div className="space-y-3 text-sm">
              {[
                { dia: 'Segunda – Sexta', hora: '9h às 18h', online: false },
                { dia: 'Sábado', hora: '10h às 16h', online: false },
                { dia: 'Domingo', hora: 'Fechado', online: false },
                { dia: 'Loja Online', hora: '24 horas / 7 dias', online: true },
              ].map(({ dia, hora, online }) => (
                <div key={dia} className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0">
                  <div className="flex items-center gap-2">
                    {online && <ShoppingCart className="w-3.5 h-3.5 text-pink-400" />}
                    <span className="text-gray-600">{dia}</span>
                  </div>
                  <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
                    online ? 'bg-green-100 text-green-700' :
                    hora === 'Fechado' ? 'bg-gray-100 text-gray-500' :
                    'bg-pink-50 text-pink-700'
                  }`}>
                    {hora}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* FAQ */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="flex items-center gap-3 px-6 py-5 border-b border-gray-100 bg-gray-50">
            <div className="w-8 h-8 bg-pink-100 rounded-full flex items-center justify-center">
              <HelpCircle className="w-4 h-4 text-pink-600" />
            </div>
            <h2 className="font-bold text-gray-800">Perguntas Frequentes</h2>
          </div>
          <div className="divide-y divide-gray-100">
            {faqs.map((faq, i) => (
              <div key={i}>
                <button
                  onClick={() => setOpenFaq(openFaq === i ? null : i)}
                  className="w-full flex items-center justify-between px-6 py-4 text-left hover:bg-pink-50 transition-colors"
                >
                  <span className="text-sm font-semibold text-gray-800 pr-4">{faq.q}</span>
                  <ChevronDown className={`w-4 h-4 text-pink-400 flex-shrink-0 transition-transform duration-200 ${openFaq === i ? 'rotate-180' : ''}`} />
                </button>
                {openFaq === i && (
                  <div className="px-6 pb-4 text-sm text-gray-600 leading-relaxed bg-pink-50/50">
                    {faq.a}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Suporte + Sugestões */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Ajuda & Suporte */}
          <div className="bg-gradient-to-br from-pink-600 to-pink-400 rounded-2xl p-6 text-white shadow-lg shadow-pink-200">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center">
                <Headphones className="w-5 h-5" />
              </div>
              <h2 className="font-bold text-lg">Ajuda & Suporte</h2>
            </div>
            <p className="text-pink-100 text-sm mb-6">
              Precisa de ajuda? Nossa equipe está pronta para resolver qualquer questão de forma rápida e eficiente.
            </p>
            <div className="space-y-2">
              <Link
                href="/clientes/suporte"
                className="w-full bg-white text-pink-600 font-semibold py-2.5 rounded-xl hover:bg-pink-50 transition-colors text-sm flex items-center justify-center"
              >
                Fale com o Suporte
              </Link>
              <Link
                href="/clientes/suporte"
                className="w-full bg-white/20 hover:bg-white/30 text-white font-medium py-2.5 rounded-xl transition-colors text-sm flex items-center justify-center"
              >
                Abrir Chamado
              </Link>
            </div>
          </div>

          {/* Área de Sugestões */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
            <div className="flex items-center gap-3 mb-5">
              <div className="w-8 h-8 bg-pink-100 rounded-full flex items-center justify-center">
                <Lightbulb className="w-4 h-4 text-pink-600" />
              </div>
              <h2 className="font-bold text-gray-800">Área de Sugestões</h2>
            </div>

            <div className="space-y-2 mb-4">
              {[
                { icon: ThumbsUp, label: 'Sugestões de Melhoria', value: 'melhoria' },
                { icon: AlertTriangle, label: 'Relato de Problemas', value: 'problema' },
                { icon: MessageCircle, label: 'Sugestões de Uso', value: 'uso' },
              ].map(({ icon: Icon, label, value }) => (
                <button
                  key={value}
                  onClick={() => setFeedbackType(value)}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl border text-sm font-medium transition-all ${
                    feedbackType === value
                      ? 'border-pink-400 bg-pink-50 text-pink-700'
                      : 'border-gray-200 text-gray-600 hover:border-pink-200 hover:bg-pink-50/50'
                  }`}
                >
                  <Icon className="w-4 h-4 text-pink-500 flex-shrink-0" />
                  {label}
                </button>
              ))}
            </div>

            <textarea
              rows={3}
              value={feedbackMessage}
              onChange={(e) => setFeedbackMessage(e.target.value)}
              placeholder="Escreva sua mensagem, dúvida ou sugestão..."
              className="w-full rounded-xl border border-gray-200 p-3 text-sm text-gray-800 placeholder:text-gray-400 focus:outline-none focus:border-pink-400 mb-3"
            />

            {feedbackSentId && (
              <div className="mb-3 rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs font-bold text-emerald-800 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Mensagem enviada com sucesso!</span>
              </div>
            )}

            <button
              type="button"
              onClick={handleSendFeedback}
              disabled={!feedbackMessage.trim() || isSending}
              className="w-full flex items-center justify-center gap-2 bg-pink-500 hover:bg-pink-600 disabled:opacity-50 text-white font-semibold py-2.5 rounded-xl transition-colors text-sm cursor-pointer"
            >
              <Send className="w-4 h-4" />
              {isSending ? 'Enviando...' : 'Enviar Feedback'}
            </button>
          </div>
        </div>

      </div>
    </div>
  )
}
