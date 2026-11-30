"use client"

import Image from 'next/image'
import Link from 'next/link'
import { useState, useEffect } from 'react'
import { Truck, ShieldCheck, Tag, Heart, Phone, ChevronLeft, ChevronRight } from 'lucide-react'
import Destaques from './produtos/destaques'
import Outlet from './produtos/outlet'
import Categorias from './categorias/pesquisacategorias'
import Avaliacoes from './avaliacoes/recentes'
import Kits from './produtos/kits'

const carouselSlides = [
  {
    src: '/imagens/cs_1.png',
    label: 'Nova coleção',
    title: 'Descubra nossas ofertas imperdíveis!',
    subtitle: 'Qualidade e preços incríveis esperam por você.',
  },
  {
    src: '/imagens/cs_2.png',
    label: 'Acessórios infantis',
    title: 'Tudo para transformar o visual da sua pequena!',
    subtitle: 'Tiaras, laços, kits e muito mais com frete grátis.',
  },
  {
    src: '/imagens/cs_3.png',
    label: 'Outlet exclusivo',
    title: 'Preços incríveis no nosso outlet!',
    subtitle: 'Produtos selecionados com descontos especiais.',
  },
]

const benefits = [
  { icon: Truck, label: 'Frete Rápido', desc: 'Entrega em todo Brasil' },
  { icon: ShieldCheck, label: 'Compra Segura', desc: 'Dados protegidos' },
  { icon: Tag, label: 'Melhores Ofertas', desc: 'Preços imbatíveis' },
  { icon: Heart, label: 'Clientes Satisfeitos', desc: '+5.000 avaliações' },
  { icon: Phone, label: 'Atendimento Exclusivo', desc: 'Seg–Sáb 9h–18h' },
]

export default function Home() {
  const [current, setCurrent] = useState(0)

  useEffect(() => {
    const interval = setInterval(
      () => setCurrent((p) => (p + 1) % carouselSlides.length),
      5000
    )
    return () => clearInterval(interval)
  }, [])

  const prev = () =>
    setCurrent((p) => (p - 1 + carouselSlides.length) % carouselSlides.length)
  const next = () =>
    setCurrent((p) => (p + 1) % carouselSlides.length)

  return (
    <div className="bg-pink-50">
      {/* Hero */}
      <section className="relative h-[85vh] overflow-hidden">
        {carouselSlides.map((slide, i) => (
          <Image
            key={slide.src}
            src={slide.src}
            alt={slide.title}
            fill
            priority={i === 0}
            className="object-cover transition-opacity duration-700"
            style={{ opacity: i === current ? 1 : 0 }}
          />
        ))}

        {/* Gradientes */}
        <div className="absolute inset-0 bg-gradient-to-r from-black/60 via-black/25 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent" />

        {/* Conteúdo centralizado na altura do carrossel e alinhado à esquerda com margem generosa */}
        <div className="absolute inset-0 flex items-center pt-16 sm:pt-12">
          <div className="w-full max-w-7xl mx-auto pl-16 pr-8 sm:pl-20 md:pl-28 lg:pl-32">
            <p className="text-pink-300 text-xs font-semibold tracking-widest uppercase mb-3">
              {carouselSlides[current].label}
            </p>
            <h1 className="text-4xl md:text-6xl font-bold text-white leading-tight drop-shadow-lg mb-4 max-w-xl">
              {carouselSlides[current].title}
            </h1>
            <p className="text-white/80 text-lg md:text-xl mb-8 max-w-md drop-shadow">
              {carouselSlides[current].subtitle}
            </p>
            <div className="flex flex-wrap gap-3">
              <Link
                href="/produtos"
                className="px-7 py-3 bg-pink-500 hover:bg-pink-600 text-white font-semibold rounded-full transition-colors shadow-lg"
              >
                Ver coleção
              </Link>
              <Link
                href="/produtos?promocao=true"
                className="px-7 py-3 bg-white/20 hover:bg-white/30 backdrop-blur-sm text-white font-semibold rounded-full border border-white/40 transition-colors"
              >
                Ver outlet
              </Link>
            </div>
          </div>
        </div>

        {/* Setas de navegação */}
        <button
          onClick={prev}
          aria-label="Slide anterior"
          className="absolute left-4 top-1/2 -translate-y-1/2 p-2.5 bg-white/20 hover:bg-white/40 backdrop-blur-sm text-white rounded-full transition-colors"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
        <button
          onClick={next}
          aria-label="Próximo slide"
          className="absolute right-4 top-1/2 -translate-y-1/2 p-2.5 bg-white/20 hover:bg-white/40 backdrop-blur-sm text-white rounded-full transition-colors"
        >
          <ChevronRight className="w-5 h-5" />
        </button>

        {/* Indicadores */}
        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex gap-2">
          {carouselSlides.map((_, i) => (
            <button
              key={i}
              onClick={() => setCurrent(i)}
              aria-label={`Ir para slide ${i + 1}`}
              className={`rounded-full transition-all duration-300 ${
                i === current ? 'w-6 h-2 bg-white' : 'w-2 h-2 bg-white/50 hover:bg-white/80'
              }`}
            />
          ))}
        </div>
      </section>

      {/* Benefícios */}
      <section className="max-w-7xl mx-auto px-4 md:px-8 pt-8 pb-8">
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
          {benefits.map(({ icon: Icon, label, desc }) => (
            <div
              key={label}
              className="flex flex-col items-center text-center p-4 bg-white rounded-2xl border border-pink-100 shadow-sm hover:shadow-md hover:border-pink-300 transition-all duration-200"
            >
              <div className="w-10 h-10 bg-pink-100 rounded-full flex items-center justify-center mb-3">
                <Icon className="w-5 h-5 text-pink-600" />
              </div>
              <span className="text-sm font-semibold text-gray-800">{label}</span>
              <span className="text-xs text-gray-500 mt-0.5">{desc}</span>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="text-center px-4 py-10 max-w-3xl mx-auto">
        <h2 className="text-3xl md:text-4xl font-bold text-gray-800 mb-3">
          Tudo para transformar o visual do seu pequeno!
        </h2>
        <p className="text-gray-500 text-lg mb-8">
          Descubra nossa coleção e conheça algo encantador.
        </p>
        <Link
          href="/produtos"
          className="inline-block px-8 py-4 bg-pink-500 hover:bg-pink-600 text-white font-semibold text-lg rounded-full transition-colors shadow-lg"
        >
          Conheça toda nossa coleção
        </Link>
      </section>

      <Destaques />
      <Categorias />
      <Outlet />
      <Kits />
      <Avaliacoes />
    </div>
  )
}
