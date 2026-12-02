'use client'

import React, { useState, useEffect, useRef, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import {
  Search,
  Sparkles,
  Star,
  ArrowRight,
  Clock,
  Store,
  Loader2,
  X,
  BadgeCheck,
} from 'lucide-react'
import { api } from '@/lib/api'

interface SearchHit {
  id: string
  name: string
  slug: string
  subtitle?: string
  category: string
  brand: string
  storeName: string
  storeLocation: string
  verifiedSeller: boolean
  price: number
  oldPrice?: number
  discount?: string
  rating: number
  reviewsCount: number
  inStock: boolean
  mainImage: string
  _formatted?: {
    name?: string
    brand?: string
    category?: string
    storeName?: string
  }
}

const POPULAR_SEARCHES: Array<{ label: string; query: string; lang: 'FR' | 'AR' }> = [
  { label: 'Smartphone', query: 'Smartphone', lang: 'FR' },
  { label: 'Écouteurs TWS', query: 'Écouteurs', lang: 'FR' },
  { label: 'ساعة ذكية', query: 'ساعة ذكية', lang: 'AR' },
  { label: 'Air Fryer', query: 'Air Fryer', lang: 'FR' },
  { label: 'سماعات', query: 'سماعات', lang: 'AR' },
  { label: 'Baskets', query: 'Baskets', lang: 'FR' },
]

/**
 * Safely renders Meilisearch `<mark>...</mark>` highlighted snippets as React nodes.
 */
function HighlightedText({
  formatted,
  fallback,
}: {
  formatted?: string
  fallback: string
}) {
  const source = formatted || fallback
  const parts = source.split(/(<mark>.*?<\/mark>)/g)
  return (
    <>
      {parts.map((part, idx) => {
        if (part.startsWith('<mark>') && part.endsWith('</mark>')) {
          const inner = part.slice(6, -7)
          return (
            <mark
              key={idx}
              className="rounded bg-[#FFF0E4] px-0.5 font-extrabold text-[#006B55]"
            >
              {inner}
            </mark>
          )
        }
        return <React.Fragment key={idx}>{part}</React.Fragment>
      })}
    </>
  )
}

interface InstantSearchBarProps {
  variant?: 'desktop' | 'mobile' | 'hero'
  placeholder?: string
  className?: string
}

export function InstantSearchBar({
  variant = 'desktop',
  placeholder = 'Rechercher un produit, une marque, une catégorie… (FR / عربي)',
  className = '',
}: InstantSearchBarProps) {
  const router = useRouter()
  const containerRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const [query, setQuery] = useState('')
  const [isOpen, setIsOpen] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [hits, setHits] = useState<SearchHit[]>([])
  const [totalHits, setTotalHits] = useState(0)
  const [processingTimeMs, setProcessingTimeMs] = useState<number | null>(null)
  const [activeIndex, setActiveIndex] = useState(-1)

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  // Debounced Meilisearch query (200ms)
  useEffect(() => {
    const trimmed = query.trim()
    if (!trimmed) {
      setHits([])
      setTotalHits(0)
      setProcessingTimeMs(null)
      setIsLoading(false)
      setActiveIndex(-1)
      return
    }

    let cancelled = false
    setIsLoading(true)
    const timer = setTimeout(async () => {
      try {
        const res = await api.search.products({
          q: trimmed,
          limit: 6,
        })
        if (!cancelled) {
          setHits(res.hits || [])
          setTotalHits(res.estimatedTotalHits ?? res.hits?.length ?? 0)
          setProcessingTimeMs(res.processingTimeMs ?? null)
          setActiveIndex(-1)
        }
      } catch {
        if (!cancelled) {
          setHits([])
          setTotalHits(0)
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false)
        }
      }
    }, 200)

    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [query])

  const navigateToSearch = useCallback(
    (qText: string) => {
      setIsOpen(false)
      const trimmed = qText.trim()
      if (trimmed) {
        router.push(`/products?q=${encodeURIComponent(trimmed)}`)
      } else {
        router.push('/products')
      }
    },
    [router]
  )

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (activeIndex >= 0 && hits[activeIndex]) {
      setIsOpen(false)
      router.push(`/products/${hits[activeIndex].slug}`)
      return
    }
    navigateToSearch(query)
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!isOpen) return
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActiveIndex((prev) => (prev < hits.length - 1 ? prev + 1 : 0))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActiveIndex((prev) => (prev > 0 ? prev - 1 : hits.length - 1))
    } else if (e.key === 'Escape') {
      setIsOpen(false)
      inputRef.current?.blur()
    }
  }

  const isHero = variant === 'hero'
  const isMobile = variant === 'mobile'

  return (
    <div ref={containerRef} className={`relative w-full ${className}`}>
      <form onSubmit={handleSubmit} className="relative w-full">
        <Search
          className={`pointer-events-none absolute top-1/2 -translate-y-1/2 text-[#94A4A0] ${
            isHero ? 'left-4' : isMobile ? 'left-3' : 'left-4'
          }`}
          size={isMobile ? 17 : 19}
        />

        <input
          ref={inputRef}
          type="text"
          dir="auto"
          value={query}
          onFocus={() => setIsOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value)
            setIsOpen(true)
          }}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          aria-label="Rechercher un produit"
          aria-expanded={isOpen}
          autoComplete="off"
          className={
            isHero
              ? 'h-13 w-full rounded-2xl border border-[#B7D6CE] bg-white pl-12 pr-28 text-sm font-medium text-[#102A2A] shadow-[0_8px_24px_rgba(0,107,85,0.08)] outline-none transition focus:border-[#006B55] focus:ring-4 focus:ring-[#006B55]/10'
              : isMobile
              ? 'h-10 w-full rounded-xl border border-[#D9E7E2] bg-[#F7FAF9] pl-10 pr-16 text-xs outline-none focus:border-[#008F72]'
              : 'h-11 w-full rounded-xl border border-[#D9E7E2] bg-[#F7FAF9] pl-11 pr-20 text-sm outline-none transition focus:border-[#008F72] focus:bg-white focus:ring-2 focus:ring-[#008F72]/10'
          }
        />

        {query && (
          <button
            type="button"
            onClick={() => {
              setQuery('')
              inputRef.current?.focus()
            }}
            aria-label="Effacer la recherche"
            className={`absolute top-1/2 -translate-y-1/2 rounded-full p-1 text-[#94A4A0] hover:bg-[#E7F2EF] hover:text-[#102A2A] transition cursor-pointer ${
              isHero ? 'right-24' : isMobile ? 'right-9' : 'right-11'
            }`}
          >
            <X size={14} />
          </button>
        )}

        <button
          type="submit"
          aria-label="Rechercher"
          className={
            isHero
              ? 'absolute right-2 top-2 bottom-2 inline-flex items-center gap-1.5 rounded-xl bg-[#006B55] px-4 text-xs font-bold text-white transition hover:bg-[#008F72] cursor-pointer'
              : isMobile
              ? 'absolute right-1.5 top-1.5 grid size-7 place-items-center rounded-lg bg-[#006B55] text-white cursor-pointer'
              : 'absolute right-1.5 top-1.5 grid size-8 place-items-center rounded-lg bg-[#006B55] text-white transition hover:bg-[#008F72] cursor-pointer'
          }
        >
          {isLoading ? (
            <Loader2 size={15} className="animate-spin" />
          ) : (
            <>
              <Search size={15} />
              {isHero && <span className="hidden sm:inline">Rechercher</span>}
            </>
          )}
        </button>
      </form>

      {/* Instant Search Dropdown */}
      {isOpen && (
        <div className="absolute left-0 right-0 top-full z-50 mt-2 overflow-hidden rounded-2xl border border-[#DCE8E3] bg-white shadow-[0_18px_40px_rgba(16,42,42,0.14)]">
          {/* Empty Query: Popular FR/AR Quick Searches */}
          {!query.trim() ? (
            <div className="p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#60716F]">
                  <Sparkles size={13} className="text-[#006B55]" />
                  Recherches populaires (FR / AR)
                </span>
                <span className="text-[10px] font-semibold text-[#889B95]">
                  Tolérance aux fautes & synonymes actifs
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {POPULAR_SEARCHES.map((item) => (
                  <button
                    key={item.query}
                    type="button"
                    onClick={() => {
                      setQuery(item.query)
                      inputRef.current?.focus()
                    }}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#DCE8E3] bg-[#F7FAF9] px-3 py-1.5 text-xs font-semibold text-[#102A2A] transition hover:border-[#006B55] hover:bg-[#E7F2EF] hover:text-[#006B55] cursor-pointer"
                  >
                    <Clock size={11} className="text-[#71827D]" />
                    <span>{item.label}</span>
                  </button>
                ))}
              </div>
            </div>
          ) : isLoading && hits.length === 0 ? (
            <div className="flex items-center justify-center gap-2.5 py-8 text-xs font-semibold text-[#60716F]">
              <Loader2 size={16} className="animate-spin text-[#006B55]" />
              <span>Recherche plein texte en cours…</span>
            </div>
          ) : hits.length === 0 ? (
            <div className="p-6 text-center space-y-2">
              <p className="text-sm font-bold text-[#102A2A]">
                Aucun produit trouvé pour « {query} »
              </p>
              <p className="text-xs text-[#60716F]">
                Essayez avec un autre mot-clé en français ou en arabe (ex. Smartphone, سماعات, Air Fryer).
              </p>
            </div>
          ) : (
            <div>
              {/* Top status bar */}
              <div className="flex items-center justify-between border-b border-[#E8F0ED] bg-[#F7FAF9] px-4 py-2 text-[11px] text-[#60716F]">
                <span>
                  <strong className="text-[#102A2A]">{totalHits}</strong> résultat{totalHits > 1 ? 's' : ''} pertinent{totalHits > 1 ? 's' : ''}
                </span>
                <span className="inline-flex items-center gap-1 font-semibold text-[#006B55]">
                  <Sparkles size={11} />
                  Recherche intelligente
                  {processingTimeMs !== null ? ` · ${processingTimeMs} ms` : ''}
                </span>
              </div>

              {/* Hits List */}
              <ul className="max-h-[380px] overflow-y-auto divide-y divide-[#F0F5F3]">
                {hits.map((hit, idx) => {
                  const isSelected = idx === activeIndex
                  return (
                    <li key={hit.id}>
                      <Link
                        href={`/products/${hit.slug}`}
                        onClick={() => setIsOpen(false)}
                        className={`flex items-center gap-3.5 px-4 py-3 transition ${
                          isSelected ? 'bg-[#E7F2EF]' : 'hover:bg-[#F7FAF9]'
                        }`}
                      >
                        <img
                          src={hit.mainImage}
                          alt={hit.name}
                          className="size-12 shrink-0 rounded-xl border border-[#DCE8E3] object-cover bg-white"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-bold text-[#102A2A]">
                            <HighlightedText
                              formatted={hit._formatted?.name}
                              fallback={hit.name}
                            />
                          </p>
                          <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-[#60716F]">
                            <span className="font-semibold text-[#006B55]">
                              <HighlightedText
                                formatted={hit._formatted?.category}
                                fallback={hit.category}
                              />
                            </span>
                            <span>·</span>
                            <span className="inline-flex items-center gap-1">
                              <Store size={11} />
                              <HighlightedText
                                formatted={hit._formatted?.storeName}
                                fallback={hit.storeName}
                              />
                              {hit.verifiedSeller && (
                                <BadgeCheck size={11} className="text-[#008F72]" />
                              )}
                            </span>
                            {hit.rating > 0 && (
                              <>
                                <span>·</span>
                                <span className="inline-flex items-center gap-0.5 font-bold text-[#102A2A]">
                                  <Star size={11} className="fill-[#F28C28] text-[#F28C28]" />
                                  {hit.rating.toFixed(1)}
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                        <div className="shrink-0 text-right">
                          <p className="font-display text-sm font-extrabold text-[#006B55]">
                            {hit.price.toLocaleString('fr-DZ')} DA
                          </p>
                          {hit.oldPrice && hit.oldPrice > hit.price && (
                            <p className="text-[11px] text-[#889B95] line-through">
                              {hit.oldPrice.toLocaleString('fr-DZ')} DA
                            </p>
                          )}
                        </div>
                      </Link>
                    </li>
                  )
                })}
              </ul>

              {/* Footer Link */}
              <div className="border-t border-[#E8F0ED] bg-[#F7FAF9] px-4 py-2.5">
                <button
                  type="button"
                  onClick={() => navigateToSearch(query)}
                  className="flex w-full items-center justify-between text-xs font-bold text-[#006B55] hover:text-[#008F72] cursor-pointer"
                >
                  <span>
                    Voir tous les résultats pour « {query} » ({totalHits})
                  </span>
                  <ArrowRight size={14} />
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
