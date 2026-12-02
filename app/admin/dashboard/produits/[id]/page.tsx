'use client'

import React, { useState, useEffect, useCallback } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  XCircle,
  FileText,
  ExternalLink,
  Store,
  Tag,
  Package,
  DollarSign,
  Layers,
  AlertTriangle,
  ShieldCheck,
  Check,
  X,
  Image as ImageIcon,
  Video,
  Truck,
  Calendar,
  Boxes,
  Coins,
  BadgeCheck,
  TrendingUp,
} from 'lucide-react'
import {
  sellerProductsService,
  SellerProductItem,
  OfferCountdownMode,
} from '@/lib/seller-products-service'

const REJECTION_PRESETS = [
  'Image de couverture non conforme (filigrane, logo externe ou basse résolution).',
  'Description du produit insuffisante ou trompeuse.',
  'Prix ou stock anormalement renseigné.',
  'Article non conforme aux conditions générales de vente de Dzora.',
  'Classification de catégorie ou marque incorrecte.',
]

export default function AdminProductDetailPage() {
  const params = useParams()
  const router = useRouter()
  const productId = params?.id ? decodeURIComponent(String(params.id)) : ''

  const [product, setProduct] = useState<SellerProductItem | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [selectedImageIndex, setSelectedImageIndex] = useState(0)
  const [isModerating, setIsModerating] = useState(false)
  const [isTogglingVerified, setIsTogglingVerified] = useState(false)
  const [countdownMode, setCountdownMode] = useState<OfferCountdownMode>('NONE')
  const [countdownHours, setCountdownHours] = useState('24')
  const [countdownLabel, setCountdownLabel] = useState('Offre promotionnelle limitée')
  const [isSavingCountdown, setIsSavingCountdown] = useState(false)

  // Reject modal state
  const [isRejectModalOpen, setIsRejectModalOpen] = useState(false)
  const [rejectionReason, setRejectionReason] = useState('')
  const [toastMessage, setToastMessage] = useState<string | null>(null)

  const showToast = (msg: string) => {
    setToastMessage(msg)
    window.setTimeout(() => setToastMessage(null), 3500)
  }

  const loadProduct = useCallback(async () => {
    if (!productId) {
      setIsLoading(false)
      return
    }
    setIsLoading(true)
    try {
      const full = await sellerProductsService.getProductById(productId, '', '')
      if (full) {
        setProduct(full)
        setSelectedImageIndex(0)
      } else {
        const all = await sellerProductsService.getAllProductsAcrossSellers()
        const match = all.find((p) => p.id === productId) || null
        setProduct(match)
      }
    } catch {
      setProduct(null)
    } finally {
      setIsLoading(false)
    }
  }, [productId])

  useEffect(() => {
    loadProduct()
  }, [loadProduct])

  useEffect(() => {
    if (!product?.offerCountdown) {
      setCountdownMode('NONE')
      setCountdownHours('24')
      setCountdownLabel('Offre promotionnelle limitée')
      return
    }
    setCountdownMode(
      product.offerCountdown.enabled ? product.offerCountdown.mode || 'NONE' : 'NONE'
    )
    setCountdownHours(
      product.offerCountdown.durationHours ? String(product.offerCountdown.durationHours) : '24'
    )
    setCountdownLabel(product.offerCountdown.label || 'Offre promotionnelle limitée')
  }, [product])

  const handleApprove = async () => {
    if (!product || isModerating) return
    setIsModerating(true)
    try {
      const updated = await sellerProductsService.adminApproveProduct(
        product.storeSlug,
        product.id,
        'Super Admin Dzora'
      )
      setProduct(updated)
      showToast(`Le produit « ${product.name} » a été approuvé et publié en ligne.`)
    } catch {
      showToast("Erreur lors de l'approbation du produit.")
    } finally {
      setIsModerating(false)
    }
  }

  const handleConfirmReject = async () => {
    if (!product || isModerating) return
    setIsModerating(true)
    try {
      const updated = await sellerProductsService.adminRejectProduct(
        product.storeSlug,
        product.id,
        rejectionReason,
        'Super Admin Dzora'
      )
      setProduct(updated)
      setIsRejectModalOpen(false)
      showToast(`Le produit « ${product.name} » a été rejeté avec motif.`)
    } catch {
      showToast('Erreur lors du rejet du produit.')
    } finally {
      setIsModerating(false)
    }
  }

  const handleToggleVerified = async () => {
    if (!product || isTogglingVerified) return
    const nextState = !Boolean(product.isVerified)
    setIsTogglingVerified(true)
    try {
      const updated = await sellerProductsService.adminSetProductVerified(
        product.storeSlug,
        product.id,
        nextState,
        'Super Admin Dzora'
      )
      setProduct((prev) =>
        updated || (prev ? { ...prev, isVerified: nextState } : prev)
      )
      showToast(
        nextState
          ? `Badge « Produit vérifié » activé et visible pour les clients.`
          : `Badge « Produit vérifié » retiré de la fiche client.`
      )
    } catch {
      showToast('Erreur lors de la mise à jour du badge vérifié.')
    } finally {
      setIsTogglingVerified(false)
    }
  }

  const handleSaveCountdown = async (overrideMode?: OfferCountdownMode) => {
    if (!product || isSavingCountdown) return
    const targetMode = overrideMode ?? countdownMode
    const parsedHours = Math.max(1, Number(countdownHours) || 24)
    const payload =
      targetMode === 'NONE'
        ? { enabled: false, mode: 'NONE' as const }
        : targetMode === 'ALWAYS'
        ? {
            enabled: true,
            mode: 'ALWAYS' as const,
            label: countdownLabel.trim() || undefined,
          }
        : {
            enabled: true,
            mode: 'DURATION' as const,
            durationHours: parsedHours,
            endsAt: new Date(Date.now() + parsedHours * 3600 * 1000).toISOString(),
            label: countdownLabel.trim() || undefined,
          }

    setIsSavingCountdown(true)
    try {
      const updated = await sellerProductsService.adminSetProductOfferCountdown(
        product.storeSlug,
        product.id,
        payload
      )
      setProduct((prev) =>
        updated || (prev ? { ...prev, offerCountdown: payload } : prev)
      )
      showToast(
        targetMode === 'NONE'
          ? 'Compte à rebours d’offre désactivé.'
          : targetMode === 'ALWAYS'
          ? 'Compte à rebours d’offre activé en mode permanent.'
          : `Compte à rebours d’offre activé pour ${parsedHours}h.`
      )
    } catch {
      showToast('Erreur lors de la mise à jour du compte à rebours.')
    } finally {
      setIsSavingCountdown(false)
    }
  }

  if (isLoading) {
    return (
      <main className="flex-1 p-4 sm:p-6 lg:p-8 2xl:p-10 w-full">
        <div className="w-full space-y-6 pb-20 animate-pulse">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#DCE8E3] pb-4">
            <div className="space-y-2">
              <div className="h-3.5 w-44 rounded bg-[#E7F2EF]" />
              <div className="h-8 w-80 max-w-full rounded-xl bg-[#DCE8E3]" />
              <div className="h-3 w-56 rounded bg-[#EAEFEF]" />
            </div>
            <div className="flex items-center gap-2.5">
              <div className="h-9 w-32 rounded-xl bg-[#EAEFEF]" />
              <div className="h-9 w-40 rounded-xl bg-[#006B55]/20" />
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-8 space-y-6">
              <div className="rounded-2xl border border-[#DCE8E3] bg-white p-5 sm:p-6 space-y-4">
                <div className="h-5 w-48 rounded bg-[#DCE8E3]" />
                <div className="h-10 w-full rounded-xl bg-[#F7FAF9]" />
                <div className="grid grid-cols-3 gap-4">
                  <div className="h-10 rounded-xl bg-[#F7FAF9]" />
                  <div className="h-10 rounded-xl bg-[#F7FAF9]" />
                  <div className="h-10 rounded-xl bg-[#F7FAF9]" />
                </div>
                <div className="h-28 rounded-xl bg-[#F7FAF9]" />
              </div>
              <div className="rounded-2xl border border-[#DCE8E3] bg-white p-5 sm:p-6 space-y-4">
                <div className="h-5 w-44 rounded bg-[#DCE8E3]" />
                <div className="h-72 rounded-2xl bg-[#EEF4F1]" />
              </div>
            </div>
            <div className="lg:col-span-4 space-y-6">
              <div className="rounded-2xl border border-[#DCE8E3] bg-white p-5 sm:p-6 space-y-4">
                <div className="h-5 w-36 rounded bg-[#DCE8E3]" />
                <div className="h-20 rounded-2xl bg-[#F7FAF9]" />
                <div className="h-20 rounded-2xl bg-[#F7FAF9]" />
              </div>
            </div>
          </div>
        </div>
      </main>
    )
  }

  if (!product) {
    return (
      <main className="flex-1 p-4 sm:p-6 lg:p-8 2xl:p-10 w-full">
        <div className="rounded-2xl border border-[#DCE8E3] bg-white p-12 text-center space-y-4">
          <div className="mx-auto grid size-14 place-items-center rounded-2xl bg-[#E7F2EF] text-[#006B55]">
            <Boxes size={26} />
          </div>
          <h2 className="font-display text-xl font-extrabold text-[#102A2A]">
            Produit introuvable
          </h2>
          <p className="text-xs text-[#60716F] max-w-md mx-auto">
            L’article demandé ({productId}) n’existe plus ou n’a pas pu être chargé depuis la base de données.
          </p>
          <button
            type="button"
            onClick={() => router.push('/admin/dashboard/produits')}
            className="inline-flex items-center gap-2 rounded-xl bg-[#006B55] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#005544] transition cursor-pointer"
          >
            <ArrowLeft size={14} />
            <span>Retour au catalogue de modération</span>
          </button>
        </div>
      </main>
    )
  }

  const galleryImages = Array.from(
    new Set(
      [
        ...(product.mainImage ? [product.mainImage] : []),
        ...(Array.isArray(product.images) ? product.images : []),
      ].filter((img): img is string => typeof img === 'string' && img.trim().length > 0)
    )
  )

  const activeImage = galleryImages[selectedImageIndex] || galleryImages[0]
  const netPrice = Number(product.sellerNetPrice ?? product.price) || 0
  const dzoraProfit =
    typeof product.commissionAmountDa === 'number'
      ? product.commissionAmountDa
      : Math.max(0, product.price - netPrice)
  const commissionRatePercent =
    typeof product.commissionRate === 'number'
      ? product.commissionRate
      : netPrice > 0 && dzoraProfit > 0
      ? Math.round((dzoraProfit / netPrice) * 1000) / 10
      : 0
  const discountPercent =
    product.compareAtPrice && product.compareAtPrice > product.price
      ? Math.round(((product.compareAtPrice - product.price) / product.compareAtPrice) * 100)
      : null
  const sellerMargin =
    typeof product.costPrice === 'number' && product.costPrice > 0
      ? netPrice - product.costPrice
      : null
  const stockRemaining = Number(product.stock) || 0
  const salesCount = Number(product.salesCount) || 0
  const stockDeclared =
    typeof product.initialStock === 'number'
      ? product.initialStock
      : stockRemaining + salesCount
  const lowStockAlert = Number(product.lowStockAlert) || 5

  return (
    <main className="flex-1 p-4 sm:p-6 lg:p-8 2xl:p-10 w-full">
      <div className="w-full space-y-6 pb-20">
      {/* Toast Feedback */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2.5 rounded-2xl bg-[#102A2A] px-4 py-3 text-xs font-bold text-white shadow-xl">
          <CheckCircle2 size={16} className="text-[#1BA477]" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* ----------------------------------------------------------- */}
      {/* 1. Header Navigation & Admin Actions (Same style as Editor) */}
      {/* ----------------------------------------------------------- */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#DCE8E3] pb-4">
        <div>
          <Link
            href="/admin/dashboard/produits"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#006B55] hover:text-[#005544] transition mb-2"
          >
            <ArrowLeft size={14} />
            <span>Retour à la modération des produits</span>
          </Link>

          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#102A2A] font-display tracking-tight">
              {product.name}
            </h1>

            {product.status === 'APPROVED' ? (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-[#E7F2EF] text-[#006B55] border border-[#BBDDD4]">
                <CheckCircle2 size={13} /> Approuvé en ligne
              </span>
            ) : product.status === 'PENDING_REVIEW' ? (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-800 border border-amber-200">
                <Clock size={13} /> En attente de validation
              </span>
            ) : product.status === 'REJECTED' ? (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-red-50 text-red-700 border border-red-200">
                <XCircle size={13} /> Refusé
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-gray-100 text-gray-700 border border-gray-200">
                <FileText size={13} /> Brouillon
              </span>
            )}

            {product.isVerified && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-extrabold bg-[#E7F2EF] text-[#006B55] border border-[#006B55]/30">
                <BadgeCheck size={13} className="text-[#006B55]" /> Produit vérifié (Client)
              </span>
            )}
          </div>

          <p className="text-xs text-[#60716F] mt-1 font-mono">
            ID : {product.id} · SKU : {product.sku}
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            type="button"
            disabled={isTogglingVerified}
            onClick={handleToggleVerified}
            className={`px-4 py-2 rounded-xl border text-xs font-bold transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50 ${
              product.isVerified
                ? 'border-[#006B55] bg-[#E7F2EF] text-[#006B55] hover:bg-[#d5eae4]'
                : 'border-[#DCE8E3] bg-white text-[#102A2A] hover:bg-[#F7FAF9]'
            }`}
          >
            <BadgeCheck size={14} className={product.isVerified ? 'text-[#006B55]' : 'text-[#60716F]'} />
            <span>
              {isTogglingVerified
                ? 'Mise à jour…'
                : product.isVerified
                ? 'Badge Vérifié : Actif'
                : 'Activer Badge Vérifié'}
            </span>
          </button>

          {product.status === 'APPROVED' && (
            <Link
              href={`/products/${encodeURIComponent(product.slug)}`}
              target="_blank"
              className="px-4 py-2 rounded-xl border border-[#BBDDD4] bg-[#E7F2EF] text-xs font-bold text-[#006B55] hover:bg-[#d5eae4] transition flex items-center gap-1.5"
            >
              <ExternalLink size={14} />
              <span>Voir sur /products</span>
            </Link>
          )}

          {product.status !== 'REJECTED' && (
            <button
              type="button"
              disabled={isModerating}
              onClick={() => {
                setRejectionReason(product.rejectionReason || '')
                setIsRejectModalOpen(true)
              }}
              className="px-4 py-2 rounded-xl border border-red-200 bg-red-50 text-xs font-bold text-red-700 hover:bg-red-100 transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <X size={14} />
              <span>Rejeter avec motif</span>
            </button>
          )}

          {product.status !== 'APPROVED' && (
            <button
              type="button"
              disabled={isModerating}
              onClick={handleApprove}
              className="px-4 py-2 rounded-xl bg-[#006B55] text-xs font-bold text-white hover:bg-[#005544] transition shadow-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Check size={14} />
              <span>{isModerating ? 'Validation…' : 'Approuver et Publier'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Rejection Reason Banner */}
      {product.status === 'REJECTED' && product.rejectionReason && (
        <div className="p-4 rounded-2xl bg-red-50 border border-red-200 flex items-start gap-3 text-xs text-red-900">
          <AlertTriangle size={18} className="text-red-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-bold text-red-800">Motif du rejet enregistré</p>
            <p className="mt-1">{product.rejectionReason}</p>
          </div>
        </div>
      )}

      {/* ----------------------------------------------------------- */}
      {/* 2. Two-Column Layout (Same architecture as Seller Editor)   */}
      {/* ----------------------------------------------------------- */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN (8 cols) */}
        <div className="lg:col-span-8 space-y-6">
          {/* Card 1: General Info */}
          <div className="rounded-2xl border border-[#DCE8E3] bg-white p-5 sm:p-6 shadow-[0_2px_10px_rgba(16,42,42,0.03)] space-y-5">
            <div className="flex items-center gap-2 border-b border-[#E8F0ED] pb-3.5">
              <div className="grid size-8 place-items-center rounded-lg bg-[#E7F2EF] text-[#006B55]">
                <Tag size={16} />
              </div>
              <div>
                <h2 className="text-sm font-extrabold text-[#102A2A] font-display">
                  1. Informations Générales & Catégorisation
                </h2>
                <p className="text-[11px] text-[#60716F]">
                  Désignation, marque et description soumises par le vendeur
                </p>
              </div>
            </div>

            <div className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-[#60716F] mb-1.5">
                  Nom du produit
                </label>
                <div className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE8E3] bg-[#F7FAF9] font-bold text-sm text-[#102A2A]">
                  {product.name}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block font-bold text-[#60716F] mb-1.5">
                    Catégorie principale
                  </label>
                  <div className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE8E3] bg-[#F7FAF9] font-semibold text-[#102A2A]">
                    {product.category}
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-[#60716F] mb-1.5">
                    Sous-catégorie
                  </label>
                  <div className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE8E3] bg-[#F7FAF9] font-semibold text-[#102A2A]">
                    {product.subcategory || 'Non renseignée'}
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-[#60716F] mb-1.5">
                    Marque / Fabricant
                  </label>
                  <div className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE8E3] bg-[#F7FAF9] font-semibold text-[#102A2A]">
                    {product.brand?.trim() ? product.brand : 'Sans marque (non renseignée)'}
                  </div>
                </div>
              </div>

              <div>
                <label className="block font-bold text-[#60716F] mb-1.5">
                  Description détaillée & Fiche technique
                </label>
                <div className="w-full min-h-[110px] p-3.5 rounded-xl border border-[#DCE8E3] bg-[#F7FAF9] font-medium text-[#102A2A] leading-relaxed whitespace-pre-wrap">
                  {product.description || 'Aucune description fournie.'}
                </div>
              </div>
            </div>
          </div>

          {/* Card 2: Photos & Video */}
          <div className="rounded-2xl border border-[#DCE8E3] bg-white p-5 sm:p-6 shadow-[0_2px_10px_rgba(16,42,42,0.03)] space-y-5">
            <div className="flex items-center justify-between border-b border-[#E8F0ED] pb-3.5">
              <div className="flex items-center gap-2">
                <div className="grid size-8 place-items-center rounded-lg bg-[#E7F2EF] text-[#006B55]">
                  <ImageIcon size={16} />
                </div>
                <div>
                  <h2 className="text-sm font-extrabold text-[#102A2A] font-display">
                    2. Photos & Vidéo de Démonstration
                  </h2>
                  <p className="text-[11px] text-[#60716F]">
                    Contrôle visuel de la qualité et de la conformité Dzora
                  </p>
                </div>
              </div>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#E7F2EF] text-[#006B55] border border-[#BBDDD4]">
                {galleryImages.length} photo{galleryImages.length > 1 ? 's' : ''}
              </span>
            </div>

            {galleryImages.length > 0 ? (
              <div className="space-y-4">
                <div className="relative h-80 sm:h-96 w-full rounded-2xl overflow-hidden border border-[#DCE8E3] bg-[#F7FAF9]">
                  <Image
                    src={activeImage}
                    alt={product.name}
                    fill
                    unoptimized
                    className="object-contain p-2"
                  />
                  {selectedImageIndex === 0 && (
                    <span className="absolute top-3 left-3 rounded-lg bg-[#006B55] px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-white shadow-xs">
                      Photo principale
                    </span>
                  )}
                </div>

                {galleryImages.length > 1 && (
                  <div className="grid grid-cols-4 sm:grid-cols-6 gap-2.5">
                    {galleryImages.map((imgUrl, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setSelectedImageIndex(idx)}
                        className={`relative aspect-square rounded-xl overflow-hidden border-2 bg-[#F7FAF9] transition cursor-pointer ${
                          idx === selectedImageIndex
                            ? 'border-[#006B55] ring-2 ring-[#006B55]/20'
                            : 'border-[#DCE8E3] hover:border-[#BBDDD4]'
                        }`}
                      >
                        <Image
                          src={imgUrl}
                          alt={`Miniature ${idx + 1}`}
                          fill
                          unoptimized
                          className="object-cover"
                        />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="p-8 rounded-2xl border border-dashed border-[#DCE8E3] bg-[#F7FAF9] text-center text-xs text-[#60716F]">
                Aucune photo fournie pour ce produit.
              </div>
            )}

            {product.video && (
              <div className="pt-4 border-t border-[#E8F0ED] space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-bold text-[#102A2A]">
                  <Video size={15} className="text-[#006B55]" />
                  <span>Vidéo de démonstration soumise</span>
                </div>
                <div className="rounded-2xl overflow-hidden border border-[#DCE8E3] bg-black">
                  <video
                    src={product.video}
                    poster={product.videoThumbnail || undefined}
                    controls
                    playsInline
                    className="w-full max-h-80 object-contain"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Card 2B: Variantes Couleurs & Options */}
          <div className="rounded-2xl border border-[#DCE8E3] bg-white p-5 sm:p-6 shadow-[0_2px_10px_rgba(16,42,42,0.03)] space-y-5">
            <div className="flex items-center justify-between gap-2 border-b border-[#E8F0ED] pb-3.5">
              <div className="flex items-center gap-2">
                <div className="grid size-8 place-items-center rounded-lg bg-[#E7F2EF] text-[#006B55]">
                  <Layers size={16} />
                </div>
                <div>
                  <h2 className="text-sm font-extrabold text-[#102A2A] font-display">
                    Variantes Couleurs & Options
                  </h2>
                  <p className="text-[11px] text-[#60716F]">
                    Déclinaisons configurées par le vendeur et stock attribué
                  </p>
                </div>
              </div>
              <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-[#F7FAF9] border border-[#DCE8E3] text-[#102A2A]">
                {(product.colorVariants?.length || 0) + (product.optionVariants?.length || 0) > 0
                  ? `${product.colorVariants?.length || 0} couleur(s) · ${product.optionVariants?.length || 0} option(s)`
                  : 'Produit simple'}
              </span>
            </div>

            {(!product.colorVariants || product.colorVariants.length === 0) &&
            (!product.optionVariants || product.optionVariants.length === 0) ? (
              <div className="rounded-2xl border border-dashed border-[#DCE8E3] bg-[#F7FAF9] p-5 text-center text-xs text-[#60716F]">
                Aucune variante couleur ni option configurée — ces sélecteurs sont masqués sur la fiche produit client.
              </div>
            ) : (
              <div className="space-y-4 text-xs">
                {product.colorVariants && product.colorVariants.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#60716F]">
                      Couleurs configurées
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {product.colorVariants.map((col) => (
                        <div
                          key={col.id}
                          className="flex items-center justify-between gap-2 rounded-xl border border-[#DCE8E3] bg-[#FAFDFC] px-3 py-2.5"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span
                              className="size-5 rounded-full border border-black/15 shrink-0"
                              style={{ backgroundColor: col.hex || '#111827' }}
                            />
                            <span className="font-bold text-[#102A2A] truncate">{col.name}</span>
                          </div>
                          <span className="px-2 py-0.5 rounded-lg bg-[#E7F2EF] text-[#006B55] font-extrabold shrink-0">
                            {col.quantity} unités
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {product.optionVariants && product.optionVariants.length > 0 && (
                  <div className="space-y-2 pt-2 border-t border-[#E8F0ED]">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#60716F]">
                      Options / Déclinaisons attribuées
                    </p>
                    <div className="overflow-x-auto rounded-xl border border-[#DCE8E3]">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-[#F7FAF9] text-[10px] font-bold uppercase text-[#60716F] border-b border-[#DCE8E3]">
                          <tr>
                            <th className="px-3 py-2">Option</th>
                            <th className="px-3 py-2">Couleur attribuée</th>
                            <th className="px-3 py-2">Supplément</th>
                            <th className="px-3 py-2 text-right">Stock</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#EEF4F1]">
                          {product.optionVariants.map((opt) => {
                            const matchedColor = product.colorVariants?.find(
                              (c) => c.name === opt.colorName
                            )
                            return (
                              <tr key={opt.id} className="bg-white">
                                <td className="px-3 py-2 font-bold text-[#102A2A]">
                                  <span className="text-[#71827D] font-medium mr-1">
                                    {opt.groupName}:
                                  </span>
                                  {opt.value}
                                </td>
                                <td className="px-3 py-2">
                                  {opt.colorName ? (
                                    <span className="inline-flex items-center gap-1.5 font-semibold text-[#102A2A]">
                                      <span
                                        className="size-3 rounded-full border border-black/15"
                                        style={{ backgroundColor: matchedColor?.hex || '#111827' }}
                                      />
                                      {opt.colorName}
                                    </span>
                                  ) : (
                                    <span className="text-[#71827D]">Toutes / Sans couleur</span>
                                  )}
                                </td>
                                <td className="px-3 py-2 font-semibold text-[#102A2A]">
                                  {opt.priceDelta && opt.priceDelta !== 0
                                    ? `+${opt.priceDelta.toLocaleString('fr-DZ')} DA`
                                    : '—'}
                                </td>
                                <td className="px-3 py-2 text-right font-extrabold text-[#006B55]">
                                  {opt.quantity}
                                </td>
                              </tr>
                            )
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN (4 cols) */}
        <div className="lg:col-span-4 space-y-6">
          {/* Seller Card */}
          <div className="rounded-2xl border border-[#DCE8E3] bg-white p-5 sm:p-6 shadow-[0_2px_10px_rgba(16,42,42,0.03)] space-y-4">
            <div className="flex items-center gap-2 border-b border-[#E8F0ED] pb-3">
              <div className="grid size-8 place-items-center rounded-lg bg-[#E7F2EF] text-[#006B55]">
                <Store size={16} />
              </div>
              <h2 className="text-sm font-extrabold text-[#102A2A] font-display">
                Boutique Vendeuse
              </h2>
            </div>

            <div className="flex items-center gap-3 p-3.5 rounded-2xl bg-[#F7FAF9] border border-[#DCE8E3]">
              <div className="grid size-11 shrink-0 place-items-center rounded-xl bg-[#006B55] text-white font-black text-sm">
                {(product.storeName || 'DZ').slice(0, 2).toUpperCase()}
              </div>
              <div className="min-w-0">
                <p className="font-extrabold text-sm text-[#102A2A] truncate">
                  {product.storeName}
                </p>
                <p className="text-[11px] font-mono text-[#71827D] truncate">
                  /{product.storeSlug}
                </p>
              </div>
            </div>

            <div className="space-y-2.5 text-xs pt-1">
              <div className="flex justify-between py-1.5 border-b border-[#F0F5F3]">
                <span className="text-[#60716F] flex items-center gap-1.5">
                  <Package size={13} /> Référence SKU
                </span>
                <span className="font-mono font-bold text-[#102A2A]">{product.sku}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-[#F0F5F3]">
                <span className="text-[#60716F] flex items-center gap-1.5">
                  <Tag size={13} /> Code-barres EAN
                </span>
                <span className="font-mono font-semibold text-[#102A2A]">
                  {product.barcode || '—'}
                </span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-[#F0F5F3]">
                <span className="text-[#60716F] flex items-center gap-1.5">
                  <Truck size={13} /> Poids colis
                </span>
                <span className="font-bold text-[#102A2A]">
                  {product.weightKg ? `${product.weightKg} kg` : '0.5 kg'}
                </span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-[#F0F5F3]">
                <span className="text-[#60716F] flex items-center gap-1.5">
                  <Calendar size={13} /> Créé le
                </span>
                <span className="font-semibold text-[#102A2A]">
                  {new Date(product.createdAt).toLocaleDateString('fr-FR')}
                </span>
              </div>
              <div className="flex justify-between py-1.5">
                <span className="text-[#60716F] flex items-center gap-1.5">
                  <Layers size={13} /> Mis à jour
                </span>
                <span className="font-semibold text-[#102A2A]">
                  {new Date(product.updatedAt || product.createdAt).toLocaleDateString('fr-FR')}
                </span>
              </div>
            </div>
          </div>

          {/* 3. Tarification, Commission & Inventaire (Below Boutique Vendeuse) */}
          <div className="rounded-2xl border border-[#DCE8E3] bg-white p-5 sm:p-6 shadow-[0_2px_10px_rgba(16,42,42,0.03)] space-y-5">
            <div className="flex items-center gap-2 border-b border-[#E8F0ED] pb-3.5">
              <div className="grid size-8 place-items-center rounded-lg bg-[#E7F2EF] text-[#006B55]">
                <DollarSign size={16} />
              </div>
              <div>
                <h2 className="text-sm font-extrabold text-[#102A2A] font-display">
                  3. Tarification, Commission & Inventaire
                </h2>
                <p className="text-[11px] text-[#60716F]">
                  Bénéfice Dzora, net vendeur et suivi des stocks
                </p>
              </div>
            </div>

            {/* Pricing & Profit Highlight Cards */}
            <div className="space-y-3 text-xs">
              <div className="p-3.5 rounded-2xl bg-[#E7F2EF]/70 border border-[#BBDDD4] flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#006B55] block">
                    Prix public client (TTC)
                  </span>
                  <span className="text-[10px] text-[#4A5D58]">
                    Affiché sur la fiche produit
                  </span>
                </div>
                <p className="font-display text-xl font-black text-[#006B55]">
                  {product.price.toLocaleString('fr-DZ')} DA
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded-2xl bg-emerald-50/80 border border-emerald-200">
                  <span className="text-[10px] font-bold uppercase text-emerald-800 flex items-center gap-1">
                    <Coins size={12} /> Notre bénéfice
                  </span>
                  <p className="mt-1 font-display text-base font-extrabold text-emerald-700">
                    +{dzoraProfit.toLocaleString('fr-DZ')} DA
                  </p>
                  <span className="text-[10px] font-semibold text-emerald-700/80">
                    Commission {commissionRatePercent > 0 ? `${commissionRatePercent} %` : 'incluse'}
                  </span>
                </div>

                <div className="p-3 rounded-2xl bg-[#F7FAF9] border border-[#DCE8E3]">
                  <span className="text-[10px] font-bold uppercase text-[#60716F] block">
                    Net vendeur
                  </span>
                  <p className="mt-1 font-display text-base font-extrabold text-[#102A2A]">
                    {netPrice.toLocaleString('fr-DZ')} DA
                  </p>
                  <span className="text-[10px] text-[#71827D]">
                    Reversé au vendeur
                  </span>
                </div>
              </div>

              {/* Extra seller-visible pricing details */}
              <div className="rounded-2xl border border-[#E8F0ED] bg-[#FAFDFC] p-3.5 space-y-2">
                <div className="flex items-center justify-between py-1 border-b border-[#EEF4F1]">
                  <span className="text-[#60716F]">Prix comparatif barré</span>
                  <div className="flex items-center gap-1.5">
                    <span className="font-bold text-[#102A2A]">
                      {product.compareAtPrice ? `${product.compareAtPrice.toLocaleString('fr-DZ')} DA` : '—'}
                    </span>
                    {discountPercent !== null && (
                      <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-extrabold text-amber-900">
                        -{discountPercent} %
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between py-1 border-b border-[#EEF4F1]">
                  <span className="text-[#60716F]">Coût de revient vendeur</span>
                  <span className="font-bold text-[#102A2A]">
                    {typeof product.costPrice === 'number' && product.costPrice > 0
                      ? `${product.costPrice.toLocaleString('fr-DZ')} DA`
                      : 'Non renseigné'}
                  </span>
                </div>

                {sellerMargin !== null && (
                  <div className="flex items-center justify-between py-1">
                    <span className="text-[#60716F] flex items-center gap-1">
                      <TrendingUp size={12} className="text-[#006B55]" /> Marge nette vendeur
                    </span>
                    <span className={`font-extrabold ${sellerMargin >= 0 ? 'text-emerald-700' : 'text-red-600'}`}>
                      {sellerMargin >= 0 ? '+' : ''}
                      {sellerMargin.toLocaleString('fr-DZ')} DA
                    </span>
                  </div>
                )}
              </div>

              {/* Inventory & Stock breakdown */}
              <div className="pt-2 border-t border-[#E8F0ED] space-y-3">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#102A2A]">
                  Inventaire & Suivi des stocks
                </p>

                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3 rounded-2xl bg-[#F7FAF9] border border-[#DCE8E3]">
                    <span className="text-[10px] font-bold uppercase text-[#60716F] block">
                      Stock déclaré
                    </span>
                    <p className="mt-1 font-display text-base font-extrabold text-[#102A2A]">
                      {stockDeclared} unités
                    </p>
                    <span className="text-[10px] text-[#71827D]">Volume initial</span>
                  </div>

                  <div
                    className={`p-3 rounded-2xl border ${
                      stockRemaining === 0
                        ? 'bg-red-50 border-red-200'
                        : stockRemaining <= lowStockAlert
                        ? 'bg-amber-50 border-amber-200'
                        : 'bg-[#E7F2EF]/50 border-[#BBDDD4]'
                    }`}
                  >
                    <span
                      className={`text-[10px] font-bold uppercase block ${
                        stockRemaining === 0
                          ? 'text-red-700'
                          : stockRemaining <= lowStockAlert
                          ? 'text-amber-800'
                          : 'text-[#006B55]'
                      }`}
                    >
                      Stock restant
                    </span>
                    <p
                      className={`mt-1 font-display text-base font-extrabold ${
                        stockRemaining === 0
                          ? 'text-red-700'
                          : stockRemaining <= lowStockAlert
                          ? 'text-amber-900'
                          : 'text-[#006B55]'
                      }`}
                    >
                      {stockRemaining} unités
                    </p>
                    <span className="text-[10px] text-[#60716F]">
                      {stockRemaining === 0
                        ? 'Rupture de stock'
                        : stockRemaining <= lowStockAlert
                        ? 'Stock critique'
                        : 'Disponible'}
                    </span>
                  </div>
                </div>

                <div className="rounded-2xl border border-[#E8F0ED] bg-[#FAFDFC] p-3.5 space-y-2">
                  <div className="flex items-center justify-between py-1 border-b border-[#EEF4F1]">
                    <span className="text-[#60716F]">Unités vendues</span>
                    <span className="font-extrabold text-[#102A2A]">{salesCount} vendu{salesCount > 1 ? 's' : ''}</span>
                  </div>
                  <div className="flex items-center justify-between py-1">
                    <span className="text-[#60716F]">Seuil alerte stock bas</span>
                    <span className="font-bold text-[#102A2A]">{lowStockAlert} unités</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Offer Countdown Admin Control Card */}
          <div className="rounded-2xl border border-[#DCE8E3] bg-white p-5 sm:p-6 shadow-[0_2px_10px_rgba(16,42,42,0.03)] space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-extrabold text-[#102A2A]">
                <Clock size={16} className="text-[#006B55]" />
                <span>Compte à rebours d’offre</span>
              </div>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                  product.offerCountdown?.enabled && product.offerCountdown?.mode !== 'NONE'
                    ? 'bg-[#FFF0ED] text-[#D9574A] border border-[#F8D4CD]'
                    : 'bg-gray-100 text-gray-600 border border-gray-200'
                }`}
              >
                {product.offerCountdown?.enabled && product.offerCountdown?.mode === 'ALWAYS'
                  ? 'Toujours actif'
                  : product.offerCountdown?.enabled && product.offerCountdown?.mode === 'DURATION'
                  ? `Durée (${product.offerCountdown.durationHours || 24}h)`
                  : 'Désactivé'}
              </span>
            </div>

            {product.offerCountdown?.enabled &&
              product.offerCountdown?.mode === 'DURATION' &&
              product.offerCountdown?.endsAt && (
                <p className="text-[11px] text-[#60716F] bg-[#FFF8F6] border border-[#F8D4CD] rounded-xl px-3 py-2">
                  Fin programmée :{' '}
                  <strong className="text-[#102A2A]">
                    {new Date(product.offerCountdown.endsAt).toLocaleString('fr-FR')}
                  </strong>
                </p>
              )}

            <div className="grid grid-cols-3 gap-1.5">
              {([
                ['NONE', 'Désactivé'],
                ['DURATION', 'Par durée'],
                ['ALWAYS', 'Toujours'],
              ] as const).map(([modeVal, labelText]) => (
                <button
                  key={modeVal}
                  type="button"
                  onClick={() => setCountdownMode(modeVal)}
                  className={`py-2 px-2 rounded-xl border text-[11px] font-bold transition cursor-pointer ${
                    countdownMode === modeVal
                      ? 'border-[#006B55] bg-[#E7F2EF] text-[#006B55]'
                      : 'border-[#DCE8E3] bg-[#F7FAF9] text-[#60716F] hover:bg-white'
                  }`}
                >
                  {labelText}
                </button>
              ))}
            </div>

            {countdownMode === 'DURATION' && (
              <div className="space-y-2 rounded-xl border border-[#DCE8E3] bg-[#FAFDFC] p-3">
                <div className="flex flex-wrap gap-1.5">
                  {['6', '12', '24', '48', '72'].map((h) => (
                    <button
                      key={h}
                      type="button"
                      onClick={() => setCountdownHours(h)}
                      className={`px-2 py-1 rounded-lg text-[10px] font-bold border transition cursor-pointer ${
                        countdownHours === h
                          ? 'border-[#006B55] bg-[#006B55] text-white'
                          : 'border-[#DCE8E3] bg-white text-[#4A5D58] hover:border-[#006B55]'
                      }`}
                    >
                      {h}h
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min="1"
                    max="720"
                    value={countdownHours}
                    onChange={(e) => setCountdownHours(e.target.value)}
                    className="w-20 h-8 px-2.5 rounded-lg border border-[#DCE8E3] bg-white font-bold text-xs text-[#102A2A] outline-none focus:border-[#006B55]"
                  />
                  <span className="text-[11px] text-[#60716F]">heures</span>
                </div>
              </div>
            )}

            {countdownMode !== 'NONE' && (
              <input
                type="text"
                value={countdownLabel}
                onChange={(e) => setCountdownLabel(e.target.value)}
                placeholder="Offre promotionnelle limitée"
                className="w-full h-9 px-3 rounded-xl border border-[#DCE8E3] bg-[#F7FAF9] text-[11px] font-medium text-[#102A2A] outline-none focus:border-[#006B55] focus:bg-white"
              />
            )}

            <button
              type="button"
              disabled={isSavingCountdown}
              onClick={() => handleSaveCountdown()}
              className="w-full py-2.5 px-4 rounded-xl bg-[#006B55] text-white text-xs font-bold hover:bg-[#005544] transition shadow-xs cursor-pointer disabled:opacity-50"
            >
              {isSavingCountdown ? 'Enregistrement…' : 'Appliquer le compte à rebours'}
            </button>
          </div>

          {/* Client Verification Badge Card */}
          <div className="rounded-2xl border border-[#DCE8E3] bg-white p-5 sm:p-6 shadow-[0_2px_10px_rgba(16,42,42,0.03)] space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-extrabold text-[#102A2A]">
                <BadgeCheck size={16} className="text-[#006B55]" />
                <span>Badge « Produit vérifié »</span>
              </div>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                  product.isVerified
                    ? 'bg-[#E7F2EF] text-[#006B55] border border-[#BBDDD4]'
                    : 'bg-gray-100 text-gray-600 border border-gray-200'
                }`}
              >
                {product.isVerified ? 'Visible clients' : 'Désactivé'}
              </span>
            </div>

            <p className="text-[11px] text-[#60716F] leading-relaxed">
              Lorsque ce badge est activé, les acheteurs voient la mention officielle <strong>« Produit vérifié »</strong> sur la page produit client.
            </p>

            <button
              type="button"
              disabled={isTogglingVerified}
              onClick={handleToggleVerified}
              className={`w-full py-2.5 px-4 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 ${
                product.isVerified
                  ? 'border border-red-200 bg-red-50 text-red-700 hover:bg-red-100'
                  : 'bg-[#006B55] text-white hover:bg-[#005544] shadow-xs'
              }`}
            >
              <BadgeCheck size={15} />
              <span>
                {isTogglingVerified
                  ? 'Mise à jour…'
                  : product.isVerified
                  ? 'Retirer le badge Produit vérifié'
                  : 'Attribuer le badge Produit vérifié'}
              </span>
            </button>
          </div>

          {/* Moderation Checklist Card */}
          <div className="rounded-2xl border border-[#DCE8E3] bg-white p-5 sm:p-6 shadow-[0_2px_10px_rgba(16,42,42,0.03)] space-y-3">
            <div className="flex items-center gap-2 text-xs font-extrabold text-[#102A2A]">
              <ShieldCheck size={16} className="text-[#006B55]" />
              <span>Contrôle Qualité Dzora</span>
            </div>
            <ul className="space-y-2 text-[11px] text-[#60716F]">
              <li className="flex items-center gap-2">
                <CheckCircle2 size={13} className="text-[#006B55] shrink-0" />
                <span>Visuels nets sans filigranes externes</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 size={13} className="text-[#006B55] shrink-0" />
                <span>Titre et description conformes à la catégorie</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 size={13} className="text-[#006B55] shrink-0" />
                <span>Tarification et stock cohérents</span>
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* Reject Modal */}
      {isRejectModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-[#DCE8E3] space-y-4">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-2.5">
                <div className="grid size-10 place-items-center rounded-xl bg-red-100 text-red-700">
                  <AlertTriangle size={20} />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-[#102A2A] font-display">
                    Refuser l’article
                  </h3>
                  <p className="text-xs text-[#60716F] line-clamp-1">{product.name}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsRejectModalOpen(false)}
                className="p-1 rounded-full hover:bg-gray-100 text-[#60716F] cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <div className="space-y-1.5">
              <span className="text-[11px] font-bold text-[#60716F]">Motifs rapides :</span>
              <div className="flex flex-wrap gap-1.5">
                {REJECTION_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setRejectionReason(preset)}
                    className="text-[10.5px] bg-[#F7FAF9] border border-[#DCE8E3] hover:border-red-300 hover:bg-red-50/40 text-[#4A5D58] rounded-lg px-2 py-1 text-left transition cursor-pointer"
                  >
                    + {preset.slice(0, 48)}…
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-[#102A2A]">
                Motif détaillé envoyé au vendeur :
              </label>
              <textarea
                rows={3}
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                placeholder="Ex : La photo principale contient un logo externe..."
                className="w-full rounded-xl border border-[#DCE8E3] bg-[#F7FAF9] p-3 text-xs text-[#102A2A] focus:outline-none focus:border-red-500 focus:bg-white"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#DCE8E3]">
              <button
                type="button"
                onClick={() => setIsRejectModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-white border border-[#DCE8E3] text-[#60716F] font-bold text-xs hover:bg-gray-50 transition cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="button"
                disabled={!rejectionReason.trim() || isModerating}
                onClick={handleConfirmReject}
                className="px-4 py-2 rounded-xl bg-red-600 text-white font-bold text-xs hover:bg-red-700 disabled:opacity-50 transition shadow-xs cursor-pointer"
              >
                Confirmer le refus
              </button>
            </div>
          </div>
        </div>
      )}
      </div>
    </main>
  )
}
