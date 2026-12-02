'use client'

import { useState, useMemo, useEffect, useRef } from 'react'
import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'
import {
  AlertCircle,
  ArrowRight,
  BadgeCheck,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Heart,
  Maximize2,
  Minus,
  Pause,
  Play,
  Plus,
  ShieldCheck,
  ShoppingCart,
  Star,
  Truck,
  Volume2,
  VolumeX,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react'
import { useCart } from '@/components/cart-context'
import { ProductCard, type Product } from '@/components/product-card'
import {
  sellerProductsService,
  type OfferCountdownConfig,
  type ProductColorVariant,
  type ProductOptionVariant,
} from '@/lib/seller-products-service'
import { useAuth } from '@/lib/auth-context'
import { api } from '@/lib/api'
import { getClientOrders } from '@/lib/client-account'

interface ProductVariant {
  price: string
  old: string
  discount: string
  ram: string
}

interface ProductReviewItem {
  id: string
  userId?: string
  authorName: string
  rating: number
  title?: string
  comment: string
  verifiedPurchase?: boolean
  createdAt: string
}

interface ProductDetailData {
  id: string
  name: string
  brand?: string
  subtitle: string
  category: string
  subCategory: string
  store: string
  storeMark: string
  rating: string
  reviews: string
  soldCount: string
  colors: [string, string][]
  variants: Record<string, ProductVariant>
  gallery: string[]
  video?: string | null
  videoThumbnail?: string | null
  description: string
  tags: string[]
  highlights: string[]
  specs: [string, string][]
  colorVariants?: ProductColorVariant[]
  optionVariants?: ProductOptionVariant[]
  totalStock?: number
  hasRealOptions?: boolean
}

const productCatalog: Record<string, ProductDetailData> = {
  'galaxy-a15': {
    id: 'samsung-galaxy-a15',
    name: 'Samsung Galaxy A15',
    subtitle: 'Écran Super AMOLED 6,5″ · 4G · Dual SIM',
    category: 'Électronique',
    subCategory: 'Téléphones & accessoires',
    store: 'Techno Blida',
    storeMark: 'TB',
    rating: '4.8',
    reviews: '219',
    soldCount: '+120',
    colors: [
      ['Bleu nuit', '#1D3557'],
      ['Bleu clair', '#8CB9D9'],
      ['Jaune', '#E5BF42'],
    ],
    variants: {
      '128 Go': { price: '34 990', old: '42 990', discount: '−19 %', ram: '4 Go RAM' },
      '256 Go': { price: '39 990', old: '47 990', discount: '−17 %', ram: '6 Go RAM' },
    },
    gallery: [
      'https://images.unsplash.com/photo-1610945265064-0e34e5519bbf?auto=format&fit=crop&w=1000&q=90',
      'https://images.unsplash.com/photo-1598327105666-5b89351aff97?auto=format&fit=crop&w=1000&q=90',
      'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=1000&q=90',
    ],
    description:
      'Le Galaxy A15 vous accompagne au quotidien avec son écran Super AMOLED 6,5 pouces, son triple appareil photo 50 MP et sa batterie 5 000 mAh. Un design fin et élégant, pensé pour rester fluide et agréable toute la journée.',
    tags: ['Écran Super AMOLED', 'Appareil photo 50 MP', 'Batterie 5 000 mAh', 'Garantie 12 mois'],
    highlights: [
      'Grand écran 6,5″ aux couleurs éclatantes',
      'Jusqu’à 256 Go de stockage interne extensible',
      'Triple capteur photo arrière avec ultra grand-angle',
      'Batterie longue durée 5 000 mAh avec charge rapide',
    ],
    specs: [
      ['Marque', 'Samsung'],
      ['Modèle', 'Galaxy A15'],
      ['Écran', 'Super AMOLED, 6,5 pouces'],
      ['Résolution', '1080 × 2340 pixels'],
      ['Extension', 'MicroSD jusqu’à 1 To'],
      ['Appareil photo', '50 MP + 5 MP + 2 MP'],
      ['Batterie', '5 000 mAh'],
      ['Réseau', '4G LTE · Dual SIM'],
      ['Garantie', '12 mois vendeur'],
    ],
  },
  'ecouteurs-bluetooth-tws': {
    id: 'tws-earbuds',
    name: 'Écouteurs Bluetooth TWS',
    subtitle: 'Sans fil · Boîtier de recharge · Réduction de bruit passive',
    category: 'Électronique',
    subCategory: 'Audio & Écouteurs',
    store: 'Tech Sétif',
    storeMark: 'TS',
    rating: '4.8',
    reviews: '125',
    soldCount: '+250',
    colors: [
      ['Noir mat', '#1E1E1E'],
      ['Blanc pur', '#F2F2F2'],
    ],
    variants: {
      'Standard': { price: '3 990', old: '6 990', discount: '−43 %', ram: 'Autonomie 24h' },
      'Pro ANC': { price: '5 490', old: '7 990', discount: '−31 %', ram: 'Réduction de bruit ANC' },
    },
    gallery: [
      'https://images.unsplash.com/photo-1606220945770-b5b6c2c55bf1?auto=format&fit=crop&w=1000&q=90',
      'https://images.unsplash.com/photo-1590658268037-6bf12165a8df?auto=format&fit=crop&w=1000&q=90',
    ],
    description:
      'Profitez d’un son haute fidélité sans fil avec les écouteurs TWS. Confort ergonomique, basses profondes, microphones intégrés pour des appels limpides et boîtier compact offrant jusqu’à 24 heures d’écoute totale.',
    tags: ['Bluetooth 5.3', 'Autonomie 24h', 'Son HD Stéréo', 'Microphone intégré'],
    highlights: [
      'Connexion Bluetooth 5.3 ultra stable et basse latence',
      'Boîtier de charge compact avec voyant LED de batterie',
      'Résistant aux éclaboussures et à la transpiration',
      'Commandes tactiles intuitives sur les écouteurs',
    ],
    specs: [
      ['Type', 'Intra-auriculaires Bluetooth sans fil'],
      ['Version Bluetooth', 'Bluetooth 5.3'],
      ['Autonomie', 'Jusqu’à 6h par charge (24h avec boîtier)'],
      ['Port de charge', 'USB Type-C rapide'],
      ['Compatibilité', 'Android, iOS, PC / Mac'],
      ['Garantie', '6 mois vendeur'],
    ],
  },
  'montre-connectee-smartwatch': {
    id: 'smartwatch-watch',
    name: 'Montre connectée SmartWatch',
    subtitle: 'Écran HD 1.85″ · Suivi santé complet · Étanche IP68',
    category: 'High-Tech',
    subCategory: 'Montres & Objets connectés',
    store: 'Techno Blida',
    storeMark: 'TB',
    rating: '4.7',
    reviews: '89',
    soldCount: '+90',
    colors: [
      ['Noir sidéral', '#232323'],
      ['Argent métal', '#D6D6D6'],
    ],
    variants: {
      'Édition Sport': { price: '7 990', old: '9 990', discount: '−20 %', ram: 'Bracelet silicone' },
      'Édition Métal': { price: '9 490', old: '11 990', discount: '−21 %', ram: 'Bracelet acier' },
    },
    gallery: [
      'https://images.unsplash.com/photo-1546868871-7041f2a55e12?auto=format&fit=crop&w=1000&q=90',
      'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=1000&q=90',
    ],
    description:
      'Gardez le contrôle sur votre journée avec cette montre connectée moderne. Suivi cardiaque en continu, mesure du sommeil, plus de 100 modes sportifs et notifications instantanées de vos messages et appels.',
    tags: ['Écran HD 1.85″', 'Étanche IP68', 'Autonomie 7 jours', 'Cardio & Sommeil'],
    highlights: [
      'Écran tactile couleur haute définition lumineux',
      'Suivi de la fréquence cardiaque, SpO2 et du sommeil',
      'Notifications d’appels, SMS et applications',
      'Batterie durable avec jusqu’à 7 jours d’autonomie',
    ],
    specs: [
      ['Écran', '1,85 pouce HD TFT Tactile'],
      ['Étanchéité', 'Norme IP68 (résistant à l’eau)'],
      ['Autonomie', '5 à 7 jours d’utilisation'],
      ['Connectivité', 'Bluetooth 5.2 BLE'],
      ['Garantie', '12 mois vendeur'],
    ],
  },
  'baskets-homme-casual': {
    id: 'baskets-homme',
    name: 'Baskets Homme Casual',
    subtitle: 'Confort quotidien · Semelle amortissante · Tissu respirant',
    category: 'Mode',
    subCategory: 'Chaussures Homme',
    store: 'DZ Fashion',
    storeMark: 'DZ',
    rating: '4.9',
    reviews: '214',
    soldCount: '+340',
    colors: [
      ['Gris / Rouge', '#333333'],
      ['Blanc / Bleu', '#F5F5F5'],
    ],
    variants: {
      'Pointure 41': { price: '4 990', old: '6 000', discount: '−15 %', ram: 'Taille 41 EU' },
      'Pointure 42': { price: '4 990', old: '6 000', discount: '−15 %', ram: 'Taille 42 EU' },
      'Pointure 43': { price: '4 990', old: '6 000', discount: '−15 %', ram: 'Taille 43 EU' },
      'Pointure 44': { price: '4 990', old: '6 000', discount: '−15 %', ram: 'Taille 44 EU' },
    },
    gallery: [
      'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=1000&q=90',
      'https://images.unsplash.com/photo-1525966222134-fcfa99b8ae77?auto=format&fit=crop&w=1000&q=90',
    ],
    description:
      'Alliez style et confort avec ces baskets décontractées conçues pour le quotidien. Leur semelle amortissante absorbe les chocs tout en offrant un maintien optimal du pied.',
    tags: ['Semelle souple', 'Respirant', 'Léger', 'Usage quotidien'],
    highlights: [
      'Matière textile mesh ultra respirante et légère',
      'Semelle extérieure antidérapante en caoutchouc souple',
      'Confort longue durée pour marche et travail',
    ],
    specs: [
      ['Matière', 'Mesh respirant et empiècements synthétiques'],
      ['Semelle', 'Caoutchouc amortissant'],
      ['Fermeture', 'Lacets'],
      ['Origine', 'Qualité certifiée DZ Fashion'],
    ],
  },
  'air-fryer-5l': {
    id: 'air-fryer-5l',
    name: 'Air Fryer 5L Friteuse Sans Huile',
    subtitle: 'Cuisson saine · Cuve 5 Litres · 1500W · 8 programmes',
    category: 'Maison & Cuisine',
    subCategory: 'Petit électroménager',
    store: 'Maison Alger',
    storeMark: 'MA',
    rating: '4.6',
    reviews: '53',
    soldCount: '+75',
    colors: [
      ['Noir mat', '#1C1C1C'],
      ['Inox brossé', '#7A7A7A'],
    ],
    variants: {
      '5L Standard': { price: '9 990', old: '12 000', discount: '−17 %', ram: 'Cuve anti-adhésive' },
      '5L + Pack Accessoires': { price: '11 490', old: '13 500', discount: '−15 %', ram: 'Grille XXL & Pince' },
    },
    gallery: [
      'https://images.unsplash.com/photo-1626082927389-6cd097cdc6ec?auto=format&fit=crop&w=1000&q=90',
      'https://images.unsplash.com/photo-1556911220-e15b29be8c8f?auto=format&fit=crop&w=1000&q=90',
    ],
    description:
      'Cuisinez croustillant avec jusqu’à 85% de matière grasse en moins ! La friteuse à air chaud Dzora Air Fryer 5L propose 8 programmes automatiques pour des frites dorées, des viandes savoureuses et des pâtisseries réussies.',
    tags: ['85% moins de gras', 'Capacité 5L', 'Puissance 1500W', 'Écran tactile'],
    highlights: [
      'Grande capacité 5 litres idéale pour toute la famille',
      'Circulation d’air chaud 360° pour une cuisson homogène',
      'Panier anti-adhésif amovible facile à nettoyer',
      'Minuteur réglable et arrêt automatique de sécurité',
    ],
    specs: [
      ['Capacité', '5 Litres (pour 4 à 6 personnes)'],
      ['Puissance', '1 500 Watts'],
      ['Température', '80°C à 200°C réglable'],
      ['Garantie', '12 mois pièces et main d’œuvre'],
    ],
  },
}

const relatedProducts: Product[] = [
  { name: 'Écouteurs Bluetooth TWS', store: 'Tech Sétif', price: '3 990', old: '6 990', discount: '-43%', rating: '4.8', reviews: '125', image: 'https://images.unsplash.com/photo-1606220945770-b5b6c2c55bf1?auto=format&fit=crop&w=600&q=85' },
  { name: 'Montre connectée SmartWatch', store: 'Techno Blida', price: '7 990', old: '9 990', discount: '-20%', rating: '4.7', reviews: '89', image: 'https://images.unsplash.com/photo-1546868871-7041f2a55e12?auto=format&fit=crop&w=600&q=85' },
  { name: 'Baskets Homme Casual', store: 'DZ Fashion', price: '4 990', old: '6 000', discount: '-15%', rating: '4.9', reviews: '214', image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=600&q=85' },
  { name: 'Air Fryer 5L', store: 'Maison Alger', price: '9 990', old: '12 000', discount: '-17%', rating: '4.6', reviews: '53', image: 'https://images.unsplash.com/photo-1626082927389-6cd097cdc6ec?auto=format&fit=crop&w=600&q=85' },
]

function formatMediaTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00'
  const mins = Math.floor(seconds / 60)
  const secs = Math.floor(seconds % 60)
  return `${mins}:${secs < 10 ? '0' : ''}${secs}`
}

function DzoraVideoPlayer({
  src,
  poster,
  autoPlay = false,
  className = '',
  onOpenFullscreen,
}: {
  src: string
  poster?: string | null
  autoPlay?: boolean
  className?: string
  onOpenFullscreen?: () => void
}) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const [isReady, setIsReady] = useState(false)
  const [isPlaying, setIsPlaying] = useState(autoPlay)
  const [isMuted, setIsMuted] = useState(true)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)

  useEffect(() => {
    setIsReady(false)
    setCurrentTime(0)
    setDuration(0)
    setIsPlaying(autoPlay)
  }, [src, autoPlay])

  const togglePlay = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation()
    const vid = videoRef.current
    if (!vid) return
    if (vid.paused) {
      vid.play().then(() => setIsPlaying(true)).catch(() => {})
    } else {
      vid.pause()
      setIsPlaying(false)
    }
  }

  const toggleMute = (e: React.MouseEvent) => {
    e.stopPropagation()
    const vid = videoRef.current
    if (!vid) return
    vid.muted = !vid.muted
    setIsMuted(vid.muted)
  }

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    e.stopPropagation()
    const vid = videoRef.current
    if (!vid || !duration) return
    const nextTime = Number(e.target.value)
    vid.currentTime = nextTime
    setCurrentTime(nextTime)
  }

  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0

  return (
    <div
      onClick={togglePlay}
      className={`group/vid relative size-full overflow-hidden bg-[#0F2622] cursor-pointer ${className}`}
    >
      {/* Fallback principal image shown immediately if connection is slow */}
      {poster && (
        <img
          src={poster}
          alt="Aperçu produit"
          className={`absolute inset-0 size-full object-cover transition-opacity duration-300 ${
            isReady ? 'opacity-0 pointer-events-none' : 'opacity-100'
          }`}
        />
      )}

      <video
        ref={videoRef}
        src={src}
        poster={poster || undefined}
        autoPlay={autoPlay}
        muted={isMuted}
        loop
        playsInline
        preload="auto"
        onLoadedData={() => setIsReady(true)}
        onCanPlay={() => setIsReady(true)}
        onLoadedMetadata={() => {
          if (videoRef.current?.duration) setDuration(videoRef.current.duration)
        }}
        onTimeUpdate={() => {
          if (videoRef.current) setCurrentTime(videoRef.current.currentTime)
        }}
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        className={`size-full object-cover transition-opacity duration-300 ${
          isReady ? 'opacity-100' : 'opacity-0'
        }`}
      />

      {/* Buffering pill when connection is slow */}
      {!isReady && (
        <div className="absolute top-4 right-4 z-10 inline-flex items-center gap-1.5 rounded-full bg-[#102A2A]/80 px-3 py-1 text-[11px] font-bold text-white backdrop-blur-xs">
          <span className="size-2 rounded-full bg-[#1BA477] animate-ping" />
          <span>Chargement vidéo…</span>
        </div>
      )}

      {/* Center Play Overlay when paused */}
      {!isPlaying && (
        <button
          type="button"
          onClick={togglePlay}
          aria-label="Lire la vidéo"
          className="absolute inset-0 m-auto grid size-14 place-items-center rounded-full bg-[#006B55]/90 text-white shadow-[0_8px_24px_rgba(0,107,85,0.45)] ring-4 ring-white/25 backdrop-blur-xs transition hover:scale-105 hover:bg-[#008F72] cursor-pointer"
        >
          <Play size={24} className="ml-0.5 fill-white" />
        </button>
      )}

      {/* Custom Dzora Bottom Control Bar */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="absolute inset-x-0 bottom-0 z-20 flex flex-col gap-2 bg-gradient-to-t from-[#0A1F1C]/95 via-[#0A1F1C]/70 to-transparent px-4 pb-3.5 pt-8 text-white transition-opacity"
      >
        {/* Scrubbing Bar */}
        <div className="relative flex items-center">
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/25">
            <div
              className="h-full rounded-full bg-[#1BA477] transition-[width] duration-100"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <input
            type="range"
            min={0}
            max={duration || 1}
            step={0.1}
            value={currentTime}
            onChange={handleSeek}
            aria-label="Position de lecture"
            className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
          />
        </div>

        {/* Controls Row */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={togglePlay}
              aria-label={isPlaying ? 'Pause' : 'Lecture'}
              className="grid size-8 place-items-center rounded-lg bg-[#006B55] text-white transition hover:bg-[#008F72] cursor-pointer"
            >
              {isPlaying ? <Pause size={15} className="fill-white" /> : <Play size={15} className="ml-0.5 fill-white" />}
            </button>

            <button
              type="button"
              onClick={toggleMute}
              aria-label={isMuted ? 'Activer le son' : 'Couper le son'}
              className="grid size-8 place-items-center rounded-lg bg-white/15 text-white transition hover:bg-white/25 cursor-pointer"
            >
              {isMuted ? <VolumeX size={15} /> : <Volume2 size={15} />}
            </button>

            <span className="font-mono text-[11px] font-semibold text-white/90">
              {formatMediaTime(currentTime)} / {formatMediaTime(duration)}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {onOpenFullscreen && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  onOpenFullscreen()
                }}
                aria-label="Plein écran"
                className="grid size-8 place-items-center rounded-lg bg-white/15 text-white transition hover:bg-white/25 cursor-pointer"
              >
                <Maximize2 size={14} />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default function ProductDetailPage() {
  const params = useParams()
  const router = useRouter()
  const rawSlug = params?.slug ? String(params.slug) : ''
  const decodedSlug = decodeURIComponent(rawSlug).toLowerCase().trim()

  const { user } = useAuth()
  const [dynamicProduct, setDynamicProduct] = useState<ProductDetailData | null>(null)
  const [dynamicProductStatus, setDynamicProductStatus] = useState<string | null>(null)
  const [isProductVerified, setIsProductVerified] = useState(false)
  const [isLoadingProduct, setIsLoadingProduct] = useState(true)
  const [reviewsList, setReviewsList] = useState<ProductReviewItem[]>([])
  const [reviewRating, setReviewRating] = useState(5)
  const [reviewTitle, setReviewTitle] = useState('')
  const [reviewComment, setReviewComment] = useState('')
  const [isSubmittingReview, setIsSubmittingReview] = useState(false)
  const [offerCountdownConfig, setOfferCountdownConfig] = useState<OfferCountdownConfig | null>(null)
  const [isCountdownVisible, setIsCountdownVisible] = useState(false)
  const [offerCountdown, setOfferCountdown] = useState({ hours: '00', minutes: '00', seconds: '00' })

  useEffect(() => {
    if (!offerCountdownConfig?.enabled || offerCountdownConfig.mode === 'NONE') {
      setIsCountdownVisible(false)
      return
    }

    const updateCountdown = () => {
      const now = Date.now()
      let targetMs = 0

      if (offerCountdownConfig.mode === 'DURATION') {
        targetMs = offerCountdownConfig.endsAt
          ? new Date(offerCountdownConfig.endsAt).getTime()
          : 0
        if (!Number.isFinite(targetMs) || targetMs <= now) {
          setIsCountdownVisible(false)
          return
        }
        const diffMs = Math.max(0, targetMs - now)
        const totalSeconds = Math.floor(diffMs / 1000)
        const hours = String(Math.floor(totalSeconds / 3600)).padStart(2, '0')
        const minutes = String(Math.floor((totalSeconds % 3600) / 60)).padStart(2, '0')
        const seconds = String(totalSeconds % 60).padStart(2, '0')
        setOfferCountdown({ hours, minutes, seconds })
        setIsCountdownVisible(true)
      } else {
        setIsCountdownVisible(true)
      }
    }

    updateCountdown()
    if (offerCountdownConfig.mode === 'ALWAYS') return
    const timer = window.setInterval(updateCountdown, 1000)
    return () => window.clearInterval(timer)
  }, [offerCountdownConfig])

  useEffect(() => {
    if (!decodedSlug) {
      setIsLoadingProduct(false)
      return
    }
    let isMounted = true
    setIsLoadingProduct(true)
    sellerProductsService
      .getProductBySlug(decodedSlug)
      .then((sp) => {
        if (!isMounted) return
        if (sp) {
          setDynamicProductStatus(sp.status)
          setIsProductVerified(Boolean(sp.isVerified))
          setOfferCountdownConfig(sp.offerCountdown || null)
          const cleanPriceStr = sp.price.toLocaleString('fr-FR').replace(/\s/g, ' ')
          const cleanOldStr = sp.compareAtPrice ? sp.compareAtPrice.toLocaleString('fr-FR').replace(/\s/g, ' ') : ''
          const disc = sp.compareAtPrice && sp.compareAtPrice > sp.price
            ? `−${Math.round(((sp.compareAtPrice - sp.price) / sp.compareAtPrice) * 100)} %`
            : ''

          const realReviews: ProductReviewItem[] = Array.isArray((sp as any).reviewsList)
            ? (sp as any).reviewsList
            : []
          const realSales = Number(sp.salesCount) || 0
          const realReviewsCount = Number(sp.reviewsCount) || realReviews.length
          const realRating = Number(sp.rating) || 0
          const realColors = Array.isArray(sp.colorVariants)
            ? sp.colorVariants.filter((c) => c && c.name && c.name.trim().length > 0)
            : []
          const realOptions = Array.isArray(sp.optionVariants)
            ? sp.optionVariants.filter((o) => o && o.value && o.value.trim().length > 0)
            : []

          const dynamicVariantsMap: Record<string, ProductVariant> = {}
          if (realOptions.length > 0) {
            for (const opt of realOptions) {
              const optPrice = Math.max(0, sp.price + (Number(opt.priceDelta) || 0))
              const optOld =
                sp.compareAtPrice && sp.compareAtPrice > optPrice
                  ? sp.compareAtPrice
                  : 0
              const optDisc =
                optOld > optPrice
                  ? `−${Math.round(((optOld - optPrice) / optOld) * 100)} %`
                  : ''
              dynamicVariantsMap[opt.value] = {
                price: optPrice.toLocaleString('fr-FR').replace(/\s/g, ' '),
                old: optOld > 0 ? optOld.toLocaleString('fr-FR').replace(/\s/g, ' ') : '',
                discount: optDisc,
                ram: opt.groupName || '',
              }
            }
          } else {
            dynamicVariantsMap['Standard'] = {
              price: cleanPriceStr,
              old: cleanOldStr,
              discount: disc,
              ram: sp.brand?.trim() || '',
            }
          }

          const detail: ProductDetailData = {
            id: sp.id,
            name: sp.name,
            brand: sp.brand?.trim() || '',
            subtitle: sp.description || `${sp.name} · Produit officiel avec garantie`,
            category: sp.category,
            subCategory: sp.subcategory || 'Général',
            store: sp.storeName,
            storeMark: sp.storeName.slice(0, 2).toUpperCase(),
            rating: realRating > 0 ? realRating.toFixed(1) : '0.0',
            reviews: String(realReviewsCount),
            soldCount: String(realSales),
            colors: realColors.map((c) => [c.name, c.hex || '#111827']),
            variants: dynamicVariantsMap,
            colorVariants: realColors,
            optionVariants: realOptions,
            totalStock: Number(sp.stock) || 0,
            hasRealOptions: realOptions.length > 0,
            gallery: Array.from(
              new Set(
                [
                  ...(sp.mainImage ? [sp.mainImage] : []),
                  ...(Array.isArray(sp.images) ? sp.images : []),
                ].filter((img): img is string => typeof img === 'string' && img.trim().length > 0)
              )
            ),
            video: sp.video || null,
            videoThumbnail: sp.videoThumbnail || null,
            description: sp.description || `${sp.name}. Produit authentique disponible immédiatement en livraison 58 wilayas.`,
            tags: ['Garantie Vendeur', '100% Authentique', 'Livraison 58 wilayas', ...(sp.brand ? [sp.brand] : [])],
            highlights: [
              `Article vérifié et approuvé par la modération Dzora`,
              `Vendu et expédié par la boutique officielle ${sp.storeName}`,
              `Paiement sécurisé à la livraison ou par carte CIB / Edahabia`,
              `Garantie retour et assistance client Dzora`,
            ],
            specs: [
              ...(sp.brand ? [['Marque', sp.brand] as [string, string]] : []),
              ['Référence SKU', sp.sku],
              ['Catégorie', sp.category],
              ['Boutique vendeuse', sp.storeName],
              ['Stock disponible', `${sp.stock} unités`],
              ['Poids estimé', sp.weightKg ? `${sp.weightKg} kg` : 'Standard'],
              ['Livraison', '58 Wilayas'],
            ],
          }
          setDynamicProduct(detail)
          setReviewsList(realReviews)
        }
      })
      .finally(() => {
        if (isMounted) setIsLoadingProduct(false)
      })

    return () => {
      isMounted = false
    }
  }, [decodedSlug])

  const staticProductData = useMemo(() => {
    if (!decodedSlug) return productCatalog['galaxy-a15']

    const foundKey = Object.keys(productCatalog).find((k) => {
      const p = productCatalog[k]
      return (
        decodedSlug.includes(k) ||
        k.includes(decodedSlug) ||
        p.name.toLowerCase().includes(decodedSlug) ||
        decodedSlug.includes(p.name.toLowerCase()) ||
        p.id.toLowerCase().includes(decodedSlug)
      )
    })
    return productCatalog[foundKey || 'galaxy-a15']
  }, [decodedSlug])

  const productData = dynamicProduct || staticProductData

  const [imageIndex, setImageIndex] = useState(0)
  const [isLightboxOpen, setIsLightboxOpen] = useState(false)
  const [lightboxZoomed, setLightboxZoomed] = useState(false)
  const touchStartXRef = useRef<number | null>(null)
  const [color, setColor] = useState(productData.colors[0]?.[0] || 'Défaut')
  const [variantKey, setVariantKey] = useState(Object.keys(productData.variants)[0])
  const [quantity, setQuantity] = useState(1)
  const [liked, setLiked] = useState(false)
  const [added, setAdded] = useState(false)
  const [following, setFollowing] = useState(false)
  const [tab, setTab] = useState('Description')
  const [status, setStatus] = useState('')
  const { addToCart: addCartItem } = useCart()

  const mediaItems = useMemo(() => {
    const items: Array<{ type: 'image' | 'video'; src: string; thumbnail?: string | null }> = []
    if (productData.video) {
      items.push({
        type: 'video',
        src: productData.video,
        thumbnail: productData.gallery[0] || productData.videoThumbnail || null,
      })
    }
    for (const src of productData.gallery) {
      items.push({ type: 'image', src })
    }
    return items
  }, [productData.gallery, productData.video, productData.videoThumbnail])

  const activeMedia = mediaItems[imageIndex] || mediaItems[0]

  // Keyboard navigation in fullscreen lightbox
  useEffect(() => {
    if (!isLightboxOpen) return
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsLightboxOpen(false)
        setLightboxZoomed(false)
      } else if (e.key === 'ArrowRight' && mediaItems.length > 1) {
        setLightboxZoomed(false)
        setImageIndex((prev) => (prev + 1) % mediaItems.length)
      } else if (e.key === 'ArrowLeft' && mediaItems.length > 1) {
        setLightboxZoomed(false)
        setImageIndex((prev) => (prev + mediaItems.length - 1) % mediaItems.length)
      }
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [isLightboxOpen, mediaItems.length])

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartXRef.current = e.touches[0]?.clientX ?? null
  }

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartXRef.current === null || mediaItems.length <= 1) return
    const endX = e.changedTouches[0]?.clientX ?? touchStartXRef.current
    const deltaX = endX - touchStartXRef.current
    touchStartXRef.current = null
    if (Math.abs(deltaX) < 45) return
    setLightboxZoomed(false)
    if (deltaX < 0) {
      setImageIndex((prev) => (prev + 1) % mediaItems.length)
    } else {
      setImageIndex((prev) => (prev + mediaItems.length - 1) % mediaItems.length)
    }
  }

  // Sync state if product changes
  useEffect(() => {
    setImageIndex(0)
    setColor(productData.colors[0]?.[0] || '')
    setVariantKey(Object.keys(productData.variants)[0] || 'Standard')
    setQuantity(1)
    setAdded(false)
  }, [productData])

  const visibleOptionEntries = useMemo(() => {
    if (Array.isArray(productData.optionVariants) && productData.optionVariants.length > 0) {
      const hasColors = productData.colors.length > 0 && color
      const filtered = hasColors
        ? productData.optionVariants.filter((o) => !o.colorName || o.colorName === color)
        : productData.optionVariants
      return filtered.map((o) => ({
        key: o.value,
        label: o.value,
        groupName: o.groupName || 'Option / Déclinaison',
        quantity: Number(o.quantity) || 0,
        priceDelta: Number(o.priceDelta) || 0,
      }))
    }
    if (productData.hasRealOptions === false) {
      return []
    }
    return Object.keys(productData.variants).map((key) => ({
      key,
      label: key,
      groupName: 'Option / Déclinaison',
      quantity: 8,
      priceDelta: 0,
    }))
  }, [productData, color])

  useEffect(() => {
    if (visibleOptionEntries.length === 0) return
    if (!visibleOptionEntries.some((o) => o.key === variantKey)) {
      const firstInStock = visibleOptionEntries.find((o) => o.quantity > 0) || visibleOptionEntries[0]
      if (firstInStock) setVariantKey(firstInStock.key)
    }
  }, [visibleOptionEntries, variantKey])

  const availableStock = useMemo(() => {
    if (visibleOptionEntries.length > 0 && Array.isArray(productData.optionVariants) && productData.optionVariants.length > 0) {
      const match = visibleOptionEntries.find((o) => o.key === variantKey) || visibleOptionEntries[0]
      return Math.max(0, match?.quantity ?? 0)
    }
    if (Array.isArray(productData.colorVariants) && productData.colorVariants.length > 0) {
      const matchCol =
        productData.colorVariants.find((c) => c.name === color) || productData.colorVariants[0]
      return Math.max(0, Number(matchCol?.quantity) || 0)
    }
    if (typeof productData.totalStock === 'number') {
      return Math.max(0, productData.totalStock)
    }
    return 8
  }, [visibleOptionEntries, productData, variantKey, color])

  const currentVariant = productData.variants[variantKey] || Object.values(productData.variants)[0]
  const isModerationPending = Boolean(dynamicProductStatus && dynamicProductStatus !== 'APPROVED')
  const isOutOfStock = availableStock <= 0
  const isPurchaseDisabled = isModerationPending || isOutOfStock

  // Check if current authenticated user has received a delivered order containing this product
  const canSubmitVerifiedReview = useMemo(() => {
    if (!user || typeof window === 'undefined') return false
    const orders = getClientOrders(user.id)
    const prodIdNorm = productData.id.toLowerCase()
    const prodNameNorm = productData.name.toLowerCase().trim()
    return orders.some((ord) => {
      if (ord.status !== 'DELIVERED') return false
      if (!Array.isArray(ord.items) || ord.items.length === 0) return false
      return ord.items.some((it) => {
        const itId = (it.productId || it.id || '').toLowerCase()
        const itSlug = (it.slug || '').toLowerCase()
        const itName = (it.name || '').toLowerCase().trim()
        return (
          (itId && (itId === prodIdNorm || itId.startsWith(prodIdNorm + '-'))) ||
          (itSlug && itSlug === decodedSlug) ||
          (itName && (itName === prodNameNorm || itName.startsWith(prodNameNorm)))
        )
      })
    })
  }, [user, productData.id, productData.name, decodedSlug])

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!canSubmitVerifiedReview || !reviewComment.trim()) return
    setIsSubmittingReview(true)
    try {
      const res = await api.seller.addProductReview(productData.id, {
        rating: reviewRating,
        title: reviewTitle.trim() || 'Avis vérifié',
        comment: reviewComment.trim(),
        authorName: user?.fullName || [user?.firstName, user?.lastName].filter(Boolean).join(' ') || undefined,
      })
      setReviewsList(res.reviews || [])
      setDynamicProduct((prev) =>
        prev
          ? {
              ...prev,
              rating: res.rating > 0 ? res.rating.toFixed(1) : '0.0',
              reviews: String(res.reviewsCount),
            }
          : prev
      )
      setReviewTitle('')
      setReviewComment('')
      notify('Merci ! Votre avis vérifié a été publié.')
    } catch (err: any) {
      notify(err?.message || 'Impossible de publier votre avis pour le moment.')
    } finally {
      setIsSubmittingReview(false)
    }
  }

  const notify = (message: string) => {
    setStatus(message)
    window.setTimeout(() => setStatus(''), 2600)
  }

  const addToCart = (count = quantity) => {
    if (isModerationPending) {
      notify("Cet article est en cours de modération et n'est pas encore disponible à la vente.")
      return
    }
    if (availableStock <= 0) {
      notify('Cet article est actuellement en rupture de stock.')
      return
    }

    const cleanPrice = Number(currentVariant.price.replace(/[^0-9.]/g, '')) || 0
    const cleanOld = currentVariant.old ? Number(currentVariant.old.replace(/[^0-9.]/g, '')) : undefined

    const selectedParts = [
      visibleOptionEntries.length > 0 ? variantKey : '',
      productData.colors.length > 0 ? color : '',
    ].filter(Boolean)

    const item = {
      id: `${productData.id}-${selectedParts.join('-') || 'standard'}`.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      name: selectedParts.length > 0 ? `${productData.name} (${selectedParts.join(' · ')})` : productData.name,
      variant: selectedParts.join(' · ') || 'Standard',
      description: productData.store,
      currentPrice: cleanPrice,
      previousPrice: cleanOld,
      discount: currentVariant.discount,
      quantity: count,
      image: productData.gallery[imageIndex] || productData.gallery[0],
      link: `/products/${encodeURIComponent(productData.name)}`,
    }

    addCartItem(item)
    setAdded(true)
    window.setTimeout(() => setAdded(false), 2000)
    notify(
      `${count} × ${productData.name}${selectedParts.length > 0 ? ` (${selectedParts.join(' · ')})` : ''} ajouté au panier`
    )
  }

  const handleBuyNow = () => {
    if (isModerationPending) {
      notify("Cet article est en cours de modération et n'est pas encore disponible à la vente.")
      return
    }
    if (availableStock <= 0) {
      notify('Cette déclinaison est actuellement en rupture de stock.')
      return
    }
    addToCart(quantity)
    router.push('/panier')
  }

  const changeQuantity = (next: number) => {
    const maxAllowed = Math.max(1, availableStock)
    if (next > maxAllowed) notify('Vous avez atteint la quantité disponible pour ce produit.')
    setQuantity(Math.min(maxAllowed, Math.max(1, next)))
  }

  const numericRating = Number(productData.rating) || 0
  const numericReviewsCount = Number(productData.reviews) || 0
  const numericPrice = Number(currentVariant.price.replace(/[^0-9.]/g, '')) || 0

  const seoJsonLd = useMemo(() => {
    const breadcrumbLd = {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        {
          '@type': 'ListItem',
          position: 1,
          name: 'Accueil',
          item: 'https://dzora.dz/',
        },
        {
          '@type': 'ListItem',
          position: 2,
          name: productData.category,
          item: `https://dzora.dz/products?category=${encodeURIComponent(productData.category)}`,
        },
        ...(productData.subCategory
          ? [
              {
                '@type': 'ListItem',
                position: 3,
                name: productData.subCategory,
                item: `https://dzora.dz/products?category=${encodeURIComponent(productData.category)}&subCategory=${encodeURIComponent(productData.subCategory)}`,
              },
            ]
          : []),
        {
          '@type': 'ListItem',
          position: productData.subCategory ? 4 : 3,
          name: productData.name,
        },
      ],
    }

    const productLd: Record<string, any> = {
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: productData.name,
      description: productData.description,
      image: productData.gallery,
      ...(productData.brand ? { brand: { '@type': 'Brand', name: productData.brand } } : {}),
      offers: {
        '@type': 'Offer',
        priceCurrency: 'DZD',
        price: numericPrice,
        availability: 'https://schema.org/InStock',
      },
      ...(numericReviewsCount > 0
        ? {
            aggregateRating: {
              '@type': 'AggregateRating',
              ratingValue: numericRating,
              reviewCount: numericReviewsCount,
            },
          }
        : {}),
    }

    return [breadcrumbLd, productLd]
  }, [productData, numericPrice, numericRating, numericReviewsCount])

  if (isLoadingProduct) {
    return (
      <div className="bg-[#FCFAF7] text-[#123330] pb-16">
        <main className="mx-auto max-w-[1240px] px-4 py-5 sm:px-6 lg:px-0 lg:py-7 animate-pulse">
          {/* Breadcrumb skeleton */}
          <div className="mb-5 flex items-center gap-2">
            <div className="h-3 w-14 rounded bg-[#E1ECE7]" />
            <div className="h-3 w-24 rounded bg-[#E1ECE7]" />
            <div className="h-3 w-40 rounded bg-[#DCE8E3]" />
          </div>

          <section className="grid gap-8 lg:grid-cols-[1.04fr_.96fr] lg:gap-12">
            {/* Gallery Skeleton */}
            <div>
              <div className="h-[360px] sm:h-[480px] rounded-2xl border border-[#E1ECE7] bg-white p-8 flex items-center justify-center">
                <div className="size-48 rounded-2xl bg-[#EEF4F1]" />
              </div>
              <div className="mt-3.5 flex gap-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="size-20 rounded-xl border border-[#E1ECE7] bg-white" />
                ))}
              </div>
            </div>

            {/* Product Info Skeleton */}
            <div className="space-y-5">
              <div className="space-y-3">
                <div className="h-5 w-28 rounded-full bg-[#E7F2EF]" />
                <div className="h-9 w-3/4 rounded-xl bg-[#DCE8E3]" />
                <div className="h-4 w-full rounded bg-[#EAEFEF]" />
                <div className="h-4 w-2/3 rounded bg-[#EAEFEF]" />
              </div>

              <div className="rounded-2xl border border-[#E1ECE7] bg-white p-5 space-y-3">
                <div className="h-9 w-44 rounded-lg bg-[#DCE8E3]" />
                <div className="h-3.5 w-32 rounded bg-[#EAEFEF]" />
              </div>

              <div className="space-y-3 pt-2">
                <div className="h-4 w-24 rounded bg-[#EAEFEF]" />
                <div className="flex gap-2.5">
                  <div className="h-10 w-28 rounded-xl bg-[#E7F2EF]" />
                  <div className="h-10 w-28 rounded-xl bg-[#EAEFEF]" />
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <div className="h-12 flex-1 rounded-xl bg-[#006B55]/20" />
                <div className="h-12 flex-1 rounded-xl bg-[#E7F2EF]" />
              </div>

              <div className="rounded-2xl border border-[#E1ECE7] bg-white p-4 flex items-center gap-3">
                <div className="size-11 rounded-full bg-[#E7F2EF]" />
                <div className="space-y-1.5 flex-1">
                  <div className="h-4 w-36 rounded bg-[#DCE8E3]" />
                  <div className="h-3 w-24 rounded bg-[#EAEFEF]" />
                </div>
              </div>
            </div>
          </section>
        </main>
      </div>
    )
  }

  return (
    <div className="bg-[#FCFAF7] text-[#123330] pb-16">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(seoJsonLd) }}
      />
      <main className="mx-auto max-w-[1240px] px-4 py-5 sm:px-6 lg:px-0 lg:py-7">
        <nav
          aria-label="Fil d'Ariane"
          itemScope
          itemType="https://schema.org/BreadcrumbList"
          className="mb-5 flex min-w-0 items-center gap-1.5 overflow-hidden text-xs text-[#84928E]"
        >
          <span itemProp="itemListElement" itemScope itemType="https://schema.org/ListItem" className="shrink-0">
            <Link href="/" itemProp="item" className="hover:text-[#08785F]">
              <span itemProp="name">Accueil</span>
            </Link>
            <meta itemProp="position" content="1" />
          </span>
          <ChevronRight size={13} aria-hidden="true" />
          <span itemProp="itemListElement" itemScope itemType="https://schema.org/ListItem" className="shrink-0">
            <Link
              href={`/products?category=${encodeURIComponent(productData.category)}`}
              itemProp="item"
              className="hover:text-[#08785F]"
            >
              <span itemProp="name">{productData.category}</span>
            </Link>
            <meta itemProp="position" content="2" />
          </span>
          <ChevronRight size={13} aria-hidden="true" />
          <span itemProp="itemListElement" itemScope itemType="https://schema.org/ListItem" className="shrink-0">
            <Link
              href={`/products?category=${encodeURIComponent(productData.category)}&subCategory=${encodeURIComponent(productData.subCategory)}`}
              itemProp="item"
              className="text-[#84928E] hover:text-[#08785F]"
            >
              <span itemProp="name">{productData.subCategory}</span>
            </Link>
            <meta itemProp="position" content="3" />
          </span>
          <ChevronRight size={13} aria-hidden="true" />
          <span
            itemProp="itemListElement"
            itemScope
            itemType="https://schema.org/ListItem"
            className="truncate font-semibold text-[#35504B]"
          >
            <span itemProp="name">{productData.name}</span>
            <meta itemProp="position" content="4" />
          </span>
        </nav>

        <section className="grid gap-8 lg:grid-cols-[1.04fr_.96fr] lg:gap-12">
          {/* Gallery View */}
          <div>
            <div
              onTouchStart={handleTouchStart}
              onTouchEnd={handleTouchEnd}
              className="relative flex h-[360px] items-center justify-center overflow-hidden rounded-2xl border border-[#E1ECE7] bg-white p-0 sm:h-[480px] touch-pan-y select-none"
            >
              {currentVariant.discount && (
                <span className="absolute left-4 top-4 z-20 rounded-md bg-[#E86E5B] px-2.5 py-1.5 text-xs font-bold text-white shadow-xs">
                  {currentVariant.discount}
                </span>
              )}
              {mediaItems.length > 1 && activeMedia?.type !== 'video' && (
                <span className="absolute left-4 bottom-4 z-20 rounded-full bg-[#102A2A]/75 px-2.5 py-1 text-[11px] font-bold text-white backdrop-blur-xs">
                  {imageIndex + 1} / {mediaItems.length}
                </span>
              )}
              {mediaItems.length > 1 && (
                <button
                  type="button"
                  aria-label="Média précédent"
                  onClick={() => setImageIndex((imageIndex + mediaItems.length - 1) % mediaItems.length)}
                  className="absolute left-3 top-1/2 -translate-y-1/2 z-20 grid size-9 place-items-center rounded-full border border-[#E1ECE7] bg-white/95 text-[#08785F] shadow-sm hover:bg-[#F2F8F5] cursor-pointer"
                >
                  <ChevronLeft size={18} />
                </button>
              )}

              {activeMedia?.type === 'video' ? (
                <DzoraVideoPlayer
                  src={activeMedia.src}
                  poster={activeMedia.thumbnail}
                  onOpenFullscreen={() => {
                    setLightboxZoomed(false)
                    setIsLightboxOpen(true)
                  }}
                />
              ) : (
                <img
                  src={activeMedia?.src || productData.gallery[0]}
                  alt={`${productData.name}, vue ${imageIndex + 1}`}
                  onClick={() => {
                    setLightboxZoomed(false)
                    setIsLightboxOpen(true)
                  }}
                  className="size-full object-cover cursor-zoom-in transition-transform duration-300 hover:scale-[1.02]"
                />
              )}

              {mediaItems.length > 1 && (
                <button
                  type="button"
                  aria-label="Média suivant"
                  onClick={() => setImageIndex((imageIndex + 1) % mediaItems.length)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 z-20 grid size-9 place-items-center rounded-full border border-[#E1ECE7] bg-white/95 text-[#08785F] shadow-sm hover:bg-[#F2F8F5] cursor-pointer"
                >
                  <ChevronRight size={18} />
                </button>
              )}

              {activeMedia?.type !== 'video' && (
                <button
                  type="button"
                  aria-label="Zoom plein écran"
                  onClick={() => {
                    setLightboxZoomed(false)
                    setIsLightboxOpen(true)
                  }}
                  className="absolute bottom-4 right-4 z-20 inline-flex items-center gap-1.5 rounded-full border border-[#E1ECE7] bg-white/95 px-3 py-1.5 text-xs font-bold text-[#08785F] shadow-sm transition hover:bg-[#E7F2EF] cursor-pointer"
                  title="Afficher en plein écran"
                >
                  <Maximize2 size={14} />
                  <span className="hidden sm:inline">Plein écran</span>
                </button>
              )}
            </div>

            {/* Miniatures (Images + Vidéo) */}
            {mediaItems.length > 0 && (
              <div className="mt-3 flex gap-2.5 overflow-x-auto pb-1 scrollbar-none">
                {mediaItems.map((item, index) => {
                  const isActive = index === imageIndex
                  return (
                    <button
                      key={`${item.type}-${index}`}
                      type="button"
                      aria-label={
                        item.type === 'video'
                          ? 'Lire la vidéo de démonstration'
                          : `Sélectionner la miniature ${index + 1}`
                      }
                      onClick={() => setImageIndex(index)}
                      className={`relative size-[72px] shrink-0 overflow-hidden rounded-xl border-2 bg-white p-1 transition cursor-pointer ${
                        isActive
                          ? 'border-[#08785F] ring-2 ring-[#08785F]/20 shadow-xs'
                          : 'border-[#E1ECE7] hover:border-[#B5D5CB]'
                      }`}
                    >
                      {item.type === 'video' ? (
                        <div className="relative size-full overflow-hidden rounded-lg bg-[#102A2A]">
                          {item.thumbnail ? (
                            <img
                              src={item.thumbnail}
                              alt="Miniature vidéo"
                              className="size-full object-cover opacity-80"
                            />
                          ) : null}
                          <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/35 text-white">
                            <Play size={18} className="fill-white" />
                            <span className="mt-0.5 text-[9px] font-extrabold uppercase tracking-wider">
                              Vidéo
                            </span>
                          </div>
                        </div>
                      ) : (
                        <img
                          src={item.src}
                          alt={`Miniature ${index + 1}`}
                          className="size-full rounded-lg object-cover"
                        />
                      )}
                    </button>
                  )
                })}
              </div>
            )}
            <p className="mt-2 text-[11px] text-[#84928E]">
              Visuels officiels de {productData.name} · Glissez pour faire défiler ou cliquez pour agrandir
            </p>
          </div>

          {/* Product Details & Purchase Controls */}
          <div>
            {isModerationPending && (
              <div className="mb-4 rounded-xl border border-amber-300 bg-amber-50/90 p-3.5 text-xs text-amber-900 shadow-xs flex items-start gap-2.5">
                <AlertCircle className="size-4 shrink-0 text-amber-600 mt-0.5" />
                <div>
                  <p className="font-bold text-amber-800">Article en attente de modération</p>
                  <p className="mt-0.5 text-amber-700 leading-relaxed">
                    Cet article a été soumis par le vendeur mais n'a pas encore été approuvé par l'administration Dzora. Il n'est pas encore ouvert à l'achat public.
                  </p>
                </div>
              </div>
            )}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-[#EAF8F2] px-2.5 py-1 text-[11px] font-bold text-[#08785F]">
                  {productData.category}
                </span>
                {isProductVerified && (
                  <span
                    title="Ce produit porte le badge officiel Produit vérifié attribué par l'équipe Dzora"
                    className="inline-flex items-center gap-1 rounded-full border border-[#BBDDD4] bg-[#E7F2EF] px-2.5 py-1 text-[11px] font-extrabold text-[#006B55]"
                  >
                    <ShieldCheck size={13} className="text-[#006B55]" />
                    <span>Produit vérifié</span>
                  </span>
                )}
              </div>
              <span
                className={`flex items-center gap-1.5 text-xs font-semibold ${
                  isOutOfStock ? 'text-[#D9574A]' : 'text-[#08785F]'
                }`}
              >
                <span
                  className={`size-2 rounded-full ${
                    isOutOfStock ? 'bg-[#D9574A]' : 'bg-[#1BA477]'
                  }`}
                />{' '}
                {isOutOfStock ? 'Rupture de stock' : 'En stock'}
              </span>
            </div>
            <h1 className="mt-4 font-display text-3xl font-extrabold tracking-[-.04em] text-[#173B36] sm:text-[38px]">
              {productData.name}
              {variantKey && variantKey !== 'Standard' && (
                <> <span className="font-medium text-[#5B706A]">{variantKey}</span></>
              )}
            </h1>
            {productData.brand && (
              <p className="mt-1.5 text-xs font-bold uppercase tracking-wider text-[#08785F]">
                Marque : {productData.brand}
              </p>
            )}
            <p className="mt-2 text-sm text-[#71827D]">{productData.subtitle}</p>
            {(numericReviewsCount > 0 || Number(productData.soldCount) > 0) && (
              <div className="mt-4 flex items-center gap-2 text-sm">
                {numericReviewsCount > 0 && (
                  <>
                    <span className="flex gap-0.5 text-[#E5A52C]">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <Star
                          key={star}
                          size={15}
                          fill={star <= Math.round(numericRating) ? 'currentColor' : 'none'}
                          className={star <= Math.round(numericRating) ? 'text-[#E5A52C]' : 'text-[#D7E7E1]'}
                        />
                      ))}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setTab('Avis')
                        document.getElementById('details')?.scrollIntoView({ behavior: 'smooth' })
                      }}
                      className="font-bold hover:text-[#08785F] cursor-pointer"
                    >
                      {productData.rating}{' '}
                      <span className="font-normal text-[#71827D]">({productData.reviews} avis)</span>
                    </button>
                  </>
                )}
                {numericReviewsCount > 0 && Number(productData.soldCount) > 0 && (
                  <span className="text-[#C7D5D0]">|</span>
                )}
                {Number(productData.soldCount) > 0 && (
                  <span className="text-[#71827D]">
                    {productData.soldCount} vendu{Number(productData.soldCount) > 1 ? 's' : ''}
                  </span>
                )}
              </div>
            )}

            <div className="my-5 border-y border-[#E5EEEA] py-4 space-y-3">
              <div className="flex flex-wrap items-center gap-3">
                <span className="text-3xl font-extrabold text-[#D9574A]">{currentVariant.price} DA</span>
                {currentVariant.old && (
                  <span className="text-sm text-[#8A9995] line-through">{currentVariant.old} DA</span>
                )}
                {currentVariant.discount && (
                  <span className="rounded bg-[#FFF0ED] px-2 py-1 text-[11px] font-bold text-[#D9574A]">
                    {currentVariant.discount}
                  </span>
                )}
                {(() => {
                  const oldNum = Number((currentVariant.old || '').replace(/[^0-9.]/g, '')) || 0
                  const savings = oldNum > numericPrice ? oldNum - numericPrice : 0
                  if (savings <= 0) return null
                  return (
                    <span className="inline-flex items-center gap-1 rounded-full border border-[#BBDDD4] bg-[#EAF8F2] px-2.5 py-1 text-[11px] font-extrabold text-[#08785F]">
                      Économie réalisée : {savings.toLocaleString('fr-FR').replace(/\s/g, ' ')} DA
                    </span>
                  )
                })()}
              </div>

              {isCountdownVisible && (
                offerCountdownConfig?.mode === 'ALWAYS' ? (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#BBDDD4] bg-[#F2FAF7] px-3.5 py-2.5 text-xs">
                    <div className="flex items-center gap-2 font-bold text-[#006B55]">
                      <Clock size={14} className="shrink-0 text-[#08785F]" />
                      <span>{offerCountdownConfig?.label || 'Offre promotionnelle en cours'}</span>
                    </div>
                    <span className="rounded-md bg-white px-2.5 py-0.5 border border-[#BBDDD4] text-[11px] font-extrabold text-[#08785F]">
                      Toujours actif
                    </span>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#F8D4CD] bg-[#FFF8F6] px-3.5 py-2.5 text-xs">
                    <div className="flex items-center gap-2 font-bold text-[#B9382C]">
                      <Clock size={14} className="shrink-0 text-[#D9574A]" />
                      <span>{offerCountdownConfig?.label || 'Offre promotionnelle limitée'}</span>
                    </div>
                    <div className="flex items-center gap-1.5 font-mono text-[11px] font-extrabold text-[#173B36] tabular-nums">
                      <span className="text-[#71827D] font-sans font-semibold">Expire dans :</span>
                      <span className="rounded-md bg-white px-1.5 py-0.5 border border-[#F3CBC4] text-[#D9574A]">
                        {offerCountdown.hours}h
                      </span>
                      <span className="text-[#D9574A]">:</span>
                      <span className="rounded-md bg-white px-1.5 py-0.5 border border-[#F3CBC4] text-[#D9574A]">
                        {offerCountdown.minutes}m
                      </span>
                      <span className="text-[#D9574A]">:</span>
                      <span className="rounded-md bg-white px-1.5 py-0.5 border border-[#F3CBC4] text-[#D9574A]">
                        {offerCountdown.seconds}s
                      </span>
                    </div>
                  </div>
                )
              )}

              <p className="text-xs text-[#84928E]">Prix TTC · Paiement en espèces à la livraison disponible</p>
            </div>

            <div className="space-y-4">
              {/* Color Selection */}
              {productData.colors.length > 0 && (
                <div>
                  <p className="mb-2 text-sm font-semibold">
                    Couleur : <span className="text-[#08785F]">{color}</span>
                  </p>
                  <div className="flex gap-3">
                    {productData.colors.map(([name, swatch]) => (
                      <button
                        key={name}
                        type="button"
                        aria-label={name}
                        aria-pressed={color === name}
                        onClick={() => setColor(name)}
                        className={`size-8 rounded-full border-2 p-0.5 transition ${
                          color === name ? 'border-[#08785F] scale-110' : 'border-transparent hover:scale-105'
                        }`}
                      >
                        <span
                          style={{ backgroundColor: swatch }}
                          className="block size-full rounded-full border border-black/10"
                        />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Variant / Capacity Selection (Hidden if product has no options) */}
              {visibleOptionEntries.length > 0 && (
                <div>
                  <p className="mb-2 text-sm font-semibold">
                    {visibleOptionEntries[0]?.groupName || 'Option / Déclinaison'} :{' '}
                    <span className="text-[#08785F]">{variantKey}</span>
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {visibleOptionEntries.map((opt) => (
                      <button
                        key={opt.key}
                        type="button"
                        aria-pressed={variantKey === opt.key}
                        disabled={opt.quantity <= 0}
                        onClick={() => setVariantKey(opt.key)}
                        className={`rounded-lg border px-4 py-2 text-xs transition cursor-pointer disabled:opacity-45 disabled:line-through ${
                          variantKey === opt.key
                            ? 'border-[#08785F] bg-[#EAF8F2] font-bold text-[#08785F]'
                            : 'border-[#D7E7E1] hover:border-[#B5D5CB]'
                        }`}
                      >
                        {opt.label}
                        {opt.priceDelta > 0 && (
                          <span className="ml-1 text-[10px] text-[#71827D]">
                            (+{opt.priceDelta.toLocaleString('fr-FR')} DA)
                          </span>
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Quantity Picker */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-semibold">Quantité :</span>
                <div className="flex h-9 items-center rounded-lg border border-[#D7E7E1] bg-white">
                  <button
                    type="button"
                    aria-label="Diminuer la quantité"
                    onClick={() => changeQuantity(quantity - 1)}
                    disabled={quantity <= 1}
                    className="grid size-9 place-items-center text-[#08785F] disabled:opacity-30"
                  >
                    <Minus size={14} />
                  </button>
                  <span className="w-8 text-center text-sm font-bold">{quantity}</span>
                  <button
                    type="button"
                    aria-label="Augmenter la quantité"
                    onClick={() => changeQuantity(quantity + 1)}
                    disabled={quantity >= Math.max(1, availableStock)}
                    className="grid size-9 place-items-center text-[#08785F] disabled:opacity-30"
                  >
                    <Plus size={14} />
                  </button>
                </div>
                <span
                  className={`text-xs font-semibold ${
                    availableStock > 0 ? 'text-[#08785F]' : 'text-[#D9574A]'
                  }`}
                >
                  {availableStock > 0
                    ? `● Plus que ${availableStock} pièce${availableStock > 1 ? 's' : ''} disponible${availableStock > 1 ? 's' : ''}`
                    : '● Rupture de stock'}
                </span>
              </div>

              {/* Action Buttons: Add To Cart, Buy Now, Favorite */}
              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  disabled={isPurchaseDisabled}
                  onClick={() => addToCart()}
                  className={`flex h-12 flex-1 items-center justify-center gap-2 rounded-xl text-sm font-bold transition-all duration-200 ${
                    isPurchaseDisabled
                      ? 'border border-gray-300 bg-gray-200 text-gray-500 cursor-not-allowed opacity-75'
                      : added
                      ? 'bg-[#006B55] text-white shadow-md scale-[1.01] cursor-pointer'
                      : 'border-2 border-[#006B55] text-[#006B55] hover:bg-[#EAF8F2] active:scale-[0.98] cursor-pointer'
                  }`}
                >
                  {added ? (
                    <>
                      <Check size={18} className="animate-in zoom-in-50 duration-150" />
                      <span>Ajouté au panier !</span>
                    </>
                  ) : (
                    <>
                      <ShoppingCart size={18} />
                      <span>
                        {isModerationPending
                          ? 'En cours de modération'
                          : isOutOfStock
                          ? 'Rupture de stock'
                          : 'Ajouter au panier'}
                      </span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  disabled={isPurchaseDisabled}
                  onClick={handleBuyNow}
                  className={`flex h-12 flex-1 items-center justify-center gap-2 rounded-xl text-sm font-bold transition-all shadow-sm ${
                    isPurchaseDisabled
                      ? 'bg-gray-200 text-gray-500 border border-gray-300 cursor-not-allowed opacity-75 shadow-none'
                      : 'bg-[#006B55] text-white hover:bg-[#008F72] active:scale-[0.98] cursor-pointer'
                  }`}
                >
                  <span>{isOutOfStock ? 'Indisponible' : 'Acheter maintenant'}</span>
                  <ArrowRight size={17} />
                </button>

                <button
                  type="button"
                  aria-label={liked ? 'Retirer des favoris' : 'Ajouter aux favoris'}
                  aria-pressed={liked}
                  onClick={() => {
                    setLiked(!liked)
                    notify(liked ? 'Retiré de vos favoris.' : 'Ajouté à vos favoris.')
                  }}
                  className={`grid size-12 shrink-0 place-items-center rounded-xl border transition cursor-pointer ${
                    liked ? 'border-[#E86E5B] text-[#E86E5B] bg-[#FFF3F0]' : 'border-[#D7E7E1] text-[#08785F] hover:bg-[#F2F8F5]'
                  }`}
                >
                  <Heart size={19} fill={liked ? 'currentColor' : 'none'} />
                </button>
              </div>
            </div>

            {/* Delivery Assurance Panel */}
            <div className="mt-5 rounded-xl border border-[#CDE8DB] bg-[#EAF8F2] p-4">
              <div className="flex gap-3">
                <Truck size={20} className="shrink-0 text-[#08785F]" />
                <div className="text-xs">
                  <p className="font-bold">Livraison partout en Algérie</p>
                  <p className="mt-1 text-[#607A72]">À domicile ou en point relais 58 wilayas</p>
                  <div className="mt-3 grid grid-cols-2 gap-2 border-t border-[#CDE8DB] pt-3">
                    <span>Livraison estimée<br /><b>2 à 4 jours ouvrés</b></span>
                    <span>Frais de livraison<br /><b>À partir de 400 DA</b></span>
                  </div>
                  <p className="mt-3 flex items-center gap-1.5 border-t border-[#CDE8DB] pt-3 text-[#41665C]">
                    <ShieldCheck size={14} />Payez en espèces à la réception — simple et sécurisé
                  </p>
                </div>
              </div>
            </div>

            {/* Seller Info Card */}
            <div className="mt-3 flex items-center gap-3 rounded-xl border border-[#E1ECE7] bg-white p-3">
              <Link
                href="/vendeur/techno-blida"
                className="grid size-10 place-items-center rounded-full bg-[#EAF8F2] text-xs font-bold text-[#08785F] transition hover:opacity-80"
              >
                {productData.storeMark}
              </Link>
              <div className="min-w-0 flex-1 text-xs">
                <p className="text-[#84928E]">Vendu par</p>
                <Link href="/vendeur/techno-blida" className="font-bold hover:text-[#08785F] transition-colors">
                  {productData.store} <BadgeCheck className="ml-1 inline text-[#08785F]" size={13} />
                </Link>
                <p className="mt-0.5 text-[#71827D]">★★★★★ 4,9 · Boutique vérifiée</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setFollowing(!following)
                  notify(following ? `Vous ne suivez plus ${productData.store}.` : `Vous suivez maintenant ${productData.store}.`)
                }}
                className="rounded-lg border border-[#B7D9CE] px-3 py-2 text-xs font-bold text-[#08785F] hover:bg-[#F2F8F5]"
              >
                {following ? 'Suivi ✓' : 'Suivre'}
              </button>
            </div>
          </div>
        </section>

        {/* Global Toast Notification */}
        <div
          aria-live="polite"
          className={`fixed bottom-16 sm:bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-xl bg-[#173B36] px-5 py-3 text-xs font-semibold text-white shadow-xl transition-all duration-200 ${
            status ? 'opacity-100 translate-y-0' : 'pointer-events-none opacity-0 translate-y-2'
          }`}
        >
          {status}
        </div>

        {/* Value Props Bar */}
        <section className="mt-8 grid grid-cols-2 gap-3 rounded-2xl bg-[#EAF8F2] p-4 sm:grid-cols-4 sm:gap-5 sm:p-6">
          {[
            ['Livraison rapide', 'Partout en Algérie', Truck],
            ['Paiement à la livraison', 'Simple et sécurisé', ShieldCheck],
            ['Service client', 'Toujours à votre écoute', BadgeCheck],
            ['Vendeurs vérifiés', 'Des boutiques de confiance', Check],
          ].map(([title, subtitle, Icon]) => (
            <div key={title as string} className="flex items-center gap-2">
              <Icon size={20} className="shrink-0 text-[#08785F]" />
              <div>
                <p className="text-[11px] font-bold sm:text-xs">{title as string}</p>
                <p className="text-[10px] text-[#71827D]">{subtitle as string}</p>
              </div>
            </div>
          ))}
        </section>

        {/* Detailed Tabs Section */}
        <section id="details" className="mt-8 rounded-2xl border border-[#E1ECE7] bg-white p-5 sm:p-7">
          <div className="flex items-end justify-between">
            <div>
              <p className="text-[10px] font-bold tracking-[.16em] text-[#08785F]">TOUT SAVOIR</p>
              <h2 className="mt-1 font-display text-2xl font-extrabold">{productData.name}, en détail</h2>
            </div>
            <span className="hidden text-xs text-[#84928E] sm:block">{productData.store}</span>
          </div>

          <div className="mt-5 flex gap-5 overflow-x-auto border-b border-[#E5EEEA] text-sm font-semibold">
            {['Description', 'Caractéristiques', 'Avis'].map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setTab(item)}
                className={`whitespace-nowrap border-b-2 pb-3 transition ${
                  tab === item ? 'border-[#08785F] text-[#08785F]' : 'border-transparent text-[#84928E] hover:text-[#123330]'
                }`}
              >
                {item === 'Avis' ? `Avis clients (${productData.reviews})` : item}
              </button>
            ))}
          </div>

          {tab === 'Description' && (
            <div className="grid gap-7 pt-6 lg:grid-cols-[1.4fr_.8fr]">
              <div>
                <h3 className="text-xl font-bold">Points clés & description</h3>
                <p className="mt-3 text-sm leading-7 text-[#607A72]">{productData.description}</p>
                <div className="mt-5 flex flex-wrap gap-2">
                  {productData.tags.map((chip) => (
                    <span key={chip} className="rounded-full bg-[#EAF8F2] px-3 py-1.5 text-xs font-semibold text-[#08785F]">
                      {chip}
                    </span>
                  ))}
                </div>
              </div>
              <div className="rounded-xl bg-[#FCFAF7] p-5">
                <h3 className="font-bold">Les points forts</h3>
                <ul className="mt-3 space-y-3 text-xs text-[#607A72]">
                  {productData.highlights.map((item) => (
                    <li key={item} className="flex gap-2">
                      <Check size={15} className="shrink-0 text-[#08785F]" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {tab === 'Caractéristiques' && (
            <div className="grid gap-x-8 gap-y-3 pt-6 text-sm sm:grid-cols-2">
              {productData.specs.map(([label, value]) => (
                <div key={label} className="flex justify-between border-b border-[#EDF3F0] py-2">
                  <span className="text-[#84928E]">{label}</span>
                  <b>{value}</b>
                </div>
              ))}
            </div>
          )}

          {tab === 'Avis' && (
            <div className="space-y-6 pt-6">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl bg-[#FCFAF7] p-5 border border-[#E1ECE7]">
                  <p className="text-2xl font-extrabold">{productData.rating}/5</p>
                  <div className="mt-1 flex gap-0.5 text-[#E5A52C]">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star
                        key={s}
                        size={15}
                        fill={s <= Math.round(numericRating) ? 'currentColor' : 'none'}
                        className={s <= Math.round(numericRating) ? 'text-[#E5A52C]' : 'text-[#D7E7E1]'}
                      />
                    ))}
                  </div>
                  <p className="mt-2 text-xs text-[#71827D]">
                    Basé sur {productData.reviews} avis vérifié{numericReviewsCount > 1 ? 's' : ''}
                  </p>
                </div>

                {/* Review Form (only available after receiving order) */}
                <div className="rounded-xl border border-[#E1ECE7] bg-white p-5">
                  {canSubmitVerifiedReview ? (
                    <form onSubmit={handleSubmitReview} className="space-y-3">
                      <p className="text-xs font-extrabold uppercase tracking-wider text-[#08785F]">
                        Laisser un avis vérifié
                      </p>
                      <div className="flex items-center gap-1">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            key={star}
                            type="button"
                            onClick={() => setReviewRating(star)}
                            className="p-0.5 cursor-pointer"
                            aria-label={`${star} étoiles`}
                          >
                            <Star
                              size={18}
                              fill={star <= reviewRating ? 'currentColor' : 'none'}
                              className={star <= reviewRating ? 'text-[#E5A52C]' : 'text-[#D7E7E1]'}
                            />
                          </button>
                        ))}
                      </div>
                      <input
                        type="text"
                        value={reviewTitle}
                        onChange={(e) => setReviewTitle(e.target.value)}
                        placeholder="Titre de votre avis (optionnel)"
                        className="w-full rounded-lg border border-[#D7E7E1] bg-[#FCFAF7] px-3 py-2 text-xs outline-none focus:border-[#08785F]"
                      />
                      <textarea
                        rows={2}
                        required
                        value={reviewComment}
                        onChange={(e) => setReviewComment(e.target.value)}
                        placeholder="Partagez votre expérience après réception du colis…"
                        className="w-full rounded-lg border border-[#D7E7E1] bg-[#FCFAF7] px-3 py-2 text-xs outline-none focus:border-[#08785F]"
                      />
                      <button
                        type="submit"
                        disabled={isSubmittingReview}
                        className="rounded-lg bg-[#006B55] px-4 py-2 text-xs font-bold text-white hover:bg-[#008F72] transition disabled:opacity-60 cursor-pointer"
                      >
                        {isSubmittingReview ? 'Publication…' : 'Publier mon avis'}
                      </button>
                    </form>
                  ) : (
                    <div className="flex h-full flex-col justify-center text-xs text-[#607A72] space-y-1.5">
                      <p className="font-bold text-[#173B36] flex items-center gap-1.5">
                        <ShieldCheck size={15} className="text-[#08785F]" />
                        Avis réservés aux acheteurs vérifiés
                      </p>
                      <p>
                        Vous pourrez laisser une note et un commentaire dès que votre commande contenant cet article aura été livrée.
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {reviewsList.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[#D7E7E1] bg-[#FCFAF7] p-8 text-center text-xs text-[#71827D]">
                  Aucun avis client pour le moment sur cet article.
                </div>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2">
                  {reviewsList.map((rev) => (
                    <div key={rev.id} className="rounded-xl border border-[#E1ECE7] p-4 text-xs">
                      <div className="flex gap-0.5 text-[#E5A52C]">
                        {[1, 2, 3, 4, 5].map((s) => (
                          <Star
                            key={s}
                            size={13}
                            fill={s <= rev.rating ? 'currentColor' : 'none'}
                            className={s <= rev.rating ? 'text-[#E5A52C]' : 'text-[#D7E7E1]'}
                          />
                        ))}
                      </div>
                      <p className="mt-2 font-bold">{rev.title || 'Avis vérifié'}</p>
                      <p className="mt-1 leading-5 text-[#607A72]">{rev.comment}</p>
                      <p className="mt-3 text-[#84928E]">
                        {rev.authorName} ·{' '}
                        {new Date(rev.createdAt).toLocaleDateString('fr-FR', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </section>

        {/* Related Products Carousel */}
        <section id="related" className="mt-9">
          <div className="flex items-end justify-between">
            <div>
              <p className="text-[10px] font-bold tracking-[.16em] text-[#08785F]">À DÉCOUVRIR AUSSI</p>
              <h2 className="mt-1 font-display text-2xl font-extrabold">Vous aimerez peut-être aussi</h2>
            </div>
            <Link href="/" className="text-xs font-bold text-[#08785F] hover:text-[#F28C28] transition-colors">
              Voir tout →
            </Link>
          </div>
          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-2 sm:gap-5 lg:grid-cols-4">
            {relatedProducts.map((p) => (
              <ProductCard
                key={p.name}
                product={p}
                onAddToCart={(prod) => {
                  notify(`1 × ${prod.name} ajouté au panier`)
                }}
              />
            ))}
          </div>
        </section>
      </main>

      <section className="mx-auto mt-2 max-w-[1240px] px-4 sm:px-6 lg:px-0">
        <div className="flex flex-col items-start justify-between gap-4 rounded-2xl bg-[#EAF8F2] p-5 sm:flex-row sm:items-center sm:p-6">
          <div>
            <p className="font-display text-lg font-extrabold">Ensemble pour une Algérie connectée</p>
            <p className="mt-1 text-xs text-[#607A72]">Des produits de confiance, livrés chez vous partout en Algérie.</p>
          </div>
          <Link href="/" className="rounded-lg bg-[#08785F] px-4 py-3 text-xs font-bold text-white transition hover:bg-[#065F4B]">
            Découvrir Dzora →
          </Link>
        </div>
      </section>

      {/* Fullscreen Media Lightbox Modal (Zoom + Swipe + Video) */}
      {isLightboxOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Galerie plein écran"
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          className="fixed inset-0 z-50 flex flex-col justify-between bg-black/95 p-4 sm:p-6 backdrop-blur-sm select-none"
        >
          {/* Top Bar */}
          <div className="flex items-center justify-between text-white">
            <div className="flex items-center gap-3">
              <span className="text-xs font-bold text-white/80">
                {imageIndex + 1} / {mediaItems.length}
              </span>
              <span className="hidden sm:inline text-sm font-semibold truncate max-w-md">
                {productData.name}
              </span>
            </div>

            <div className="flex items-center gap-2">
              {activeMedia?.type !== 'video' && (
                <button
                  type="button"
                  onClick={() => setLightboxZoomed((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3.5 py-2 text-xs font-bold text-white hover:bg-white/20 transition cursor-pointer"
                >
                  {lightboxZoomed ? <ZoomOut size={15} /> : <ZoomIn size={15} />}
                  <span>{lightboxZoomed ? 'Réduire' : 'Zoomer'}</span>
                </button>
              )}
              <button
                type="button"
                aria-label="Fermer le plein écran"
                onClick={() => {
                  setIsLightboxOpen(false)
                  setLightboxZoomed(false)
                }}
                className="grid size-9 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20 transition cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>
          </div>

          {/* Center Media Stage */}
          <div className="relative flex-1 flex items-center justify-center overflow-hidden my-3">
            {mediaItems.length > 1 && (
              <button
                type="button"
                aria-label="Média précédent"
                onClick={() => {
                  setLightboxZoomed(false)
                  setImageIndex((imageIndex + mediaItems.length - 1) % mediaItems.length)
                }}
                className="absolute left-2 sm:left-4 z-10 grid size-10 place-items-center rounded-full bg-white/15 text-white hover:bg-white/25 transition cursor-pointer"
              >
                <ChevronLeft size={22} />
              </button>
            )}

            {activeMedia?.type === 'video' ? (
              <div className="h-[75vh] w-full max-w-4xl overflow-hidden rounded-2xl">
                <DzoraVideoPlayer
                  src={activeMedia.src}
                  poster={activeMedia.thumbnail}
                  autoPlay
                />
              </div>
            ) : (
              <img
                src={activeMedia?.src || productData.gallery[0]}
                alt={`${productData.name}, plein écran ${imageIndex + 1}`}
                onClick={() => setLightboxZoomed((prev) => !prev)}
                className={`max-h-[75vh] max-w-full object-contain transition-transform duration-300 ${
                  lightboxZoomed ? 'scale-150 sm:scale-[1.85] cursor-zoom-out' : 'scale-100 cursor-zoom-in'
                }`}
              />
            )}

            {mediaItems.length > 1 && (
              <button
                type="button"
                aria-label="Média suivant"
                onClick={() => {
                  setLightboxZoomed(false)
                  setImageIndex((imageIndex + 1) % mediaItems.length)
                }}
                className="absolute right-2 sm:right-4 z-10 grid size-10 place-items-center rounded-full bg-white/15 text-white hover:bg-white/25 transition cursor-pointer"
              >
                <ChevronRight size={22} />
              </button>
            )}
          </div>

          {/* Bottom Miniatures */}
          {mediaItems.length > 1 && (
            <div className="flex justify-center gap-2 overflow-x-auto pb-1">
              {mediaItems.map((item, idx) => (
                <button
                  key={`lb-thumb-${idx}`}
                  type="button"
                  onClick={() => {
                    setLightboxZoomed(false)
                    setImageIndex(idx)
                  }}
                  className={`relative size-14 shrink-0 overflow-hidden rounded-lg border-2 transition cursor-pointer ${
                    idx === imageIndex
                      ? 'border-[#1BA477] ring-2 ring-[#1BA477]/40'
                      : 'border-white/20 opacity-60 hover:opacity-100'
                  }`}
                >
                  {item.type === 'video' ? (
                    <div className="grid size-full place-items-center bg-[#102A2A] text-white">
                      <Play size={16} className="fill-white" />
                    </div>
                  ) : (
                    <img src={item.src} alt="" className="size-full object-cover" />
                  )}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
