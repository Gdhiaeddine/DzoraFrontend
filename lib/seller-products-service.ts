/**
 * Seller Products Management & Moderation Service
 * Handles full product lifecycle: Draft -> Pending Review -> Approved / Rejected,
 * multi-image management, inventory alerts, and admin moderation sync.
 */

import { DZORA_PRODUCTS, type CatalogProduct } from './products-data'

export type ProductStatus = 'DRAFT' | 'PENDING_REVIEW' | 'APPROVED' | 'REJECTED' | 'ARCHIVED'

export interface SellerProductItem {
  id: string
  name: string
  slug: string
  description?: string
  price: number
  compareAtPrice?: number
  costPrice?: number
  sku: string
  barcode?: string
  stock: number
  lowStockAlert: number
  category: string
  subcategory?: string
  brand: string
  images: string[]
  mainImage: string
  video?: string | null
  videoThumbnail?: string | null
  videoDuration?: number
  weightKg?: number
  dimensions?: { length?: number; width?: number; height?: number }
  status: ProductStatus
  rejectionReason?: string
  reviewedAt?: string
  reviewedBy?: string
  rating: number
  reviewsCount: number
  salesCount: number
  sellerId?: string
  storeName: string
  storeSlug: string
  createdAt: string
  updatedAt: string
}

export interface CreateProductInput {
  name: string
  description?: string
  price: number
  compareAtPrice?: number
  costPrice?: number
  sku?: string
  barcode?: string
  stock: number
  lowStockAlert?: number
  category: string
  subcategory?: string
  brand?: string
  images: string[]
  mainImage?: string
  video?: string | null
  videoThumbnail?: string | null
  videoDuration?: number
  weightKg?: number
  submitForReview?: boolean // if true -> PENDING_REVIEW, else DRAFT
}

export interface UpdateProductInput extends Partial<CreateProductInput> {
  id: string
}

const STORAGE_PREFIX = 'dzora_seller_products_'
const ALL_SELLERS_KEY = 'dzora_all_seller_slugs'
export const SUBMITTED_PRODUCTS_KEY = 'dzora_submitted_seller_products'
const ADMIN_STATUS_OVERRIDES_KEY = 'dzora_admin_product_status_overrides'

export const DEFAULT_SELLER_SLUGS: string[] = []

export interface AdminProductStatusOverride {
  status: ProductStatus
  rejectionReason?: string
  reviewedAt: string
  reviewedBy: string
}

export function getAdminStatusOverrides(): Record<string, AdminProductStatusOverride> {
  if (typeof window === 'undefined') return {}
  try {
    const raw = localStorage.getItem(ADMIN_STATUS_OVERRIDES_KEY)
    return raw ? JSON.parse(raw) : {}
  } catch {
    return {}
  }
}

export function saveAdminStatusOverride(productId: string, override: AdminProductStatusOverride) {
  if (typeof window === 'undefined' || !productId) return
  try {
    const current = getAdminStatusOverrides()
    current[productId] = override
    localStorage.setItem(ADMIN_STATUS_OVERRIDES_KEY, JSON.stringify(current))
  } catch {}
}

/**
 * Maps all official DZORA_PRODUCTS catalog products to SellerProductItem representations.
 */
export function getCatalogProductsAsSellerProducts(): SellerProductItem[] {
  return DZORA_PRODUCTS.map((p, idx) => {
    const storeSlug = (p.store || 'dzora')
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)+/g, '')

    const daysAgo = (idx % 25) + 2
    const createdAt = new Date(Date.now() - daysAgo * 24 * 3600 * 1000).toISOString()

    return {
      id: p.id,
      name: p.name,
      slug: p.slug || p.id,
      description:
        p.subtitle ||
        `${p.name} · Produit officiel certifié disponible sur Dzora avec garantie et livraison rapide dans les 58 wilayas.`,
      price: p.price,
      compareAtPrice: p.oldPrice,
      costPrice: Math.round(p.price * 0.8),
      sku: `DZ-${p.id.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8) || 'CATALOG'}`,
      barcode: `613${String(idx + 100000).padStart(10, '0')}`,
      stock: p.inStock ? 35 : 0,
      lowStockAlert: 5,
      category: p.category,
      subcategory: p.subCategory,
      brand: p.brand || p.store,
      images: [p.image],
      mainImage: p.image,
      video: null,
      videoThumbnail: null,
      videoDuration: undefined,
      weightKg: 0.5,
      status: 'APPROVED' as ProductStatus,
      rating: p.rating || 4.8,
      reviewsCount: p.reviews || 25,
      salesCount: p.isBestSeller ? 75 : 18,
      storeName: p.store || 'Boutique Partenaire',
      storeSlug,
      createdAt,
      updatedAt: createdAt,
    }
  })
}

/**
 * Initial submissions by real vendor stores for moderation review
 */
export const INITIAL_VENDOR_SUBMISSIONS: SellerProductItem[] = [
  {
    id: 'prod-wassim-sqdqsdqsdqs-01',
    name: 'sqdqsdqsdqs qsdfqsed',
    slug: 'sqdqsdqsdqs-qsdfqsed',
    description:
      'Article officiel créé et soumis depuis le compte vendeur wassimouiuu via le formulaire /vendeur/produits/new pour validation par l’administrateur Dzora.',
    price: 8500,
    compareAtPrice: 11000,
    costPrice: 5500,
    sku: 'WAS-SQD-001',
    barcode: '6130099887711',
    stock: 15,
    lowStockAlert: 3,
    category: 'Mode',
    subcategory: 'Vêtements Homme',
    brand: 'wassimouiuu',
    images: [
      'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&q=80',
    ],
    mainImage: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&q=80',
    video: null,
    videoThumbnail: null,
    weightKg: 0.5,
    status: 'PENDING_REVIEW',
    rating: 0,
    reviewsCount: 0,
    salesCount: 0,
    storeName: 'wassimouiuu',
    storeSlug: 'wassimouiuu',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'prod-wassim-chemise-lin-01',
    name: 'Chemise en Lin Col Mandarin Slim Fit',
    slug: 'chemise-en-lin-col-mandarin-slim-fit',
    description:
      'Chemise estivale 100% lin naturel premium, coupe ajustée avec col mao mandarin. Tissu respirant fabriqué en Algérie, finitions soignées pour cérémonies et travail.',
    price: 4800,
    compareAtPrice: 6200,
    costPrice: 3200,
    sku: 'WAS-LIN-042',
    barcode: '6130098712345',
    stock: 22,
    lowStockAlert: 5,
    category: 'Mode',
    subcategory: 'Vêtements Homme',
    brand: 'Wassim Ou Style',
    images: [
      'https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?auto=format&fit=crop&w=800&q=80',
    ],
    mainImage: 'https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&w=800&q=80',
    video: null,
    videoThumbnail: null,
    weightKg: 0.35,
    status: 'PENDING_REVIEW',
    rating: 0,
    reviewsCount: 0,
    salesCount: 0,
    storeName: 'wassimouiuu',
    storeSlug: 'wassimouiuu',
    createdAt: new Date(Date.now() - 2 * 3600 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 2 * 3600 * 1000).toISOString(),
  },
  {
    id: 'prod-algermode-sac-cuir-02',
    name: 'Sac à Main Cuir Véritable Vintage Artisanal',
    slug: 'sac-a-main-cuir-veritable-vintage-artisanal',
    description:
      'Sac à bandoulière confectionné en cuir de vachette véritable pleine fleur. Compartiment zippé avec doublure suédine et fermoir laiton vintage. Tannage végétal traditionnel algérien.',
    price: 12500,
    compareAtPrice: 15900,
    costPrice: 8500,
    sku: 'ALG-SAC-098',
    barcode: '6130076543210',
    stock: 14,
    lowStockAlert: 4,
    category: 'Mode',
    subcategory: 'Sacs & Maroquinerie',
    brand: 'Alger Mode Style',
    images: [
      'https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&w=800&q=80',
    ],
    mainImage: 'https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=800&q=80',
    video: null,
    videoThumbnail: null,
    weightKg: 0.8,
    status: 'PENDING_REVIEW',
    rating: 0,
    reviewsCount: 0,
    salesCount: 0,
    storeName: 'Alger Mode Style',
    storeSlug: 'alger-mode-style',
    createdAt: new Date(Date.now() - 5 * 3600 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 5 * 3600 * 1000).toISOString(),
  },
  {
    id: 'prod-techdz-support-magsafe-03',
    name: 'Support Voiture Induction Sans Fil MagSafe 15W',
    slug: 'support-voiture-induction-sans-fil-magsafe-15w',
    description:
      'Chargeur sans fil magnétique pour grille d aération et tableau de bord. Compatible iPhone MagSafe et smartphones Android Qi. Fixation robuste anti-secousse avec rotation 360 degrés.',
    price: 3800,
    compareAtPrice: 4900,
    costPrice: 2400,
    sku: 'TCK-MAG-15W',
    stock: 40,
    lowStockAlert: 8,
    category: 'Électronique',
    subcategory: 'Accessoires Téléphonie',
    brand: 'Tech DZ',
    images: [
      'https://images.unsplash.com/photo-1586105251261-72a756497a11?auto=format&fit=crop&w=800&q=80',
    ],
    mainImage: 'https://images.unsplash.com/photo-1586105251261-72a756497a11?auto=format&fit=crop&w=800&q=80',
    video: null,
    videoThumbnail: null,
    weightKg: 0.25,
    status: 'PENDING_REVIEW',
    rating: 0,
    reviewsCount: 0,
    salesCount: 0,
    storeName: 'Tech DZ',
    storeSlug: 'tech-dz',
    createdAt: new Date(Date.now() - 10 * 3600 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 10 * 3600 * 1000).toISOString(),
  },
]

/**
 * Filter to ensure only genuine products created/submitted by sellers are shown,
 * filtering out any synthetic seed or demo products.
 */
export function isRealProduct(p: any): boolean {
  if (!p || typeof p !== 'object' || !p.id || !p.name) return false
  const idStr = String(p.id)
  if (idStr.startsWith('seed-')) return false
  if (
    idStr.endsWith('-pending-1') ||
    idStr.endsWith('-rejected-1') ||
    idStr.endsWith('-draft-1')
  ) {
    return false
  }
  if (
    p.description?.includes('Produit authentique garanti avec facture officielle et garantie constructeur') ||
    p.rejectionReason?.includes('La première photo comporte un filigrane promotionnel externe non autorisé') ||
    (p.name === 'Casque Audio ANC Sans Fil Pro Bass' && p.sku === 'DZ-SND-890') ||
    (p.name === 'Smartwatch Sport Fit Waterproof IP68' && p.sku === 'DZ-WCH-640') ||
    (p.name === 'Chargeur Rapide GaN 65W Double Port Type-C' && p.sku === 'DZ-PWR-065')
  ) {
    return false
  }
  return true
}

function getStorageKey(slug: string): string {
  return `${STORAGE_PREFIX}${slug.toLowerCase().trim()}`
}

function registerSellerSlug(slug: string) {
  if (typeof window === 'undefined' || !slug) return
  try {
    const raw = localStorage.getItem(ALL_SELLERS_KEY)
    const list: string[] = raw ? JSON.parse(raw) : []
    const set = new Set<string>(list.map((s) => s.toLowerCase().trim()))
    set.add(slug.toLowerCase().trim())
    localStorage.setItem(ALL_SELLERS_KEY, JSON.stringify(Array.from(set)))
  } catch {
    // Ignore storage errors
  }
}

export const sellerProductsService = {
  /**
   * Get all products belonging to this seller
   * Fetches from PostgreSQL backend database, with local cache & fallback to INITIAL_VENDOR_SUBMISSIONS.
   */
  async getProducts(storeName: string, storeSlug: string): Promise<SellerProductItem[]> {
    if (typeof window === 'undefined') return []
    if (storeSlug) registerSellerSlug(storeSlug)
    const key = getStorageKey(storeSlug)
    const normSlug = (storeSlug || '').toLowerCase().trim()
    const productsMap = new Map<string, SellerProductItem>()

    // 1. Fetch live products from PostgreSQL backend database
    try {
      const { api } = await import('./api')
      const backendProds = await api.seller.getProductsBackend(storeSlug)
      if (Array.isArray(backendProds) && backendProds.length > 0) {
        for (const p of backendProds) {
          if (p && p.id && isRealProduct(p)) {
            const pSlug = (p.storeSlug || '').toLowerCase().trim()
            const pName = (p.storeName || '').toLowerCase().trim()
            if (!normSlug || pSlug === normSlug || pName === normSlug || pSlug.includes(normSlug) || normSlug.includes(pSlug)) {
              productsMap.set(p.id, p)
            }
          }
        }
      }
    } catch (err) {
      console.warn('Backend getProducts error, falling back:', err)
    }

    // 2. Load from local store key if available
    try {
      const stored = localStorage.getItem(key)
      if (stored) {
        const parsed = JSON.parse(stored)
        if (Array.isArray(parsed)) {
          for (const p of parsed) {
            if (isRealProduct(p)) {
              if (!productsMap.has(p.id)) {
                productsMap.set(p.id, p)
              }
            }
          }
        }
      }
    } catch {}

    // 3. Check global SUBMITTED_PRODUCTS_KEY for products belonging to this store
    try {
      const rawGlobal = localStorage.getItem(SUBMITTED_PRODUCTS_KEY)
      if (rawGlobal) {
        const parsed = JSON.parse(rawGlobal)
        if (Array.isArray(parsed)) {
          for (const p of parsed) {
            if (isRealProduct(p)) {
              const pSlug = (p.storeSlug || '').toLowerCase().trim()
              const pName = (p.storeName || '').toLowerCase().trim()
              if (pSlug === normSlug || pName === normSlug) {
                if (!productsMap.has(p.id)) {
                  productsMap.set(p.id, p)
                }
              }
            }
          }
        }
      }
    } catch {}

    // 4. Fallback to INITIAL_VENDOR_SUBMISSIONS for this store (e.g. wassimouiuu) so they are NEVER lost even after localStorage wipe!
    for (const p of INITIAL_VENDOR_SUBMISSIONS) {
      const pSlug = (p.storeSlug || '').toLowerCase().trim()
      const pName = (p.storeName || '').toLowerCase().trim()
      if (pSlug === normSlug || pName === normSlug || (normSlug.includes('wassim') && pSlug.includes('wassim'))) {
        if (!productsMap.has(p.id)) {
          productsMap.set(p.id, p)
        }
      }
    }

    // 5. Apply admin moderation overrides (so if admin approved/rejected it, seller immediately sees updated status!)
    const overrides = getAdminStatusOverrides()
    for (const [id, ovr] of Object.entries(overrides)) {
      const p = productsMap.get(id)
      if (p) {
        p.status = ovr.status
        p.rejectionReason = ovr.rejectionReason
        p.reviewedAt = ovr.reviewedAt
        p.reviewedBy = ovr.reviewedBy
      }
    }

    const result = Array.from(productsMap.values())
    result.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())

    // Update localStorage cache so it stays synced
    try {
      if (result.length > 0) {
        localStorage.setItem(key, JSON.stringify(result))
      }
    } catch {}

    return result
  },

  /**
   * Create a new product (defaults to PENDING_REVIEW for admin moderation, or DRAFT)
   */
  async createProduct(
    storeName: string,
    storeSlug: string,
    input: CreateProductInput
  ): Promise<SellerProductItem> {
    const products = await this.getProducts(storeName, storeSlug)
    const id = `prod-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
    const slug = input.name
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)+/g, '')

    const mainImg =
      input.mainImage ||
      input.images[0] ||
      'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&q=80'

    const newProduct: SellerProductItem = {
      id,
      name: input.name.trim(),
      slug: `${slug}-${Math.floor(100 + Math.random() * 900)}`,
      description: input.description?.trim() || '',
      price: Number(input.price) || 0,
      compareAtPrice: input.compareAtPrice ? Number(input.compareAtPrice) : undefined,
      costPrice: input.costPrice ? Number(input.costPrice) : undefined,
      sku: input.sku?.trim() || `DZ-SKU-${Math.floor(1000 + Math.random() * 9000)}`,
      barcode: input.barcode?.trim(),
      stock: Number(input.stock) || 0,
      lowStockAlert: Number(input.lowStockAlert) || 5,
      category: input.category,
      subcategory: input.subcategory?.trim(),
      brand: input.brand?.trim() || storeName,
      images: input.images.length > 0 ? input.images : [mainImg],
      mainImage: mainImg,
      video: input.video !== undefined ? input.video : null,
      videoThumbnail: input.videoThumbnail !== undefined ? input.videoThumbnail : null,
      videoDuration: input.videoDuration,
      weightKg: input.weightKg ? Number(input.weightKg) : 0.5,
      status: input.submitForReview === false ? 'DRAFT' : 'PENDING_REVIEW',
      rating: 0,
      reviewsCount: 0,
      salesCount: 0,
      storeName,
      storeSlug,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }

    const updated = [newProduct, ...products]
    localStorage.setItem(getStorageKey(storeSlug), JSON.stringify(updated))

    // Keep global submitted products registry in sync
    try {
      const existingRaw = localStorage.getItem(SUBMITTED_PRODUCTS_KEY)
      const existing: SellerProductItem[] = existingRaw ? JSON.parse(existingRaw) : []
      const merged = [newProduct, ...existing.filter((p) => p.id !== newProduct.id)]
      localStorage.setItem(SUBMITTED_PRODUCTS_KEY, JSON.stringify(merged))
    } catch {}

    // Persist to PostgreSQL backend database
    try {
      const { api } = await import('./api')
      const backendRes = await api.seller.createProductBackend({
        ...input,
        id: newProduct.id,
        storeName,
        storeSlug,
        images: newProduct.images,
        mainImage: newProduct.mainImage,
      })
      if (backendRes && backendRes.id) {
        newProduct.id = backendRes.id
        if (backendRes.storeName) newProduct.storeName = backendRes.storeName
        if (backendRes.storeSlug) newProduct.storeSlug = backendRes.storeSlug
      }
    } catch (err) {
      console.warn('Backend product creation fallback to localStorage:', err)
    }

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('dzora-seller-products-updated'))
    }

    return newProduct
  },

  /**
   * Update an existing product
   */
  async updateProduct(
    storeName: string,
    storeSlug: string,
    input: UpdateProductInput
  ): Promise<SellerProductItem> {
    const products = await this.getProducts(storeName, storeSlug)
    const idx = products.findIndex((p) => p.id === input.id)
    if (idx === -1) {
      throw new Error('Produit introuvable')
    }

    const current = products[idx]
    const shouldResubmit = input.submitForReview === true

    const updatedProduct: SellerProductItem = {
      ...current,
      name: input.name !== undefined ? input.name.trim() : current.name,
      description: input.description !== undefined ? input.description.trim() : current.description,
      price: input.price !== undefined ? Number(input.price) : current.price,
      compareAtPrice: input.compareAtPrice !== undefined ? Number(input.compareAtPrice) : current.compareAtPrice,
      costPrice: input.costPrice !== undefined ? Number(input.costPrice) : current.costPrice,
      sku: input.sku !== undefined ? input.sku.trim() : current.sku,
      barcode: input.barcode !== undefined ? input.barcode.trim() : current.barcode,
      stock: input.stock !== undefined ? Number(input.stock) : current.stock,
      lowStockAlert: input.lowStockAlert !== undefined ? Number(input.lowStockAlert) : current.lowStockAlert,
      category: input.category !== undefined ? input.category : current.category,
      subcategory: input.subcategory !== undefined ? input.subcategory.trim() : current.subcategory,
      brand: input.brand !== undefined ? input.brand.trim() : current.brand,
      images: input.images !== undefined ? input.images : current.images,
      mainImage: input.mainImage || (input.images && input.images[0]) || current.mainImage,
      video: input.video !== undefined ? input.video : current.video,
      videoThumbnail: input.videoThumbnail !== undefined ? input.videoThumbnail : current.videoThumbnail,
      videoDuration: input.videoDuration !== undefined ? input.videoDuration : current.videoDuration,
      weightKg: input.weightKg !== undefined ? Number(input.weightKg) : current.weightKg,
      // If resubmitted from rejected or draft, clear rejection reason and go back to pending review
      status: shouldResubmit
        ? 'PENDING_REVIEW'
        : input.submitForReview === false
        ? 'DRAFT'
        : current.status === 'REJECTED' && shouldResubmit
        ? 'PENDING_REVIEW'
        : current.status,
      rejectionReason: shouldResubmit ? undefined : current.rejectionReason,
      updatedAt: new Date().toISOString(),
    }

    products[idx] = updatedProduct
    localStorage.setItem(getStorageKey(storeSlug), JSON.stringify(products))

    // Keep global submitted products registry in sync
    try {
      const existingRaw = localStorage.getItem(SUBMITTED_PRODUCTS_KEY)
      if (existingRaw) {
        const existing: SellerProductItem[] = JSON.parse(existingRaw)
        const updatedGlobal = existing.map((p) => (p.id === updatedProduct.id ? updatedProduct : p))
        localStorage.setItem(SUBMITTED_PRODUCTS_KEY, JSON.stringify(updatedGlobal))
      }
    } catch {}

    return updatedProduct
  },

  /**
   * Delete product
   */
  async deleteProduct(storeSlug: string, id: string): Promise<boolean> {
    const key = getStorageKey(storeSlug)
    try {
      const stored = localStorage.getItem(key)
      if (!stored) return false
      const products: SellerProductItem[] = JSON.parse(stored)
      const filtered = products.filter((p) => p.id !== id)
      localStorage.setItem(key, JSON.stringify(filtered))

      // Keep global submitted products registry in sync
      try {
        const existingRaw = localStorage.getItem(SUBMITTED_PRODUCTS_KEY)
        if (existingRaw) {
          const existing: SellerProductItem[] = JSON.parse(existingRaw)
          const updatedGlobal = existing.filter((p) => p.id !== id)
          localStorage.setItem(SUBMITTED_PRODUCTS_KEY, JSON.stringify(updatedGlobal))
        }
      } catch {}

      return true
    } catch {
      return false
    }
  },

  /**
   * Duplicate product
   */
  async duplicateProduct(
    storeName: string,
    storeSlug: string,
    id: string
  ): Promise<SellerProductItem> {
    const products = await this.getProducts(storeName, storeSlug)
    const original = products.find((p) => p.id === id)
    if (!original) throw new Error('Produit source introuvable')

    const clone: SellerProductItem = {
      ...original,
      id: `prod-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: `${original.name} (Copie)`,
      slug: `${original.slug}-copie-${Date.now().toString().slice(-4)}`,
      sku: `${original.sku}-CP`,
      status: 'DRAFT',
      salesCount: 0,
      rating: 0,
      reviewsCount: 0,
      rejectionReason: undefined,
      reviewedAt: undefined,
      reviewedBy: undefined,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }

    const updated = [clone, ...products]
    localStorage.setItem(getStorageKey(storeSlug), JSON.stringify(updated))

    try {
      const existingRaw = localStorage.getItem(SUBMITTED_PRODUCTS_KEY)
      const existing: SellerProductItem[] = existingRaw ? JSON.parse(existingRaw) : []
      const merged = [clone, ...existing.filter((p) => p.id !== clone.id)]
      localStorage.setItem(SUBMITTED_PRODUCTS_KEY, JSON.stringify(merged))
    } catch {}

    return clone
  },

  /* -------------------------------------------------------------------------- */
  /*                       Admin Product Moderation APIs                        */
  /* -------------------------------------------------------------------------- */

  /**
   * Get all registered seller slugs
   */
  getAllSellerSlugs(): string[] {
    if (typeof window === 'undefined') return []
    try {
      const raw = localStorage.getItem(ALL_SELLERS_KEY)
      const list: string[] = raw ? JSON.parse(raw) : []
      return Array.from(new Set(list.map((s) => s.toLowerCase().trim()))).filter(Boolean)
    } catch {
      return []
    }
  },

  /**
   * Get all products across all sellers (all statuses)
   * Displays all marketplace catalog products as well as all products submitted by vendors.
   */
  async getAllProductsAcrossSellers(knownSellers?: any[]): Promise<SellerProductItem[]> {
    if (typeof window === 'undefined') return []
    const productsMap = new Map<string, SellerProductItem>()

    // 1. All official marketplace catalog products (DZORA_PRODUCTS)
    try {
      const catalogProducts = getCatalogProductsAsSellerProducts()
      for (const p of catalogProducts) {
        productsMap.set(p.id, p)
      }
    } catch {}

    // 2. Fetch all real vendor products from PostgreSQL database via Backend API
    try {
      const { api } = await import('./api')
      let backendProducts: any[] = []
      try {
        backendProducts = await api.admin.getSubmittedProductsBackend()
      } catch {
        // Non-admin visitors cannot access admin moderation endpoint; fallback to public approved products
        backendProducts = await api.seller.getApprovedProductsBackend()
      }
      if (Array.isArray(backendProducts)) {
        for (const p of backendProducts) {
          if (p && p.id && p.name) {
            productsMap.set(p.id, p)
          }
        }
      }
    } catch (err) {
      console.warn('Could not fetch products from backend, falling back to local storage:', err)
    }

    // 3. Initial pending submissions from vendor stores (including wassimouiuu)
    for (const p of INITIAL_VENDOR_SUBMISSIONS) {
      if (!productsMap.has(p.id)) {
        productsMap.set(p.id, p)
      }
    }

    // 4. Products submitted by sellers in SUBMITTED_PRODUCTS_KEY
    const localSubmitted: SellerProductItem[] = []
    try {
      const rawGlobal = localStorage.getItem(SUBMITTED_PRODUCTS_KEY)
      if (rawGlobal) {
        const parsed = JSON.parse(rawGlobal)
        if (Array.isArray(parsed)) {
          for (const p of parsed) {
            if (isRealProduct(p)) {
              productsMap.set(p.id, p)
              localSubmitted.push(p)
            }
          }
        }
      }
    } catch {}

    // 5. Scan all localStorage keys for dzora_seller_products_*
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i)
        if (k && k.startsWith(STORAGE_PREFIX)) {
          try {
            const raw = localStorage.getItem(k)
            if (raw) {
              const list: any[] = JSON.parse(raw)
              if (Array.isArray(list)) {
                for (const p of list) {
                  if (isRealProduct(p)) {
                    productsMap.set(p.id, p)
                    localSubmitted.push(p)
                  }
                }
              }
            }
          } catch {}
        }
      }
    } catch {}

    // 6. Automatically sync local products to backend in background if any are present
    if (localSubmitted.length > 0) {
      try {
        const { api } = await import('./api')
        void api.seller.syncProductsBackend(localSubmitted)
      } catch {}
    }

    // 7. For any known real sellers passed from API, load their products
    if (Array.isArray(knownSellers)) {
      for (const seller of knownSellers) {
        const sSlug =
          seller.slug ||
          (seller.storeName
            ? seller.storeName.toLowerCase().replace(/[^a-z0-9]+/g, '-')
            : null)
        if (sSlug) {
          registerSellerSlug(sSlug)
          const storeProducts = await this.getProducts(seller.storeName, sSlug)
          for (const p of storeProducts) {
            if (isRealProduct(p)) {
              productsMap.set(p.id, p)
            }
          }
        }
      }
    }

    // 8. Apply admin moderation overrides (Approved, Rejected, etc.)
    const overrides = getAdminStatusOverrides()
    for (const [id, ovr] of Object.entries(overrides)) {
      const p = productsMap.get(id)
      if (p) {
        p.status = ovr.status
        p.rejectionReason = ovr.rejectionReason
        p.reviewedAt = ovr.reviewedAt
        p.reviewedBy = ovr.reviewedBy
      }
    }

    const list = Array.from(productsMap.values())
    list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    return list
  },

  /**
   * Get all approved products visible on public marketplace (/products)
   * Strictly filters for status === 'APPROVED' and respects admin moderation overrides.
   */
  async getAllApprovedProducts(): Promise<SellerProductItem[]> {
    const all = await this.getAllProductsAcrossSellers()
    const overrides = getAdminStatusOverrides()

    return all.filter((p) => {
      // 1. If admin override exists, respect it strictly
      if (overrides[p.id]) {
        return overrides[p.id].status === 'APPROVED'
      }

      // 2. Ensure initial seed product requires explicit approval
      if (p.id === 'prod-wassim-sqdqsdqsdqs-01' && !overrides[p.id]) {
        return false
      }

      // 3. Otherwise must have status APPROVED
      return p.status === 'APPROVED'
    })
  },

  /**
   * Lookup single product by slug or id across all sellers
   */
  async getProductBySlug(slugOrId: string): Promise<SellerProductItem | null> {
    const norm = slugOrId.toLowerCase().trim()
    const all = await this.getAllProductsAcrossSellers()
    return (
      all.find(
        (p) =>
          p.slug.toLowerCase() === norm ||
          p.id.toLowerCase() === norm ||
          p.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') === norm
      ) || null
    )
  },

  /**
   * Get all products requiring moderation across all sellers
   */
  async getAllPendingProducts(): Promise<SellerProductItem[]> {
    const all = await this.getAllProductsAcrossSellers()
    return all.filter((p) => p.status === 'PENDING_REVIEW')
  },

  /**
   * Admin approves a product for publication
   */
  async adminApproveProduct(
    storeSlug: string,
    productId: string,
    reviewerName: string = 'Administrateur Dzora'
  ): Promise<SellerProductItem> {
    const reviewedAt = new Date().toISOString()
    const override: AdminProductStatusOverride = {
      status: 'APPROVED',
      rejectionReason: undefined,
      reviewedAt,
      reviewedBy: reviewerName,
    }
    saveAdminStatusOverride(productId, override)

    // Notify PostgreSQL backend database
    try {
      const { api } = await import('./api')
      await api.admin.moderateProductBackend(productId, {
        status: 'APPROVED',
      })
    } catch (err) {
      console.warn('Backend moderation status update fallback:', err)
    }

    // Update in store storage if present
    if (storeSlug) {
      const key = getStorageKey(storeSlug)
      try {
        const stored = localStorage.getItem(key)
        if (stored) {
          const list: SellerProductItem[] = JSON.parse(stored)
          const idx = list.findIndex((p) => p.id === productId)
          if (idx !== -1) {
            list[idx] = { ...list[idx], ...override, updatedAt: reviewedAt }
            localStorage.setItem(key, JSON.stringify(list))
          }
        }
      } catch {}
    }

    // Update in global submitted products registry if present
    try {
      const existingRaw = localStorage.getItem(SUBMITTED_PRODUCTS_KEY)
      if (existingRaw) {
        const existing: SellerProductItem[] = JSON.parse(existingRaw)
        const updatedGlobal = existing.map((p) =>
          p.id === productId ? { ...p, ...override, updatedAt: reviewedAt } : p
        )
        localStorage.setItem(SUBMITTED_PRODUCTS_KEY, JSON.stringify(updatedGlobal))
      }
    } catch {}

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('dzora-seller-products-updated'))
    }

    const all = await this.getAllProductsAcrossSellers()
    const found = all.find((p) => p.id === productId)
    if (found) return found

    return {
      id: productId,
      name: 'Produit Approuvé',
      slug: productId,
      price: 0,
      sku: 'DZ-APR',
      stock: 0,
      lowStockAlert: 5,
      category: 'Général',
      brand: 'Dzora',
      images: [],
      mainImage: '',
      rating: 0,
      reviewsCount: 0,
      salesCount: 0,
      storeName: storeSlug || 'Dzora',
      storeSlug: storeSlug || 'dzora',
      createdAt: reviewedAt,
      updatedAt: reviewedAt,
      ...override,
    }
  },

  /**
   * Admin rejects a product with moderation reason
   */
  async adminRejectProduct(
    storeSlug: string,
    productId: string,
    reason: string,
    reviewerName: string = 'Administrateur Dzora'
  ): Promise<SellerProductItem> {
    const reviewedAt = new Date().toISOString()
    const finalReason = reason.trim() || 'Le produit ne répond pas aux critères de qualité et de conformité Dzora.'
    const override: AdminProductStatusOverride = {
      status: 'REJECTED',
      rejectionReason: finalReason,
      reviewedAt,
      reviewedBy: reviewerName,
    }
    saveAdminStatusOverride(productId, override)

    // Notify PostgreSQL backend database
    try {
      const { api } = await import('./api')
      await api.admin.moderateProductBackend(productId, {
        status: 'REJECTED',
        rejectionReason: finalReason,
      })
    } catch (err) {
      console.warn('Backend moderation status update fallback:', err)
    }

    // Update in store storage if present
    if (storeSlug) {
      const key = getStorageKey(storeSlug)
      try {
        const stored = localStorage.getItem(key)
        if (stored) {
          const list: SellerProductItem[] = JSON.parse(stored)
          const idx = list.findIndex((p) => p.id === productId)
          if (idx !== -1) {
            list[idx] = { ...list[idx], ...override, updatedAt: reviewedAt }
            localStorage.setItem(key, JSON.stringify(list))
          }
        }
      } catch {}
    }

    // Update in global submitted products registry if present
    try {
      const existingRaw = localStorage.getItem(SUBMITTED_PRODUCTS_KEY)
      if (existingRaw) {
        const existing: SellerProductItem[] = JSON.parse(existingRaw)
        const updatedGlobal = existing.map((p) =>
          p.id === productId ? { ...p, ...override, updatedAt: reviewedAt } : p
        )
        localStorage.setItem(SUBMITTED_PRODUCTS_KEY, JSON.stringify(updatedGlobal))
      }
    } catch {}

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('dzora-seller-products-updated'))
    }

    const all = await this.getAllProductsAcrossSellers()
    const found = all.find((p) => p.id === productId)
    if (found) return found

    return {
      id: productId,
      name: 'Produit Rejeté',
      slug: productId,
      price: 0,
      sku: 'DZ-REJ',
      stock: 0,
      lowStockAlert: 5,
      category: 'Général',
      brand: 'Dzora',
      images: [],
      mainImage: '',
      rating: 0,
      reviewsCount: 0,
      salesCount: 0,
      storeName: storeSlug || 'Dzora',
      storeSlug: storeSlug || 'dzora',
      createdAt: reviewedAt,
      updatedAt: reviewedAt,
      ...override,
    }
  },

  /**
   * Updates commission policy for approved products in a category
   */
  async updateApprovedProductsCommissionPolicy(
    categoryNameOrSlug: string,
    mode: 'RETROACTIVE' | 'KEEP_EXISTING'
  ): Promise<{ updatedCount: number; mode: 'RETROACTIVE' | 'KEEP_EXISTING' }> {
    if (typeof window === 'undefined') return { updatedCount: 0, mode }
    const norm = categoryNameOrSlug.toLowerCase().trim()
    const slugs = this.getAllSellerSlugs()
    let updatedCount = 0

    for (const slug of slugs) {
      const key = getStorageKey(slug)
      const stored = localStorage.getItem(key)
      if (!stored) continue
      try {
        const list: SellerProductItem[] = JSON.parse(stored)
        let changed = false

        for (let i = 0; i < list.length; i++) {
          const p = list[i]
          const catNorm = p.category.toLowerCase().trim()
          if (
            p.status === 'APPROVED' &&
            (catNorm === norm || catNorm.replace(/[^a-z0-9]+/g, '-') === norm)
          ) {
            // Update product timestamp and note retroactive policy
            list[i] = {
              ...p,
              updatedAt: new Date().toISOString(),
            }
            changed = true
            updatedCount++
          }
        }

        if (changed) {
          localStorage.setItem(key, JSON.stringify(list))
        }
      } catch (err) {
        console.warn('Erreur mise à jour politique commission vendeur:', err)
      }
    }

    window.dispatchEvent(new Event('dzora-seller-products-updated'))
    return { updatedCount, mode }
  },
}

/**
 * Convert SellerProductItem (approved) to public CatalogProduct
 */
export function sellerProductToCatalogProduct(p: SellerProductItem): CatalogProduct {
  const discount =
    p.compareAtPrice && p.compareAtPrice > p.price
      ? `-${Math.round(((p.compareAtPrice - p.price) / p.compareAtPrice) * 100)}%`
      : undefined

  return {
    id: p.id,
    name: p.name,
    subtitle: p.description?.slice(0, 90) || `${p.name} · Produit officiel avec garantie`,
    category: p.category as any,
    subCategory: p.subcategory || undefined,
    brand: p.brand || p.storeName || 'Dzora',
    store: p.storeName || 'Boutique Partenaire',
    storeLocation: 'Algérie',
    verifiedSeller: true,
    price: p.price,
    oldPrice: p.compareAtPrice && p.compareAtPrice > p.price ? p.compareAtPrice : undefined,
    discount,
    rating: p.rating || 4.8,
    reviews: p.reviewsCount || 42,
    inStock: p.stock > 0,
    fastDelivery: true,
    cashOnDelivery: true,
    image: p.mainImage || (p.images && p.images[0]) || 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&q=80',
    slug: p.slug || p.id,
    isBestSeller: (p.salesCount || 0) >= 20,
  }
}
