'use client'

import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import {
  ArrowLeft,
  Upload,
  Sparkles,
  Check,
  AlertCircle,
  HelpCircle,
  Clock,
  ShieldCheck,
  Tag,
  DollarSign,
  Package,
  Layers,
  Truck,
  Plus,
  Trash2,
  Image as ImageIcon,
  CheckCircle2,
  AlertTriangle,
  Info,
  Percent,
  Coins,
  Calculator,
  TrendingUp,
  SlidersHorizontal,
  ChevronRight,
  Zap,
  Video,
  Film,
  Play,
  RotateCcw,
} from 'lucide-react'
import { SellerProductItem, CreateProductInput } from '@/lib/seller-products-service'
import {
  commissionService,
  SellerPlanTier,
  CommissionCalculationResult,
  DEFAULT_PLAN_RATES,
} from '@/lib/commission-service'
import { CATEGORIES_DETAILED } from '@/lib/categories'
import { api } from '@/lib/api'
import { compressMultipleImages } from '@/lib/image-compressor'
import { compressVideoFile, formatBytes, VideoCompressionResult } from '@/lib/video-compressor'

const MAX_IMAGES = 10

const CATEGORIES = [
  'Électronique',
  'High-Tech',
  'Mode',
  'Maison & Cuisine',
  'Beauté & Santé',
  'Sport & Loisirs',
  'Enfants & Bébés',
  'Auto & Moto',
  'Meubles',
  'Jardin & Bricolage',
]

interface SellerProductEditorProps {
  initialProduct?: SellerProductItem | null
  storeName: string
  storeSlug: string
  onSave: (data: CreateProductInput, isUpdate?: boolean) => Promise<void>
  onCancel: () => void
}

export function SellerProductEditor({
  initialProduct,
  storeName,
  storeSlug,
  onSave,
  onCancel,
}: SellerProductEditorProps) {
  const isEditing = Boolean(initialProduct)
  const fileInputRef = useRef<HTMLInputElement>(null)

  // Form State (Defaulting to empty for fresh creation)
  const [name, setName] = useState(initialProduct?.name || '')
  const [description, setDescription] = useState(initialProduct?.description || '')
  const [category, setCategory] = useState(initialProduct?.category || '')
  const [subcategory, setSubcategory] = useState(initialProduct?.subcategory || '')
  const [brand, setBrand] = useState(initialProduct?.brand || '')

  const [netPrice, setNetPrice] = useState(
    initialProduct
      ? String((initialProduct as any).sellerNetPrice || initialProduct.price)
      : ''
  )
  const [compareAtPrice, setCompareAtPrice] = useState(
    initialProduct?.compareAtPrice ? String(initialProduct.compareAtPrice) : ''
  )
  const [costPrice, setCostPrice] = useState(
    initialProduct?.costPrice ? String(initialProduct.costPrice) : ''
  )

  const [stock, setStock] = useState(initialProduct ? String(initialProduct.stock) : '')
  const [lowStockAlert, setLowStockAlert] = useState(
    initialProduct?.lowStockAlert ? String(initialProduct.lowStockAlert) : ''
  )
  const [sku, setSku] = useState(initialProduct?.sku || '')
  const [barcode, setBarcode] = useState(initialProduct?.barcode || '')
  const [weightKg, setWeightKg] = useState(
    initialProduct?.weightKg ? String(initialProduct.weightKg) : ''
  )

  // Image Upload & Compression state (Max 10 images)
  const [images, setImages] = useState<string[]>(initialProduct?.images || [])
  const [isCompressing, setIsCompressing] = useState(false)
  const [isDragging, setIsDragging] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  // Video Upload & Compression state (Max 1 video)
  const videoInputRef = useRef<HTMLInputElement>(null)
  const [video, setVideo] = useState<string | null>(initialProduct?.video || null)
  const [videoThumbnail, setVideoThumbnail] = useState<string | null>(initialProduct?.videoThumbnail || null)
  const [videoDuration, setVideoDuration] = useState<number | undefined>(initialProduct?.videoDuration)
  const [videoMeta, setVideoMeta] = useState<{
    originalSize?: number
    compressedSize?: number
    reductionPercent?: number
  } | null>(null)
  const [isVideoCompressing, setIsVideoCompressing] = useState(false)
  const [videoProgress, setVideoProgress] = useState(0)
  const [videoDragging, setVideoDragging] = useState(false)
  const [videoError, setVideoError] = useState<string | null>(null)

  // Seller Plan & Commission Rules Sync (Locked to seller account's official plan)
  const [sellerPlan, setSellerPlan] = useState<SellerPlanTier>('BASIC')
  const [rulesRevision, setRulesRevision] = useState(0)

  // Load seller's actual subscription plan from account/localStorage/API
  useEffect(() => {
    let isMounted = true

    const detectPlan = (planIdStr?: string): SellerPlanTier => {
      if (!planIdStr) return 'BASIC'
      const p = String(planIdStr).toUpperCase()
      if (p.includes('TRIAL') || p.includes('ESSAI')) return 'TRIAL'
      if (p.includes('BUSINESS') || p.includes('VIP')) return 'BUSINESS'
      if (p.includes('PRO')) return 'PRO'
      return 'BASIC'
    }

    // 1. Try local storage sync
    try {
      const localSub =
        localStorage.getItem(`dzora_seller_sub_${storeSlug}`) ||
        localStorage.getItem('dzora_seller_subscription')
      if (localSub) {
        const parsed = JSON.parse(localSub)
        const pId = parsed.planId || parsed.subscription?.planId || parsed.id || ''
        if (pId) setSellerPlan(detectPlan(pId))
      }
    } catch {}

    // 2. Fetch from backend seller subscription API
    api.seller
      .getSubscription()
      .then((res) => {
        if (!isMounted) return
        const planId = (res?.subscription?.planId || (res as any)?.planId || (res as any)?.plan?.id || '')
        if (planId) {
          setSellerPlan(detectPlan(planId))
        }
      })
      .catch(() => {
        // Fallback remains BASIC (Starter)
      })

    const onRulesUpdated = () => setRulesRevision((prev) => prev + 1)
    window.addEventListener('dzora-commission-rules-updated', onRulesUpdated)
    window.addEventListener('storage', onRulesUpdated)

    return () => {
      isMounted = false
      window.removeEventListener('dzora-commission-rules-updated', onRulesUpdated)
      window.removeEventListener('storage', onRulesUpdated)
    }
  }, [storeSlug])

  // Find subcategories list for current category
  const currentCategoryDetail = useMemo(() => {
    return (
      CATEGORIES_DETAILED.find(
        (c) =>
          c.name.toLowerCase() === category.toLowerCase() ||
          c.slug.toLowerCase() === category.toLowerCase()
      ) || null
    )
  }, [category])

  // List of subcategories for the selected category
  const availableSubcategories = useMemo(() => {
    const list: { name: string; slug: string }[] = []
    const seen = new Set<string>()

    // 1. From CATEGORIES_DETAILED
    if (currentCategoryDetail?.subcategories) {
      for (const sub of currentCategoryDetail.subcategories) {
        if (!seen.has(sub.name.toLowerCase())) {
          seen.add(sub.name.toLowerCase())
          list.push({ name: sub.name, slug: sub.slug })
        }
      }
    }

    // 2. From custom commission rules (if admin configured any)
    try {
      const catSlug = currentCategoryDetail?.slug || category.toLowerCase()
      const rules = commissionService.getRulesForCategory(catSlug)
      for (const r of rules) {
        if (r.subcategoryName && !seen.has(r.subcategoryName.toLowerCase())) {
          seen.add(r.subcategoryName.toLowerCase())
          list.push({ name: r.subcategoryName, slug: r.subcategorySlug || r.subcategoryName })
        }
      }
    } catch {}

    // 3. Keep current subcategory if previously saved
    if (subcategory && !seen.has(subcategory.toLowerCase())) {
      list.push({ name: subcategory, slug: subcategory })
    }

    return list
  }, [currentCategoryDetail, category, rulesRevision, subcategory])

  const handleCategoryChange = (newCat: string) => {
    setCategory(newCat)
    const newCatDetail = CATEGORIES_DETAILED.find(
      (c) =>
        c.name.toLowerCase() === newCat.toLowerCase() ||
        c.slug.toLowerCase() === newCat.toLowerCase()
    )
    const isStillValid = newCatDetail?.subcategories.some(
      (s) => s.name.toLowerCase() === subcategory.toLowerCase()
    )
    if (!isStillValid) {
      setSubcategory('')
    }
  }

  // Auto calculate commission and client price (ADDITION MODEL)
  const numNetPrice = Number(netPrice) || 0
  const numCompare = Number(compareAtPrice) || 0
  const numCost = Number(costPrice) || 0

  // Live Commission Engine Result (Commission is ADDED to seller net price)
  const commissionResult: CommissionCalculationResult | null = useMemo(() => {
    if (numNetPrice <= 0) return null
    return commissionService.calculateCommission({
      category,
      subcategory: subcategory.trim() || undefined,
      price: numNetPrice,
      sellerPlan,
      mode: 'ADD',
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [category, subcategory, numNetPrice, sellerPlan, rulesRevision])

  const commissionAmount = commissionResult?.commissionAmountDa ?? 0
  const finalClientPrice = commissionResult?.finalClientPriceDa ?? (numNetPrice + commissionAmount)
  const commissionRate = commissionResult?.ratePercent ?? (DEFAULT_PLAN_RATES[sellerPlan] || 4.0)

  const discountPercent =
    numCompare > finalClientPrice && finalClientPrice > 0
      ? Math.round(((numCompare - finalClientPrice) / numCompare) * 100)
      : null

  // Estimated gross profit if cost price is provided
  const netProfit = numCost > 0 && numNetPrice > 0 ? numNetPrice - numCost : null
  const marginPercent =
    numCost > 0 && numNetPrice > 0 && netProfit !== null
      ? Math.round((netProfit / numNetPrice) * 100)
      : null

  const handleFiles = async (files: FileList | File[]) => {
    if (!files || files.length === 0) return
    const remainingSlots = MAX_IMAGES - images.length
    if (remainingSlots <= 0) {
      setFormError(`Vous avez déjà atteint la limite maximale de ${MAX_IMAGES} photos pour ce produit.`)
      return
    }

    const filesArray = Array.from(files)
    let filesToProcess = filesArray
    if (filesArray.length > remainingSlots) {
      filesToProcess = filesArray.slice(0, remainingSlots)
      setFormError(`Seules les ${remainingSlots} premières photos ont été conservées (limite de ${MAX_IMAGES} photos max).`)
    } else {
      setFormError(null)
    }

    setIsCompressing(true)
    try {
      const compressedList = await compressMultipleImages(filesToProcess, {
        maxDimension: 1400,
        quality: 0.82,
        mimeType: 'image/jpeg',
      })
      setImages((prev) => [...prev, ...compressedList].slice(0, MAX_IMAGES))
    } catch (err: any) {
      setFormError(err?.message || 'Erreur lors de l’optimisation des photos.')
    } finally {
      setIsCompressing(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      handleFiles(e.target.files)
    }
  }

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    setIsDragging(false)
    if (e.dataTransfer?.files) {
      handleFiles(e.dataTransfer.files)
    }
  }

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    setIsDragging(true)
  }

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    setIsDragging(false)
  }

  const handleRemoveImage = (index: number) => {
    setImages((prev) => prev.filter((_, i) => i !== index))
  }

  const handleSetMainCover = (index: number) => {
    if (index === 0) return
    setImages((prev) => {
      const copy = [...prev]
      const [selected] = copy.splice(index, 1)
      return [selected, ...copy]
    })
  }

  // Video processing handlers
  const handleVideoFile = async (file: File) => {
    if (!file) return
    setIsVideoCompressing(true)
    setVideoProgress(5)
    setVideoError(null)

    try {
      const result: VideoCompressionResult = await compressVideoFile(
        file,
        {
          maxDimension: 720,
          targetBitrate: 1_500_000,
          maxDurationSeconds: 60,
          maxInputSizeMb: 100,
        },
        (pct) => setVideoProgress(pct)
      )

      setVideo(result.dataUrl)
      setVideoThumbnail(result.thumbnail)
      setVideoDuration(result.duration)
      setVideoMeta({
        originalSize: result.originalSize,
        compressedSize: result.compressedSize,
        reductionPercent: result.reductionPercent,
      })
    } catch (err: any) {
      setVideoError(err?.message || 'Erreur lors de l’optimisation de la vidéo.')
    } finally {
      setIsVideoCompressing(false)
      setVideoProgress(0)
      if (videoInputRef.current) videoInputRef.current.value = ''
    }
  }

  const handleVideoInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      handleVideoFile(e.target.files[0])
    }
  }

  const handleVideoDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    setVideoDragging(false)
    if (e.dataTransfer?.files && e.dataTransfer.files[0]) {
      handleVideoFile(e.dataTransfer.files[0])
    }
  }

  const handleVideoDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    setVideoDragging(true)
  }

  const handleVideoDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    setVideoDragging(false)
  }

  const handleRemoveVideo = () => {
    setVideo(null)
    setVideoThumbnail(null)
    setVideoDuration(undefined)
    setVideoMeta(null)
    setVideoError(null)
    if (videoInputRef.current) videoInputRef.current.value = ''
  }

  const handleSubmit = async (submitForReview: boolean) => {
    setFormError(null)

    if (!name.trim()) {
      setFormError('Veuillez renseigner le nom du produit.')
      return
    }

    if (!category) {
      setFormError('Veuillez sélectionner une catégorie.')
      return
    }

    if (!numNetPrice || numNetPrice <= 0) {
      setFormError('Veuillez renseigner votre prix net vendeur valide supérieur à 0 DA.')
      return
    }

    if (images.length === 0) {
      setFormError('Veuillez ajouter au moins une photo pour ce produit depuis votre ordinateur.')
      return
    }

    setIsSubmitting(true)
    try {
      const payload: any = {
        name: name.trim(),
        description: description.trim(),
        category,
        subcategory: subcategory.trim() || undefined,
        brand: brand.trim() || storeName,
        price: finalClientPrice || numNetPrice,
        compareAtPrice: numCompare > 0 ? numCompare : undefined,
        costPrice: numCost > 0 ? numCost : undefined,
        stock: Number(stock) >= 0 ? Number(stock) : 0,
        lowStockAlert: Number(lowStockAlert) || 5,
        sku: sku.trim(),
        barcode: barcode.trim() || undefined,
        weightKg: Number(weightKg) || 0.5,
        images,
        mainImage: images[0],
        video: video || undefined,
        videoThumbnail: videoThumbnail || undefined,
        videoDuration: videoDuration || undefined,
        submitForReview,
      }
      payload.sellerNetPrice = numNetPrice
      payload.commissionAmountDa = commissionAmount

      await onSave(payload, isEditing)
    } catch (err: any) {
      setFormError(err?.message || 'Une erreur est survenue lors de l’enregistrement.')
      setIsSubmitting(false)
    }
  }

  return (
    <div className="w-full space-y-6 pb-20">
      {/* ----------------------------------------------------------- */}
      {/* 1. Header Navigation & Breadcrumb                           */}
      {/* ----------------------------------------------------------- */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#DCE8E3] pb-4">
        <div>
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#006B55] hover:text-[#005544] transition mb-2 cursor-pointer"
          >
            <ArrowLeft size={14} />
            <span>Retour au catalogue des produits</span>
          </button>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#102A2A] font-display tracking-tight">
              {isEditing ? `Modifier : ${initialProduct?.name}` : 'Ajouter un nouveau produit'}
            </h1>
            {isEditing && (
              <span
                className={`text-[10px] font-extrabold px-2.5 py-1 rounded-full uppercase tracking-wider ${
                  initialProduct?.status === 'APPROVED'
                    ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                    : initialProduct?.status === 'PENDING_REVIEW'
                    ? 'bg-amber-50 text-amber-800 border border-amber-200'
                    : initialProduct?.status === 'REJECTED'
                    ? 'bg-red-50 text-red-800 border border-red-200'
                    : 'bg-gray-100 text-gray-700'
                }`}
              >
                {initialProduct?.status === 'APPROVED'
                  ? 'En ligne'
                  : initialProduct?.status === 'PENDING_REVIEW'
                  ? 'En cours de validation'
                  : initialProduct?.status === 'REJECTED'
                  ? 'Refusé par l’admin'
                  : 'Brouillon'}
              </span>
            )}
          </div>
          <p className="mt-1 text-xs text-[#60716F]">
            Renseignez les détails précis de votre article. Chaque soumission est examinée par notre équipe de modération.
          </p>
        </div>

        {/* Quick Top Actions */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 rounded-xl border border-[#DCE8E3] bg-white text-xs font-bold text-[#60716F] hover:bg-[#F4FAF7] transition cursor-pointer"
          >
            Annuler
          </button>
          <button
            type="button"
            onClick={() => handleSubmit(false)}
            disabled={isSubmitting}
            className="px-4 py-2 rounded-xl border border-[#BBDDD4] bg-[#E7F2EF] text-xs font-bold text-[#006B55] hover:bg-[#d5eae4] transition cursor-pointer disabled:opacity-50"
          >
            Enregistrer brouillon
          </button>
          <button
            type="button"
            onClick={() => handleSubmit(true)}
            disabled={isSubmitting}
            className="px-4 py-2 rounded-xl bg-[#006B55] text-xs font-bold text-white hover:bg-[#005544] transition shadow-xs cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
          >
            <ShieldCheck size={14} />
            <span>Soumettre pour validation</span>
          </button>
        </div>
      </div>

      {/* Error alert */}
      {formError && (
        <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-800 text-xs font-semibold flex items-center gap-2.5">
          <AlertCircle size={16} className="shrink-0 text-red-600" />
          <span>{formError}</span>
        </div>
      )}

      {/* Rejection Notice if product was previously rejected */}
      {initialProduct?.status === 'REJECTED' && (
        <div className="p-4 sm:p-5 rounded-2xl bg-red-50 border border-red-200 text-red-900 space-y-2">
          <div className="flex items-center gap-2 font-bold text-sm">
            <AlertTriangle size={17} className="text-red-600 shrink-0" />
            <span>Motif de refus par la modération Dzora :</span>
          </div>
          <p className="text-xs text-red-800 pl-6 leading-relaxed">
            « {initialProduct.rejectionReason || 'Non-conformité aux exigences de qualité de la marketplace Dzora.'} »
          </p>
          <p className="text-[11px] text-red-700 pl-6 font-medium">
            → Corrigez les points signalés ci-dessous, puis cliquez sur <strong>« Soumettre pour validation »</strong> pour réexamen prioritaire.
          </p>
        </div>
      )}

      {/* Verification Notice Banner */}
      <div className="rounded-2xl border border-[#CCE2DB] bg-gradient-to-r from-[#F0F8F5] to-[#E7F2EF] p-4 flex items-start gap-3">
        <div className="p-2 rounded-xl bg-[#006B55] text-white shrink-0 mt-0.5">
          <Clock size={16} />
        </div>
        <div className="text-xs">
          <p className="font-bold text-[#102A2A]">
            Contrôle qualité & Vérification administrative
          </p>
          <p className="text-[#4A5D58] mt-0.5 leading-relaxed">
            Pour garantir la confiance des acheteurs en Algérie, chaque nouvel article soumis passe par l'équipe de modération Dzora.
            Délai moyen de vérification : <strong>2 à 12 heures ouvrées</strong>.
          </p>
        </div>
      </div>

      {/* ----------------------------------------------------------- */}
      {/* 2. Main Form Grid (2 Columns on Desktop)                    */}
      {/* ----------------------------------------------------------- */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column : General Info + Media Gallery (8 cols) */}
        <div className="lg:col-span-8 space-y-6">
          {/* Card 1: Identité du Produit */}
          <div className="bg-white rounded-2xl border border-[#DCE8E3] p-5 sm:p-6 shadow-[0_2px_10px_rgba(16,42,42,0.02)] space-y-4">
            <div className="flex items-center gap-2.5 pb-3 border-b border-[#E8F0ED]">
              <div className="p-2 rounded-xl bg-[#E7F2EF] text-[#006B55]">
                <Package size={16} />
              </div>
              <h3 className="font-bold text-sm text-[#102A2A] font-display">
                Informations Principales
              </h3>
            </div>

            <div className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-[#102A2A] mb-1.5">
                  Nom officiel du produit <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ex : Smartphone Samsung Galaxy A15 128 Go 4G"
                  className="w-full h-10 px-3.5 rounded-xl border border-[#DCE8E3] bg-[#F7FAF9] font-medium text-[#102A2A] placeholder:text-[#889B95] outline-none focus:border-[#006B55] focus:bg-white focus:ring-2 focus:ring-[#006B55]/15 transition"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-[#102A2A] mb-1.5">
                    Catégorie <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={category}
                    onChange={(e) => handleCategoryChange(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl border border-[#DCE8E3] bg-[#F7FAF9] font-medium text-[#102A2A] outline-none focus:border-[#006B55] focus:bg-white transition cursor-pointer"
                  >
                    <option value="">Sélectionner une catégorie</option>
                    {CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-[#102A2A] mb-1.5">
                    Sous-catégorie
                  </label>
                  <select
                    value={subcategory}
                    onChange={(e) => setSubcategory(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl border border-[#DCE8E3] bg-[#F7FAF9] font-medium text-[#102A2A] outline-none focus:border-[#006B55] focus:bg-white transition cursor-pointer"
                  >
                    <option value="">Sélectionner une sous-catégorie</option>
                    {availableSubcategories.map((sub) => (
                      <option key={sub.slug || sub.name} value={sub.name}>
                        {sub.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-[#102A2A] mb-1.5">
                    Marque / Fabricant
                  </label>
                  <input
                    type="text"
                    value={brand}
                    onChange={(e) => setBrand(e.target.value)}
                    placeholder="Ex : Samsung"
                    className="w-full h-10 px-3.5 rounded-xl border border-[#DCE8E3] bg-[#F7FAF9] font-medium text-[#102A2A] outline-none focus:border-[#006B55] focus:bg-white transition"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-[#102A2A] mb-1.5">
                  Description détaillée & Fiche technique
                </label>
                <textarea
                  rows={5}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Décrivez les atouts majeurs, caractéristiques techniques, garantie et accessoires inclus dans le coffret…"
                  className="w-full p-3.5 rounded-xl border border-[#DCE8E3] bg-[#F7FAF9] font-medium text-[#102A2A] placeholder:text-[#889B95] outline-none focus:border-[#006B55] focus:bg-white focus:ring-2 focus:ring-[#006B55]/15 transition leading-relaxed"
                />
              </div>
            </div>
          </div>

          {/* Card 2: Galerie Photos & Médias */}
          <div className="bg-white rounded-2xl border border-[#DCE8E3] p-5 sm:p-6 shadow-[0_2px_10px_rgba(16,42,42,0.02)] space-y-6">
            <div className="flex items-center justify-between pb-3 border-b border-[#E8F0ED]">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-[#E7F2EF] text-[#006B55]">
                  <Layers size={16} />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-[#102A2A] font-display">
                    Galerie Photos (10 max) & Vidéo Produit (1 max)
                  </h3>
                  <p className="text-[11px] text-[#60716F]">
                    La première photo sera la couverture principale. La vidéo permet de présenter le produit en situation réelle.
                  </p>
                </div>
              </div>
            </div>

            {/* ----------------------------------------------------------- */}
            {/* SECTION A: PHOTOS DU PRODUIT (MAX 10)                       */}
            {/* ----------------------------------------------------------- */}
            <div className="space-y-3.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold text-[#102A2A] uppercase tracking-wider flex items-center gap-1.5">
                  <ImageIcon size={14} className="text-[#006B55]" />
                  <span>Photos du Produit</span>
                </span>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[10.5px] font-bold border ${
                    images.length >= MAX_IMAGES
                      ? 'bg-amber-50 text-amber-800 border-amber-200'
                      : images.length > 0
                      ? 'bg-[#E7F2EF] text-[#006B55] border-[#BBDDD4]'
                      : 'bg-gray-100 text-[#71827D] border-gray-200'
                  }`}
                >
                  {images.length} / {MAX_IMAGES} {images.length >= MAX_IMAGES ? '(Max atteint)' : ''}
                </span>
              </div>

              {/* Upload & Drag/Drop Dropzone for Photos */}
              {images.length < MAX_IMAGES ? (
                <div
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                  className={`border-2 border-dashed rounded-2xl p-6 sm:p-7 text-center cursor-pointer transition flex flex-col items-center justify-center gap-2.5 ${
                    isDragging
                      ? 'border-[#006B55] bg-[#E7F2EF]/70 ring-2 ring-[#006B55]/30'
                      : 'border-[#CCE2DB] bg-[#F7FAF9] hover:bg-[#F0F8F5] hover:border-[#006B55]'
                  }`}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleFileInputChange}
                    className="hidden"
                  />
                  <div className="p-3.5 rounded-full bg-[#E7F2EF] text-[#006B55] shadow-xs">
                    {isCompressing ? (
                      <Clock className="animate-spin text-[#006B55]" size={24} />
                    ) : (
                      <Upload size={24} />
                    )}
                  </div>
                  <div className="space-y-1">
                    <p className="text-xs font-bold text-[#102A2A]">
                      {isCompressing
                        ? 'Optimisation et compression des images en cours...'
                        : `Cliquez pour sélectionner des photos depuis votre ordinateur ou glissez-déposez ici (${MAX_IMAGES - images.length} restante${MAX_IMAGES - images.length > 1 ? 's' : ''})`}
                    </p>
                    <p className="text-[11px] text-[#71827D]">
                      Formats acceptés : JPG, PNG, WEBP · Limite : 10 photos max · Compression automatique haute qualité
                    </p>
                  </div>
                </div>
              ) : (
                <div className="p-3.5 rounded-xl bg-[#E7F2EF] border border-[#BBDDD4] text-[#006B55] flex items-center justify-between text-xs font-bold">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 size={16} />
                    <span>Limite maximale de 10 photos atteinte pour ce produit.</span>
                  </div>
                  <span className="text-[11px] text-[#60716F] font-normal">
                    Supprimez une photo existante pour en ajouter une nouvelle.
                  </span>
                </div>
              )}

              {/* Photos Grid */}
              {images.length > 0 && (
                <div className="space-y-2.5 pt-1">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-[#4A5D58]">
                      Photos sélectionnées ({images.length} / {MAX_IMAGES}) :
                    </span>
                    {images.length < MAX_IMAGES && (
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="text-[11px] font-bold text-[#006B55] hover:underline cursor-pointer flex items-center gap-1"
                      >
                        <Plus size={13} />
                        <span>Ajouter d'autres photos ({MAX_IMAGES - images.length} dispo)</span>
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-3">
                    {images.map((url, idx) => (
                      <div
                        key={idx}
                        className={`group relative aspect-square rounded-2xl overflow-hidden border transition bg-[#F7FAF9] ${
                          idx === 0
                            ? 'border-[#006B55] ring-2 ring-[#006B55]/20 shadow-sm'
                            : 'border-[#DCE8E3] hover:border-[#BBDDD4]'
                        }`}
                      >
                        {url && url.trim() ? (
                          <Image
                            src={url.trim()}
                            alt={`Photo produit ${idx + 1}`}
                            fill
                            unoptimized
                            sizes="200px"
                            className="object-cover transition group-hover:scale-105"
                          />
                        ) : (
                          <div className="grid h-full w-full place-items-center bg-[#E7F2EF] text-[#006B55]">
                            <Package size={20} />
                          </div>
                        )}

                        {/* Main cover badge */}
                        {idx === 0 ? (
                          <span className="absolute top-2 left-2 rounded-md bg-[#006B55] px-2 py-0.5 text-[9px] font-black uppercase tracking-wider text-white shadow-xs">
                            Couverture
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation()
                              handleSetMainCover(idx)
                            }}
                            className="absolute top-2 left-2 rounded-md bg-white/95 backdrop-blur-xs px-2 py-0.5 text-[9px] font-bold text-[#102A2A] opacity-0 group-hover:opacity-100 transition hover:bg-white shadow-xs cursor-pointer"
                          >
                            Définir principale
                          </button>
                        )}

                        {/* Delete button */}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation()
                            handleRemoveImage(idx)
                          }}
                          className="absolute top-2 right-2 p-1.5 rounded-lg bg-red-600/90 text-white opacity-0 group-hover:opacity-100 transition hover:bg-red-700 shadow-xs cursor-pointer"
                          title="Supprimer la photo"
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* ----------------------------------------------------------- */}
            {/* SECTION B: VIDÉO DU PRODUIT (MAX 1, COMPRESSÉE)             */}
            {/* ----------------------------------------------------------- */}
            <div className="pt-5 border-t border-[#E8F0ED] space-y-3.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold text-[#102A2A] uppercase tracking-wider flex items-center gap-1.5">
                  <Video size={14} className="text-[#006B55]" />
                  <span>Vidéo de Démonstration (Optionnelle · 1 max)</span>
                </span>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[10.5px] font-bold border ${
                    video
                      ? 'bg-[#E7F2EF] text-[#006B55] border-[#BBDDD4]'
                      : 'bg-gray-100 text-[#71827D] border-gray-200'
                  }`}
                >
                  {video ? '1 / 1 (Définie)' : '0 / 1'}
                </span>
              </div>

              {videoError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold flex items-center gap-2">
                  <AlertCircle size={15} className="shrink-0" />
                  <span>{videoError}</span>
                </div>
              )}

              {/* State 1: Compressing */}
              {isVideoCompressing ? (
                <div className="p-6 rounded-2xl bg-[#F9FCFA] border border-[#BBDDD4] text-center space-y-3">
                  <div className="w-12 h-12 mx-auto rounded-full bg-[#E7F2EF] text-[#006B55] flex items-center justify-center shadow-xs">
                    <Clock size={24} className="animate-spin" />
                  </div>
                  <div>
                    <p className="text-xs font-extrabold text-[#102A2A]">
                      Optimisation et compression de la vidéo en cours ({videoProgress} %)
                    </p>
                    <p className="text-[11px] text-[#60716F] mt-0.5">
                      Downscaling 720p, encodage du débit et capture automatique de la miniature…
                    </p>
                  </div>
                  <div className="max-w-md mx-auto w-full bg-[#E5EEEB] h-2.5 rounded-full overflow-hidden shadow-inner">
                    <div
                      className="bg-[#006B55] h-full transition-all duration-300 rounded-full"
                      style={{ width: `${Math.max(5, videoProgress)}%` }}
                    />
                  </div>
                </div>
              ) : video ? (
                /* State 2: Video ready with interactive player */
                <div className="p-4 rounded-2xl border border-[#DCE8E3] bg-[#F9FCFA] space-y-3">
                  <div className="relative rounded-xl overflow-hidden bg-black max-h-[320px] flex items-center justify-center">
                    <video
                      controls
                      playsInline
                      preload="metadata"
                      poster={videoThumbnail || undefined}
                      src={video}
                      className="w-full max-h-[320px] rounded-xl object-contain"
                    />
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-1 text-xs">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10.5px] font-bold bg-[#E7F2EF] text-[#006B55] border border-[#BBDDD4]">
                        <CheckCircle2 size={13} />
                        <span>Vidéo compressée prête</span>
                      </span>
                      {videoMeta?.compressedSize ? (
                        <span className="text-[11px] font-bold text-[#60716F]">
                          Taille : {formatBytes(videoMeta.compressedSize)}
                          {videoMeta.reductionPercent ? ` (-${videoMeta.reductionPercent}%)` : ''}
                        </span>
                      ) : null}
                      {videoDuration ? (
                        <span className="text-[11px] font-bold text-[#60716F]">
                          · Durée : {Math.round(videoDuration)}s
                        </span>
                      ) : null}
                    </div>

                    <div className="flex items-center gap-2">
                      <input
                        ref={videoInputRef}
                        type="file"
                        accept="video/mp4,video/webm,video/quicktime,video/ogg,video/m4v"
                        onChange={handleVideoInputChange}
                        className="hidden"
                      />
                      <button
                        type="button"
                        onClick={() => videoInputRef.current?.click()}
                        className="px-2.5 py-1 rounded-lg border border-[#DCE8E3] bg-white text-[#102A2A] hover:bg-gray-50 text-[11px] font-bold transition cursor-pointer"
                      >
                        Remplacer
                      </button>
                      <button
                        type="button"
                        onClick={handleRemoveVideo}
                        className="px-2.5 py-1 rounded-lg bg-red-50 text-red-600 hover:bg-red-100 text-[11px] font-bold transition cursor-pointer flex items-center gap-1"
                      >
                        <Trash2 size={12} />
                        <span>Supprimer</span>
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                /* State 3: Upload dropzone */
                <div
                  onDragOver={handleVideoDragOver}
                  onDragLeave={handleVideoDragLeave}
                  onDrop={handleVideoDrop}
                  onClick={() => videoInputRef.current?.click()}
                  className={`border-2 border-dashed rounded-2xl p-6 sm:p-7 text-center cursor-pointer transition flex flex-col items-center justify-center gap-2.5 ${
                    videoDragging
                      ? 'border-[#006B55] bg-[#E7F2EF]/70 ring-2 ring-[#006B55]/30'
                      : 'border-[#CCE2DB] bg-[#F7FAF9] hover:bg-[#F0F8F5] hover:border-[#006B55]'
                  }`}
                >
                  <input
                    ref={videoInputRef}
                    type="file"
                    accept="video/mp4,video/webm,video/quicktime,video/ogg,video/m4v"
                    onChange={handleVideoInputChange}
                    className="hidden"
                  />
                  <div className="p-3.5 rounded-full bg-[#E7F2EF] text-[#006B55] shadow-xs">
                    <Video size={24} />
                  </div>
                  <div className="space-y-1">
                    <p className="text-xs font-bold text-[#102A2A]">
                      Cliquez pour sélectionner une vidéo depuis votre ordinateur ou glissez-déposez ici
                    </p>
                    <p className="text-[11px] text-[#71827D]">
                      Formats acceptés : MP4, WebM, MOV · Durée max conseillée : 60s · Compression automatique fluide 720p
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Column : Pricing, Inventory & Logistics (4 cols) */}
        <div className="lg:col-span-4 space-y-6">
          {/* Card 3: Tarification & Promotions */}
          <div className="bg-white rounded-2xl border border-[#DCE8E3] p-5 sm:p-6 shadow-[0_2px_10px_rgba(16,42,42,0.02)] space-y-4">
            <div className="flex items-center gap-2.5 pb-3 border-b border-[#E8F0ED]">
              <div className="p-2 rounded-xl bg-[#E7F2EF] text-[#006B55]">
                <Tag size={16} />
              </div>
              <h3 className="font-bold text-sm text-[#102A2A] font-display">
                Tarification & Promotions
              </h3>
            </div>

            <div className="space-y-3.5 text-xs">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block font-bold text-[#102A2A]">
                    Votre prix net vendeur <span className="text-red-500">*</span>
                  </label>
                  <span className="text-[10px] text-[#006B55] font-semibold bg-[#E7F2EF] px-2 py-0.5 rounded-full">
                    Ce que vous recevez
                  </span>
                </div>
                <div className="relative">
                  <input
                    type="number"
                    min="1"
                    value={netPrice}
                    onChange={(e) => setNetPrice(e.target.value)}
                    placeholder="3500"
                    className="w-full h-10 pl-3.5 pr-12 rounded-xl border border-[#DCE8E3] bg-[#F7FAF9] font-bold text-base text-[#102A2A] outline-none focus:border-[#006B55] focus:bg-white transition"
                  />
                  <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-extrabold text-[#71827D]">
                    DA
                  </span>
                </div>
                <p className="text-[10px] text-[#60716F] mt-1">
                  Montant exact viré sur votre compte vendeur à chaque vente.
                </p>
              </div>

              {/* Dynamic Commission & Final Client Price Card (ADDITION MODEL) */}
              <div className="rounded-2xl border border-[#CCE2DB] bg-gradient-to-b from-[#F4FAF7] to-[#E9F5F1] p-3.5 space-y-3 shadow-xs">
                <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[#CCE2DB]/80">
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 rounded-lg bg-[#006B55] text-white">
                      <Coins size={14} />
                    </div>
                    <div>
                      <span className="font-bold text-xs text-[#102A2A] block leading-none">
                        Commission Dzora
                      </span>
                      <span className="text-[10px] text-[#4A5D58]">
                        Barème calculé en direct
                      </span>
                    </div>
                  </div>

                  {/* Plan Badge (NON-MODIFIABLE / FORFAIT OFFICIEL) */}
                  <div className="flex items-center gap-1.5 bg-white px-2.5 py-1 rounded-xl border border-[#CCE2DB]" title="Forfait officiel de votre compte vendeur">
                    <span className="text-[10px] text-[#4A5D58] font-bold">Plan :</span>
                    <span className="text-[11px] font-black text-[#006B55] inline-flex items-center gap-1">
                      <ShieldCheck size={12} className="text-[#006B55]" />
                      {sellerPlan === 'TRIAL'
                        ? 'Essai (8%)'
                        : sellerPlan === 'BASIC'
                        ? 'Starter (6%)'
                        : sellerPlan === 'BUSINESS'
                        ? 'Business (2.5%)'
                        : 'Pro (4%)'}
                    </span>
                  </div>
                </div>

                {commissionResult ? (
                  <div className="space-y-2.5">
                    {/* Rate & Commission ADDITION Row */}
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[#4A5D58] font-medium flex items-center gap-1.5">
                        <span>{commissionResult.feeType === 'FIXED' ? 'Montant fixe :' : 'Taux appliqué :'}</span>
                        <span className="font-black text-[#006B55] bg-white border border-[#BBDDD4] px-1.5 py-0.5 rounded text-[11px]">
                          {commissionResult.feeType === 'FIXED'
                            ? `${(commissionResult.fixedFeeDa ?? commissionResult.commissionAmountDa).toLocaleString()} DA`
                            : commissionResult.feeType === 'HYBRID'
                            ? `${commissionResult.ratePercent}% + ${(commissionResult.fixedFeeDa ?? 0).toLocaleString()} DA`
                            : `${commissionResult.ratePercent} %`}
                        </span>
                      </span>
                      {/* Commission AJOUTÉE (vert + DA) */}
                      <span className="font-extrabold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-lg text-xs flex items-center gap-1">
                        <span>+ {commissionResult.commissionAmountDa.toLocaleString()} DA</span>
                        <span className="text-[9px] font-bold text-emerald-600">(ajoutée)</span>
                      </span>
                    </div>

                    {/* Applied Rule Source Badge */}
                    <div className="text-[10px] text-[#4A5D58] bg-white/90 p-2 rounded-xl border border-[#DCE8E3] leading-snug">
                      <span className="font-bold text-[#102A2A]">Règle active : </span>
                      <span className="font-medium">{commissionResult.appliedRuleLabel}</span>
                    </div>

                    {/* Final Client Selling Price Prominent Card */}
                    <div className="p-3.5 rounded-xl bg-white border-2 border-[#006B55] shadow-xs flex items-center justify-between">
                      <div>
                        <span className="text-[10px] font-black uppercase tracking-wider text-[#006B55] block">
                          Prix de Vente Client Final
                        </span>
                        <span className="text-[9px] text-[#71827D]">
                          Affiché aux acheteurs sur Dzora (Net + commission)
                        </span>
                      </div>
                      <div className="text-right">
                        <span className="text-xl font-black text-[#006B55] font-display">
                          {finalClientPrice.toLocaleString()} DA
                        </span>
                      </div>
                    </div>

                    <p className="text-[10px] text-[#4A5D58] bg-[#F4FAF7] p-2 rounded-lg border border-[#DCE8E3] leading-relaxed">
                      💡 Les clients paieront <strong>{finalClientPrice.toLocaleString()} DA</strong> sur le site. Vous recevrez l'intégralité de vos <strong>{numNetPrice.toLocaleString()} DA</strong> nets sans déduction.
                    </p>

                    {/* Optional Gross Margin Estimation */}
                    {netProfit !== null && (
                      <div className="pt-2 border-t border-[#CCE2DB]/80 flex items-center justify-between text-[11px]">
                        <span className="text-[#4A5D58] font-medium">
                          Bénéfice net estimé :
                        </span>
                        <span
                          className={`font-black ${
                            netProfit >= 0 ? 'text-emerald-700' : 'text-red-600'
                          }`}
                        >
                          {netProfit >= 0 ? '+' : ''}
                          {netProfit.toLocaleString()} DA ({marginPercent} % marge)
                        </span>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="text-center py-3 text-[11px] text-[#4A5D58] space-y-1">
                    <Calculator size={18} className="mx-auto text-[#006B55]/70" />
                    <p className="font-medium">
                      Indiquez votre prix net vendeur pour calculer en direct la commission Dzora ajoutée et le prix public final de {category}.
                    </p>
                  </div>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="font-bold text-[#102A2A]">
                    Prix comparatif barré
                  </label>
                  {discountPercent && (
                    <span className="text-[10px] font-extrabold px-1.5 py-0.2 rounded bg-amber-100 text-amber-900">
                      -{discountPercent} %
                    </span>
                  )}
                </div>
                <div className="relative">
                  <input
                    type="number"
                    min="1"
                    value={compareAtPrice}
                    onChange={(e) => setCompareAtPrice(e.target.value)}
                    placeholder="4500"
                    className="w-full h-10 pl-3.5 pr-12 rounded-xl border border-[#DCE8E3] bg-[#F7FAF9] font-medium text-xs text-[#60716F] outline-none focus:border-[#006B55] focus:bg-white transition"
                  />
                  <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-[#71827D]">
                    DA
                  </span>
                </div>
                <p className="text-[10px] text-[#71827D] mt-1">
                  Affiché barré à côté du prix pour indiquer une promotion aux acheteurs.
                </p>
              </div>

              <div>
                <label className="block font-bold text-[#102A2A] mb-1">
                  Coût de revient estimé (confidentiel)
                </label>
                <div className="relative">
                  <input
                    type="number"
                    min="1"
                    value={costPrice}
                    onChange={(e) => setCostPrice(e.target.value)}
                    placeholder="2200"
                    className="w-full h-10 pl-3.5 pr-12 rounded-xl border border-[#DCE8E3] bg-[#F7FAF9] font-medium text-xs text-[#60716F] outline-none focus:border-[#006B55] focus:bg-white transition"
                  />
                  <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-[#71827D]">
                    DA
                  </span>
                </div>
                <p className="text-[10px] text-[#71827D] mt-1">
                  Visible uniquement par vous dans l'onglet Finance & Rentabilité.
                </p>
              </div>
            </div>
          </div>

          {/* Card 4: Inventaire & Stock */}
          <div className="bg-white rounded-2xl border border-[#DCE8E3] p-5 sm:p-6 shadow-[0_2px_10px_rgba(16,42,42,0.02)] space-y-4">
            <div className="flex items-center gap-2.5 pb-3 border-b border-[#E8F0ED]">
              <div className="p-2 rounded-xl bg-[#E7F2EF] text-[#006B55]">
                <Layers size={16} />
              </div>
              <h3 className="font-bold text-sm text-[#102A2A] font-display">
                Inventaire & Réf (SKU)
              </h3>
            </div>

            <div className="space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-[#102A2A] mb-1">
                    Quantité en stock <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={stock}
                    onChange={(e) => setStock(e.target.value)}
                    placeholder="Ex : 20"
                    className="w-full h-10 px-3.5 rounded-xl border border-[#DCE8E3] bg-[#F7FAF9] font-bold text-sm text-[#102A2A] outline-none focus:border-[#006B55] focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block font-bold text-[#102A2A] mb-1">
                    Seuil alerte stock bas
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={lowStockAlert}
                    onChange={(e) => setLowStockAlert(e.target.value)}
                    placeholder="Ex : 5"
                    className="w-full h-10 px-3.5 rounded-xl border border-[#DCE8E3] bg-[#F7FAF9] font-medium text-xs text-[#102A2A] outline-none focus:border-[#006B55] focus:bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-[#102A2A] mb-1">
                  Référence SKU (Code Article)
                </label>
                <input
                  type="text"
                  value={sku}
                  onChange={(e) => setSku(e.target.value)}
                  placeholder="Ex : DZ-PROD-001"
                  className="w-full h-10 px-3.5 rounded-xl border border-[#DCE8E3] bg-[#F7FAF9] font-mono text-xs font-semibold text-[#102A2A] outline-none focus:border-[#006B55] focus:bg-white"
                />
              </div>

              <div>
                <label className="block font-bold text-[#102A2A] mb-1">
                  Code-barres EAN / GTIN
                </label>
                <input
                  type="text"
                  value={barcode}
                  onChange={(e) => setBarcode(e.target.value)}
                  placeholder="613..."
                  className="w-full h-10 px-3.5 rounded-xl border border-[#DCE8E3] bg-[#F7FAF9] font-mono text-xs text-[#102A2A] outline-none focus:border-[#006B55] focus:bg-white"
                />
              </div>

              <div>
                <label className="block font-bold text-[#102A2A] mb-1">
                  Poids estimé (kg)
                </label>
                <input
                  type="number"
                  step="0.05"
                  min="0.05"
                  value={weightKg}
                  onChange={(e) => setWeightKg(e.target.value)}
                  placeholder="Ex : 0.5"
                  className="w-full h-10 px-3.5 rounded-xl border border-[#DCE8E3] bg-[#F7FAF9] font-medium text-xs text-[#102A2A] outline-none focus:border-[#006B55] focus:bg-white"
                />
                <p className="text-[10px] text-[#71827D] mt-1">
                  Requis pour l'estimation automatique du tarif de livraison Yalidine / ZR Express.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ----------------------------------------------------------- */}
      {/* 3. Sticky Bottom Action Bar (Clear & Accessible)            */}
      {/* ----------------------------------------------------------- */}
      <div className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#DCE8E3] p-4 lg:pl-[280px]">
        <div className="w-full flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-[#60716F]">
            <Info size={15} className="text-[#006B55]" />
            <span>
              Les modifications d'articles existants sont soumises à revalidation pour protéger les acheteurs.
            </span>
          </div>

          <div className="flex items-center gap-2.5 w-full sm:w-auto justify-end">
            <button
              type="button"
              onClick={onCancel}
              disabled={isSubmitting}
              className="px-5 py-2.5 rounded-xl border border-[#DCE8E3] bg-white text-xs font-bold text-[#60716F] hover:bg-[#F4FAF7] transition cursor-pointer"
            >
              Annuler
            </button>

            <button
              type="button"
              onClick={() => handleSubmit(false)}
              disabled={isSubmitting}
              className="px-5 py-2.5 rounded-xl border border-[#BBDDD4] bg-[#E7F2EF] text-xs font-bold text-[#006B55] hover:bg-[#d5eae4] transition cursor-pointer disabled:opacity-50"
            >
              Enregistrer en brouillon
            </button>

            <button
              type="button"
              onClick={() => handleSubmit(true)}
              disabled={isSubmitting}
              className="px-6 py-2.5 rounded-xl bg-[#006B55] text-xs font-bold text-white hover:bg-[#005544] transition shadow-md shadow-[#006B55]/20 cursor-pointer flex items-center gap-2 disabled:opacity-50"
            >
              <ShieldCheck size={16} />
              <span>{isEditing ? 'Mettre à jour & Soumettre' : 'Soumettre pour validation admin'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
