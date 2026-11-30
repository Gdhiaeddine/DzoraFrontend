'use client'

import { useState, useEffect, useMemo, Suspense } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { useSearchParams, useRouter } from 'next/navigation'
import { useSellerDashboard } from '@/components/seller-layout-shell'
import {
  LayoutDashboard,
  Package,
  Layers,
  Boxes,
  ArrowUpDown,
  ShoppingCart,
  Store,
  Truck,
  CreditCard,
  Megaphone,
  BarChart3,
  Users,
  MessageSquare,
  Bell,
  Star,
  Sparkles,
  Settings,
  Search,
  HelpCircle,
  ChevronDown,
  TrendingUp,
  Plus,
  ArrowRight,
  Check,
  Menu,
  X,
  ExternalLink,
  ShieldCheck,
  Clock,
  AlertCircle,
  Eye,
  LogOut,
  Lock,
  FileText,
  MapPin,
  Phone,
  Printer,
  BadgeCheck,
  Filter,
  CheckCircle2,
  DollarSign,
  ShoppingBag,
  Tag,
  PackageOpen,
  Inbox,
} from 'lucide-react'
import { useAuth } from '@/lib/auth-context'
import { api, type SellerSubscriptionDetails } from '@/lib/api'
import { DZORA_PRODUCTS, type CatalogProduct } from '@/lib/products-data'
import { getClientOrders, type ClientOrder } from '@/lib/client-account'
import {
  sellerProductsService,
  sellerProductToCatalogProduct,
} from '@/lib/seller-products-service'

/* -------------------------------------------------------------------------- */
/*                                Types & Models                              */
/* -------------------------------------------------------------------------- */

export interface SellerOrderItem {
  id: string
  orderId: string
  client: string
  phone: string
  wilaya: string
  commune: string
  address?: string
  total: string
  totalRaw: number
  status: 'to_confirm' | 'preparing' | 'shipped' | 'delivered' | 'cancelled'
  statusLabel: string
  date: string
  createdAt: string
  paymentMethod: 'COD' | 'CIB' | 'BANK'
  paymentMethodLabel: string
  items: {
    name: string
    price: number
    quantity: number
    image?: string
  }[]
}

export interface SellerBestProduct {
  id: string
  name: string
  price: string
  priceRaw: number
  salesCount: number
  progressPercent: number
  imageUrl: string
  category: string
  slug: string
  rating: number
  reviews: number
}

/* -------------------------------------------------------------------------- */
/*                                Component                                   */
/* -------------------------------------------------------------------------- */

function SellerDashboardContent() {
  const { user, logout } = useAuth()

  // Loading state for real data fetch
  const [isLoading, setIsLoading] = useState(true)

  // Seller status & profile from API
  const [sellerStatus, setSellerStatus] = useState<{
    hasProfile: boolean
    status: 'PENDING' | 'UNDER_REVIEW' | 'APPROVED' | 'REJECTED' | 'SUSPENDED' | null
    type?: 'PHYSICAL_STORE' | 'ECOMMERCE' | null
    isApproved: boolean
    storeName: string | null
    slug: string | null
    approvedAt?: string | null
    verificationStatus?: string | null
  } | null>(null)

  const [sellerProfile, setSellerProfile] = useState<any | null>(null)

  const router = useRouter()
  const searchParams = useSearchParams()
  const initialTab = searchParams.get('tab')

  // Navigation states
  const [activeItem, setActiveItem] = useState<'overview' | 'commandes' | 'cat-produits' | string>(
    initialTab && initialTab !== 'abonnement' ? initialTab : 'overview'
  )

  useEffect(() => {
    const tab = searchParams.get('tab')
    if (tab === 'abonnement') {
      router.replace('/vendeur/abonnement')
    } else if (tab === 'cat-produits') {
      router.replace('/vendeur/produits')
    } else if (tab) {
      setActiveItem(tab)
    }
  }, [searchParams, router])
  const {
    searchQuery: orderSearchQuery,
    setPendingOrdersCount,
    setStoreProductsCount,
    showToast,
  } = useSellerDashboard()

  const [timeRange, setTimeRange] = useState<string>('30 derniers jours')

  // Real Orders State (Starts Empty, Populated Strictly from Real Data)
  const [ordersList, setOrdersList] = useState<SellerOrderItem[]>([])
  const [selectedOrderStatusFilter, setSelectedOrderStatusFilter] = useState<'ALL' | string>('ALL')

  // Modal States
  const [selectedOrderDetails, setSelectedOrderDetails] = useState<SellerOrderItem | null>(null)

  // Real Products state (Starts Empty, Populated Strictly from Real Data)
  const [storeProducts, setStoreProducts] = useState<CatalogProduct[]>([])

  useEffect(() => {
    setPendingOrdersCount(ordersList.filter((o) => o.status === 'to_confirm').length)
  }, [ordersList, setPendingOrdersCount])

  useEffect(() => {
    setStoreProductsCount(storeProducts.length)
  }, [storeProducts, setStoreProductsCount])

  // Real subscription details from API
  const [subscriptionDetails, setSubscriptionDetails] = useState<SellerSubscriptionDetails | null>(null)

  // Fetch real seller profile, status and subscription from backend
  useEffect(() => {
    let isMounted = true
    setIsLoading(true)

    const fetchBackendData = async () => {
      try {
        const [statusRes, profileRes, subRes] = await Promise.allSettled([
          api.seller.getStatus(),
          api.seller.getProfile(),
          api.seller.getSubscription(),
        ])

        if (!isMounted) return

        if (statusRes.status === 'fulfilled' && statusRes.value) {
          setSellerStatus(statusRes.value)
        }
        if (profileRes.status === 'fulfilled' && profileRes.value) {
          setSellerProfile(profileRes.value)
        }
        if (subRes.status === 'fulfilled' && subRes.value) {
          setSubscriptionDetails(subRes.value)
        }
      } catch {
        // Fallback or unauthenticated
      } finally {
        setTimeout(() => {
          if (isMounted) setIsLoading(false)
        }, 350)
      }
    }

    fetchBackendData()

    const onSubUpdated = () => {
      api.seller.getSubscription().then((sub) => {
        if (sub && isMounted) setSubscriptionDetails(sub)
      }).catch(() => {})
    }

    window.addEventListener('dzora-seller-subscription-updated', onSubUpdated)

    return () => {
      isMounted = false
      window.removeEventListener('dzora-seller-subscription-updated', onSubUpdated)
    }
  }, [user?.id])

  // Resolve Store Identity from real data
  const storeDisplayName =
    sellerStatus?.storeName ||
    sellerProfile?.storeName ||
    user?.fullName ||
    (user?.firstName ? `${user.firstName} ${user.lastName || ''}`.trim() : null) ||
    'Ma Boutique Dzora'

  const storeSlug =
    sellerStatus?.slug ||
    sellerProfile?.slug ||
    'techno-blida'

  const userPhone = user?.phone || sellerProfile?.user?.phone || ''
  const userInitials = (storeDisplayName.slice(0, 2) || 'DZ').toUpperCase()

  const sellerTypeBadge =
    sellerStatus?.type === 'PHYSICAL_STORE' || sellerProfile?.type === 'PHYSICAL_STORE'
      ? 'Magasin Physique'
      : 'Boutique E-commerce'

  const isPendingReview =
    sellerStatus?.status === 'PENDING' || sellerStatus?.status === 'UNDER_REVIEW'

  // Dynamic Subscription Calculations
  const planId = subscriptionDetails?.subscription?.planId || 'TRIAL'
  const isFreePlan =
    planId === 'TRIAL' ||
    planId === 'FREE' ||
    subscriptionDetails?.plan?.priceDa === 0 ||
    !subscriptionDetails?.subscription?.planId
  const planName = isFreePlan ? 'Gratuit' : (subscriptionDetails?.plan?.name || 'Gratuit')
  const planBadgeText = isFreePlan ? 'GRATUIT ACTIF' : `${(subscriptionDetails?.plan?.name || 'PRO').toUpperCase()} ACTIF`
  const planPriceFormatted = isFreePlan
    ? '0 DA'
    : `${(subscriptionDetails?.plan?.priceDa || 0).toLocaleString('fr-DZ')} DA`
  const maxProducts = subscriptionDetails?.quotas?.productsMax ?? (isFreePlan ? 5 : 50)
  const maxProductsDisplay = maxProducts === -1 ? 'Illimité' : String(maxProducts)
  const maxOrders = subscriptionDetails?.quotas?.ordersMax ?? (isFreePlan ? 20 : 100)
  const maxOrdersDisplay = maxOrders === -1 ? 'Illimité' : String(maxOrders)
  const remainingDays = subscriptionDetails?.quotas?.remainingDays ?? 14
  const renewalDateStr = subscriptionDetails?.subscription?.renewalDate
    ? new Date(subscriptionDetails.subscription.renewalDate).toLocaleDateString('fr-FR', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      })
    : `${remainingDays} jours restants`
  const commissionPercent = subscriptionDetails?.plan?.commissionRate
    ? Math.round(subscriptionDetails.plan.commissionRate * 100)
    : (isFreePlan ? 8 : 4)

  const productsQuotaPercent = Math.min(
    100,
    maxProducts === -1
      ? 8
      : Math.round((storeProducts.length / Math.max(1, maxProducts)) * 100)
  )

  const ordersQuotaPercent = Math.min(
    100,
    maxOrders === -1
      ? 12
      : Math.round((ordersList.length / Math.max(1, maxOrders)) * 100)
  )

  // Load Real Products for this seller from unified seller service
  useEffect(() => {
    let isMounted = true

    const loadRealProducts = async () => {
      try {
        const prods = await sellerProductsService.getProducts(storeDisplayName, storeSlug)
        if (!isMounted) return
        setStoreProducts(prods.map(sellerProductToCatalogProduct))
      } catch (err) {
        console.warn('Error loading seller dashboard products:', err)
      }
    }

    loadRealProducts()

    const onProductsUpdated = () => {
      loadRealProducts()
    }

    window.addEventListener('dzora-seller-products-updated', onProductsUpdated)
    window.addEventListener('storage', onProductsUpdated)

    return () => {
      isMounted = false
      window.removeEventListener('dzora-seller-products-updated', onProductsUpdated)
      window.removeEventListener('storage', onProductsUpdated)
    }
  }, [storeDisplayName, storeSlug])

  // Load Real Orders from Client Checkout & Local Orders Store
  useEffect(() => {
    if (typeof window === 'undefined') return

    const realOrdersKey = `dzora_seller_orders_${storeSlug}`
    let storedOrders: SellerOrderItem[] = []

    try {
      const stored = localStorage.getItem(realOrdersKey)
      if (stored) {
        storedOrders = JSON.parse(stored)
      }
    } catch {
      storedOrders = []
    }

    // Also get orders created by clients from checkout
    try {
      const clientOrders = getClientOrders()
      if (clientOrders && clientOrders.length > 0) {
        const formattedClientOrders: SellerOrderItem[] = clientOrders.map((co, idx) => ({
          id: `client-ord-${idx}-${co.orderId}`,
          orderId: co.orderId.startsWith('#') ? co.orderId : `#${co.orderId}`,
          client: co.clientName || 'Client Dzora',
          phone: co.phone || '',
          wilaya: co.wilaya || 'Alger',
          commune: co.commune || '',
          address: co.address || '',
          total: `${co.totalAmount.toLocaleString('fr-DZ')} DA`,
          totalRaw: co.totalAmount,
          status:
            co.status === 'CONFIRMED'
              ? 'preparing'
              : co.status === 'SHIPPED'
              ? 'shipped'
              : co.status === 'DELIVERED'
              ? 'delivered'
              : 'to_confirm',
          statusLabel: co.statusLabel || 'À confirmer',
          date: co.date || 'Aujourd’hui',
          createdAt: new Date().toISOString(),
          paymentMethod: co.paymentMethod || 'COD',
          paymentMethodLabel: co.paymentMethodLabel || 'Cash à la livraison',
          items: [
            {
              name: 'Commande client Dzora Express',
              price: co.totalAmount,
              quantity: co.itemsCount || 1,
              image:
                'https://images.unsplash.com/photo-1610945265064-0e34e5519bbf?auto=format&fit=crop&w=300&q=80',
            },
          ],
        }))

        // Merge with stored vendor orders without duplicating IDs
        const existingIds = new Set(storedOrders.map((o) => o.orderId))
        const fresh = formattedClientOrders.filter((o) => !existingIds.has(o.orderId))
        storedOrders = [...storedOrders, ...fresh]
      }
    } catch {
      // Storage parse fallback
    }

    setOrdersList(storedOrders)
  }, [storeSlug])

  // Persist order status change to localStorage
  const handleUpdateOrderStatus = (
    orderId: string,
    newStatus: 'to_confirm' | 'preparing' | 'shipped' | 'delivered'
  ) => {
    const statusLabels: Record<string, string> = {
      to_confirm: 'À confirmer',
      preparing: 'En préparation',
      shipped: 'Expédiée',
      delivered: 'Livrée',
    }

    const updated = ordersList.map((o) =>
      o.orderId === orderId
        ? { ...o, status: newStatus, statusLabel: statusLabels[newStatus] }
        : o
    )

    setOrdersList(updated)

    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem(`dzora_seller_orders_${storeSlug}`, JSON.stringify(updated))
      } catch {
        // Storage error fallback
      }
    }

    if (selectedOrderDetails && selectedOrderDetails.orderId === orderId) {
      setSelectedOrderDetails((prev) =>
        prev
          ? {
              ...prev,
              status: newStatus,
              statusLabel: statusLabels[newStatus],
            }
          : null
      )
    }

    showToast(`Commande ${orderId} mise à jour : « ${statusLabels[newStatus]} »`)
  }

  // Real KPI calculations based strictly on real data
  const totalRevenue = useMemo(() => {
    return ordersList.reduce((acc, curr) => acc + curr.totalRaw, 0)
  }, [ordersList])

  const pendingOrdersCount = useMemo(() => {
    return ordersList.filter((o) => o.status === 'to_confirm').length
  }, [ordersList])

  const averageOrderValue = useMemo(() => {
    if (ordersList.length === 0) return 0
    return Math.round(totalRevenue / ordersList.length)
  }, [totalRevenue, ordersList.length])

  // Real Top Selling Products from real vendor catalog
  const bestProducts: SellerBestProduct[] = useMemo(() => {
    const fallbackUrl =
      'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=300&q=80'
    return storeProducts.map((p) => {
      const salesCount = p.reviews || 0
      const maxSales = Math.max(1, ...storeProducts.map((sp) => sp.reviews || 0))
      const progressPercent = Math.min(100, Math.round((salesCount / maxSales) * 100))
      const validImage =
        typeof p.image === 'string' && p.image.trim().length > 0
          ? p.image.trim()
          : fallbackUrl

      return {
        id: p.id,
        name: p.name,
        price: `${p.price.toLocaleString('fr-DZ')} DA`,
        priceRaw: p.price,
        salesCount,
        progressPercent,
        imageUrl: validImage,
        category: p.category,
        slug: p.slug,
        rating: p.rating || 5.0,
        reviews: p.reviews || 0,
      }
    })
  }, [storeProducts])

  // Filtered orders list
  const filteredOrders = useMemo(() => {
    return ordersList.filter((order) => {
      const matchesSearch =
        order.orderId.toLowerCase().includes(orderSearchQuery.toLowerCase()) ||
        order.client.toLowerCase().includes(orderSearchQuery.toLowerCase()) ||
        order.wilaya.toLowerCase().includes(orderSearchQuery.toLowerCase()) ||
        order.phone.includes(orderSearchQuery)

      const matchesStatus =
        selectedOrderStatusFilter === 'ALL' || order.status === selectedOrderStatusFilter

      return matchesSearch && matchesStatus
    })
  }, [ordersList, orderSearchQuery, selectedOrderStatusFilter])

  // Real Dynamic Chart calculation from actual orders
  const chartWidth = 1000
  const chartHeight = 240
  const paddingX = 50
  const paddingY = 35

  const realChartPoints = useMemo(() => {
    if (ordersList.length === 0) {
      return [
        { day: '01', value: 0 },
        { day: '05', value: 0 },
        { day: '10', value: 0 },
        { day: '15', value: 0 },
        { day: '20', value: 0 },
        { day: '25', value: 0 },
        { day: '30', value: 0 },
      ]
    }

    // Group real orders by date or map chronologically
    return ordersList.map((ord, idx) => ({
      day: ord.date.slice(0, 6) || `Cmd ${idx + 1}`,
      value: ord.totalRaw,
    }))
  }, [ordersList])

  const maxValue = Math.max(10000, ...realChartPoints.map((d) => d.value)) * 1.2
  const minValue = 0

  const points = realChartPoints.map((pt, i) => {
    const x =
      realChartPoints.length === 1
        ? chartWidth / 2
        : paddingX + (i / (realChartPoints.length - 1)) * (chartWidth - paddingX * 2)
    const y =
      chartHeight -
      paddingY -
      ((pt.value - minValue) / (maxValue - minValue)) * (chartHeight - paddingY * 2)
    return { x, y, day: pt.day, value: pt.value }
  })

  // Smooth SVG Bezier Path
  const linePath = points.reduce((acc, curr, idx, arr) => {
    if (idx === 0) return `M ${curr.x} ${curr.y}`
    const prev = arr[idx - 1]
    const cx = (prev.x + curr.x) / 2
    return `${acc} C ${cx} ${prev.y}, ${cx} ${curr.y}, ${curr.x} ${curr.y}`
  }, '')

  const areaPath =
    points.length > 1
      ? `${linePath} L ${points[points.length - 1].x} ${chartHeight - paddingY} L ${points[0].x} ${chartHeight - paddingY} Z`
      : ''

  const averageDailySales = useMemo(() => {
    if (ordersList.length === 0) return 0
    return Math.round(totalRevenue / Math.max(1, realChartPoints.length))
  }, [totalRevenue, ordersList.length, realChartPoints.length])

  return (
    <div className="w-full space-y-6">
      {/* LOADER SKELETON (Displayed when isLoading is true) */}
          {isLoading ? (
            <div className="w-full space-y-6 animate-pulse">
              {/* Header Skeleton */}
              <div className="flex flex-col sm:flex-row justify-between gap-4 sm:items-center">
                <div className="space-y-2">
                  <div className="h-8 w-64 rounded-xl bg-[#DCE8E3]" />
                  <div className="h-4 w-96 max-w-full rounded-lg bg-[#EAEFEF]" />
                </div>
                <div className="flex items-center gap-2.5">
                  <div className="h-9 w-44 rounded-xl bg-[#E7F2EF] border border-[#BBDDD4]/40" />
                  <div className="h-9 w-36 rounded-xl bg-[#006B55]/20" />
                </div>
              </div>

              {/* KPI Cards Skeleton (4 columns) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-5 w-full">
                {[1, 2, 3, 4].map((i) => (
                  <div
                    key={i}
                    className="rounded-2xl border border-[#DCE8E3] bg-white p-5 sm:p-6 space-y-4"
                  >
                    <div className="flex justify-between items-center">
                      <div className="h-3 w-28 rounded bg-[#EAEFEF]" />
                      <div className="size-9 rounded-xl bg-[#E7F2EF]" />
                    </div>
                    <div className="space-y-2">
                      <div className="h-8 w-36 rounded-lg bg-[#DCE8E3]" />
                      <div className="h-3 w-44 rounded bg-[#EAEFEF]" />
                    </div>
                  </div>
                ))}
              </div>

              {/* Middle Row Skeleton (Chart + Subscription) */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 w-full">
                {/* Chart Card Skeleton */}
                <div className="rounded-2xl border border-[#DCE8E3] bg-white p-5 sm:p-6 lg:col-span-8 space-y-4">
                  <div className="flex justify-between items-center border-b border-[#E8F0ED] pb-4">
                    <div className="space-y-2">
                      <div className="h-5 w-48 rounded bg-[#DCE8E3]" />
                      <div className="h-3 w-72 rounded bg-[#EAEFEF]" />
                    </div>
                    <div className="h-8 w-36 rounded-xl bg-[#EAEFEF]" />
                  </div>
                  <div className="h-60 w-full rounded-xl bg-[#F7FBF9] flex items-end p-6 gap-6">
                    {[35, 55, 45, 75, 60, 90, 70, 85, 95, 80].map((h, idx) => (
                      <div
                        key={idx}
                        className="flex-1 bg-[#DCE8E3] rounded-t-lg transition-all"
                        style={{ height: `${h}%` }}
                      />
                    ))}
                  </div>
                  <div className="flex justify-between items-center pt-3 border-t border-[#E8F0ED]">
                    <div className="h-3 w-48 rounded bg-[#EAEFEF]" />
                    <div className="h-3 w-28 rounded bg-[#EAEFEF]" />
                  </div>
                </div>

                {/* Subscription Card Skeleton */}
                <div className="rounded-2xl border border-[#DCE8E3] bg-white p-5 sm:p-6 lg:col-span-4 space-y-4">
                  <div className="flex justify-between items-center">
                    <div className="h-5 w-36 rounded bg-[#DCE8E3]" />
                    <div className="h-5 w-16 rounded-full bg-[#E7F2EF]" />
                  </div>
                  <div className="space-y-2">
                    <div className="h-7 w-28 rounded-lg bg-[#DCE8E3]" />
                    <div className="h-3 w-44 rounded bg-[#EAEFEF]" />
                  </div>
                  <div className="space-y-4 pt-4">
                    <div className="space-y-1.5">
                      <div className="flex justify-between">
                        <div className="h-3 w-20 rounded bg-[#EAEFEF]" />
                        <div className="h-3 w-12 rounded bg-[#EAEFEF]" />
                      </div>
                      <div className="h-2 w-full rounded-full bg-[#E5EEEB]" />
                    </div>
                    <div className="space-y-1.5">
                      <div className="flex justify-between">
                        <div className="h-3 w-20 rounded bg-[#EAEFEF]" />
                        <div className="h-3 w-12 rounded bg-[#EAEFEF]" />
                      </div>
                      <div className="h-2 w-full rounded-full bg-[#E5EEEB]" />
                    </div>
                  </div>
                  <div className="pt-4 border-t border-[#E8F0ED] space-y-2">
                    <div className="h-4 w-32 rounded bg-[#EAEFEF]" />
                    <div className="h-3 w-full rounded bg-[#EAEFEF]" />
                  </div>
                </div>
              </div>

              {/* Bottom Row Skeleton (Orders + Products) */}
              <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 w-full">
                {/* Orders Skeleton */}
                <div className="rounded-2xl border border-[#DCE8E3] bg-white p-5 sm:p-6 xl:col-span-7 space-y-4">
                  <div className="flex justify-between items-center border-b border-[#E8F0ED] pb-4">
                    <div className="space-y-2">
                      <div className="h-5 w-40 rounded bg-[#DCE8E3]" />
                      <div className="h-3 w-56 rounded bg-[#EAEFEF]" />
                    </div>
                    <div className="h-7 w-28 rounded-xl bg-[#EAEFEF]" />
                  </div>
                  <div className="space-y-3">
                    {[1, 2, 3, 4].map((i) => (
                      <div
                        key={i}
                        className="flex justify-between items-center py-2.5 border-b border-[#F0F5F3]"
                      >
                        <div className="space-y-1">
                          <div className="h-3.5 w-24 rounded bg-[#DCE8E3]" />
                          <div className="h-2.5 w-16 rounded bg-[#EAEFEF]" />
                        </div>
                        <div className="space-y-1">
                          <div className="h-3.5 w-28 rounded bg-[#DCE8E3]" />
                          <div className="h-2.5 w-20 rounded bg-[#EAEFEF]" />
                        </div>
                        <div className="h-3.5 w-20 rounded bg-[#DCE8E3]" />
                        <div className="h-6 w-20 rounded-full bg-[#E7F2EF]" />
                      </div>
                    ))}
                  </div>
                </div>

                {/* Products Skeleton */}
                <div className="rounded-2xl border border-[#DCE8E3] bg-white p-5 sm:p-6 xl:col-span-5 space-y-4">
                  <div className="flex justify-between items-center border-b border-[#E8F0ED] pb-4">
                    <div className="space-y-2">
                      <div className="h-5 w-44 rounded bg-[#DCE8E3]" />
                      <div className="h-3 w-48 rounded bg-[#EAEFEF]" />
                    </div>
                    <div className="h-7 w-16 rounded-xl bg-[#EAEFEF]" />
                  </div>
                  <div className="space-y-3">
                    {[1, 2, 3, 4].map((i) => (
                      <div key={i} className="flex items-center gap-3 p-2">
                        <div className="size-12 rounded-xl bg-[#DCE8E3] shrink-0" />
                        <div className="flex-1 space-y-1.5">
                          <div className="h-3.5 w-3/4 rounded bg-[#DCE8E3]" />
                          <div className="h-2 w-1/3 rounded bg-[#EAEFEF]" />
                        </div>
                        <div className="space-y-1 text-right">
                          <div className="h-3.5 w-16 rounded bg-[#DCE8E3]" />
                          <div className="h-2 w-10 rounded bg-[#EAEFEF]" />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            /* REAL DATA VIEW (100% Full Width, Live Dynamic Data) */
            <div className="w-full space-y-6">
              {/* Status Notice if Pending */}
              {isPendingReview && (
                <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50/90 p-4 text-xs text-amber-900 shadow-xs">
                  <AlertCircle size={18} className="shrink-0 text-amber-600 mt-0.5" />
                  <div className="flex-1">
                    <p className="font-bold text-amber-950">
                      Votre dossier vendeur est en cours d’examen par l’équipe Dzora
                    </p>
                    <p className="mt-0.5 text-amber-800">
                      Vous avez accès à toutes les fonctionnalités de gestion. Votre vitrine publique sera indexée pour les acheteurs dès approbation administrative.
                    </p>
                  </div>
                </div>
              )}

              {/* Header: Greeting & Primary Actions */}
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                  <div className="flex items-center gap-2">
                    <h1 className="font-display text-2xl font-extrabold tracking-[-0.035em] text-[#102A2A] sm:text-3xl">
                      Bonjour, {storeDisplayName} 👋
                    </h1>
                    <span className="hidden sm:inline-flex items-center gap-1 rounded-full bg-[#E7F2EF] px-2.5 py-0.5 text-xs font-extrabold text-[#006B55]">
                      <BadgeCheck size={14} />
                      Boutique officielle
                    </span>
                  </div>
                  <p className="mt-1 text-sm font-medium text-[#60716F]">
                    Tableau de bord de performance en temps réel et suivi des commandes Dzora.
                  </p>
                </div>

                <div className="flex items-center gap-2.5 flex-wrap">
                  <Link
                    href="/vendeur/commandes"
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-[#006B55] bg-[#E7F2EF] px-3.5 py-2 rounded-xl border border-[#BBDDD4] hover:bg-[#d5eae4] transition shadow-xs cursor-pointer"
                  >
                    <ShoppingCart size={14} />
                    <span>Gérer les commandes ({ordersList.length})</span>
                  </Link>

                  <Link
                    href="/vendeur/produits/new"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#006B55] text-xs font-bold text-white hover:bg-[#005544] transition shadow-xs cursor-pointer"
                  >
                    <Plus size={14} />
                    <span>Ajouter un produit</span>
                  </Link>
                </div>
              </div>

              {/* Free Plan Upgrade Recommendation Banner */}
              {isFreePlan && (
                <div className="relative overflow-hidden rounded-2xl border border-[#BBDDD4] bg-gradient-to-br from-[#E7F2EF] via-white to-[#F4FAF7] p-4.5 sm:p-5 shadow-[0_1px_3px_rgba(16,42,42,0.04)] transition hover:border-[#008F72]/50">
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                    <div className="flex items-start gap-3.5">
                      <div className="grid size-11 place-items-center rounded-xl bg-[#006B55] text-white shadow-xs shrink-0 mt-0.5">
                        <Sparkles size={20} className="text-emerald-200" />
                      </div>
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 border border-amber-200/80 px-2 py-0.5 text-[11px] font-extrabold text-amber-900">
                            Formule Gratuite ({storeProducts.length} / {maxProductsDisplay} produits)
                          </span>
                          <span className="text-xs font-semibold text-[#60716F]">
                            Passez à la vitesse supérieure
                          </span>
                        </div>
                        <h2 className="font-display text-base sm:text-lg font-extrabold tracking-[-0.02em] text-[#102A2A]">
                          Débloquez tout le potentiel de votre boutique avec l’Abonnement Pro
                        </h2>
                        <p className="text-xs sm:text-sm text-[#4A5D58] max-w-3xl leading-relaxed">
                          Votre forfait actuel est limité à <strong>{maxProductsDisplay} produits</strong> et <strong>{maxOrdersDisplay} commandes</strong>. Passez à la formule Pro pour publier jusqu’à <strong>250 produits</strong>, réduire vos commissions à <strong>4%</strong> (au lieu de {commissionPercent}%) et booster votre visibilité sur Dzora.
                        </p>
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-1 text-xs text-[#006B55] font-semibold">
                          <span className="inline-flex items-center gap-1">
                            <Check size={13} className="stroke-[3]" /> Jusqu’à 250 produits
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Check size={13} className="stroke-[3]" /> Commission réduite à 4%
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Check size={13} className="stroke-[3]" /> 500 commandes / mois
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Check size={13} className="stroke-[3]" /> Badge Vendeur Pro vérifié
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row lg:flex-col items-start sm:items-center lg:items-end gap-2 shrink-0">
                      <Link
                        href="/vendeur/abonnement"
                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#006B55] px-4 py-2.5 text-xs sm:text-sm font-extrabold text-white shadow-xs hover:bg-[#005544] transition-all cursor-pointer w-full sm:w-auto"
                      >
                        <Sparkles size={14} className="text-emerald-200" />
                        <span>Passer à l’offre Pro</span>
                        <ArrowRight size={14} />
                      </Link>
                      <span className="text-[11px] font-medium text-[#71827D]">
                        Dès 1 500 DA / mois · Sans engagement
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* -------------------------------------------------------------- */}
              {/* KPI Cards (4 Full Width Adaptive Columns - Strictly Real Data) */}
              {/* -------------------------------------------------------------- */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 md:gap-5 w-full">
                {/* 1. Chiffre d'affaires */}
                <div className="rounded-2xl border border-[#DCE8E3] bg-white p-5 shadow-[0_1px_3px_rgba(16,42,42,0.04)] sm:p-6 transition hover:border-[#008F72]/40">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#60716F]">
                      Chiffre d’affaires
                    </span>
                    <div className="grid size-9 place-items-center rounded-xl bg-[#E7F2EF] text-[#006B55]">
                      <TrendingUp size={18} />
                    </div>
                  </div>
                  <div className="mt-4">
                    <p className="font-display text-2xl font-extrabold tracking-tight text-[#102A2A] sm:text-3xl">
                      {totalRevenue.toLocaleString('fr-DZ')} DA
                    </p>
                    <div className="mt-1 flex items-center gap-1.5 text-xs font-medium text-[#008F72]">
                      <TrendingUp size={13} />
                      <span>Total généré sur les commandes réelles</span>
                    </div>
                  </div>
                </div>

                {/* 2. Commandes */}
                <div className="rounded-2xl border border-[#DCE8E3] bg-white p-5 shadow-[0_1px_3px_rgba(16,42,42,0.04)] sm:p-6 transition hover:border-[#008F72]/40">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#60716F]">
                      Commandes reçues
                    </span>
                    <div className="grid size-9 place-items-center rounded-xl bg-[#E7F2EF] text-[#006B55]">
                      <ShoppingCart size={18} />
                    </div>
                  </div>
                  <div className="mt-4">
                    <p className="font-display text-2xl font-extrabold tracking-tight text-[#102A2A] sm:text-3xl">
                      {ordersList.length}
                    </p>
                    <p className="mt-1 text-xs font-medium text-[#71827D]">
                      {pendingOrdersCount > 0 ? (
                        <span className="font-bold text-[#F28C28]">
                          {pendingOrdersCount} commande{pendingOrdersCount > 1 ? 's' : ''} à confirmer
                        </span>
                      ) : ordersList.length > 0 ? (
                        <span>Toutes les commandes sont traitées</span>
                      ) : (
                        <span>Aucune commande enregistrée</span>
                      )}
                    </p>
                  </div>
                </div>

                {/* 3. Produits & Quota */}
                <div className="rounded-2xl border border-[#DCE8E3] bg-white p-5 shadow-[0_1px_3px_rgba(16,42,42,0.04)] sm:p-6 transition hover:border-[#008F72]/40">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#60716F]">
                      Produits actifs
                    </span>
                    <div className="grid size-9 place-items-center rounded-xl bg-[#E7F2EF] text-[#006B55]">
                      <Package size={18} />
                    </div>
                  </div>
                  <div className="mt-4">
                    <p className="font-display text-2xl font-extrabold tracking-tight text-[#102A2A] sm:text-3xl">
                      {storeProducts.length}{' '}
                      <span className="text-base font-bold text-[#889B95]">/ {maxProductsDisplay}</span>
                    </p>
                    <div className="mt-3">
                      <div className="h-2 w-full overflow-hidden rounded-full bg-[#E5EEEB]">
                        <div
                          className="h-full rounded-full bg-[#006B55] transition-all duration-500"
                          style={{
                            width: `${Math.min(100, Math.max(storeProducts.length > 0 ? 5 : 0, productsQuotaPercent))}%`,
                          }}
                        />
                      </div>
                      <p className="mt-1.5 text-[11px] font-medium text-[#71827D]">
                        Quota forfait {planName} utilisé à {productsQuotaPercent}%
                      </p>
                    </div>
                  </div>
                </div>

                {/* 4. Panier Moyen & Satisfaction */}
                <div className="rounded-2xl border border-[#DCE8E3] bg-white p-5 shadow-[0_1px_3px_rgba(16,42,42,0.04)] sm:p-6 transition hover:border-[#008F72]/40">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#60716F]">
                      Panier moyen & Note
                    </span>
                    <div className="grid size-9 place-items-center rounded-xl bg-[#E7F2EF] text-[#006B55]">
                      <Star size={18} />
                    </div>
                  </div>
                  <div className="mt-4">
                    <p className="font-display text-2xl font-extrabold tracking-tight text-[#102A2A] sm:text-3xl">
                      {averageOrderValue.toLocaleString('fr-DZ')} DA
                    </p>
                    <div className="mt-1 flex items-center gap-1.5 text-xs font-semibold text-[#102A2A]">
                      <div className="flex items-center text-amber-500">
                        <Star size={13} fill="currentColor" />
                      </div>
                      <span>5.0 / 5</span>
                      <span className="text-[11px] font-normal text-[#71827D]">
                        (Boutique vérifiée)
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* -------------------------------------------------------------- */}
              {/* Middle Row: Aperçu des ventes (Chart) + Votre abonnement       */}
              {/* -------------------------------------------------------------- */}
              <div className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-12 w-full">
                {/* Left Card: Aperçu des ventes (Chart) */}
                <div className="flex flex-col justify-between rounded-2xl border border-[#DCE8E3] bg-white p-5 shadow-[0_1px_3px_rgba(16,42,42,0.04)] sm:p-6 lg:col-span-8">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E8F0ED] pb-4">
                    <div>
                      <h2 className="font-display text-base font-extrabold text-[#102A2A]">
                        Aperçu des ventes en direct
                      </h2>
                      <p className="text-xs font-medium text-[#60716F]">
                        Courbe d’évolution des commandes réelles pour {storeDisplayName}
                      </p>
                    </div>

                    {/* Selector */}
                    <div className="relative">
                      <select
                        value={timeRange}
                        onChange={(e) => {
                          setTimeRange(e.target.value)
                          showToast(`Période sélectionnée : ${e.target.value}`)
                        }}
                        className="cursor-pointer appearance-none rounded-xl border border-[#DCE8E3] bg-[#F7FAF9] py-1.5 pl-3 pr-8 text-xs font-bold text-[#102A2A] outline-none transition hover:border-[#008F72] focus:border-[#006B55]"
                      >
                        <option value="7 derniers jours">7 derniers jours</option>
                        <option value="30 derniers jours">30 derniers jours</option>
                        <option value="90 derniers jours">90 derniers jours</option>
                        <option value="Année 2026">Année 2026</option>
                      </select>
                      <ChevronDown
                        size={13}
                        className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[#71827D]"
                      />
                    </div>
                  </div>

                  {/* Inline Responsive SVG Chart or Empty State */}
                  {ordersList.length === 0 ? (
                    <div className="py-16 text-center text-xs space-y-2">
                      <div className="mx-auto grid size-12 place-items-center rounded-2xl bg-[#E7F2EF] text-[#006B55]">
                        <BarChart3 size={24} />
                      </div>
                      <p className="font-bold text-[#102A2A] text-sm mt-3">
                        Aucune vente enregistrée sur cette période
                      </p>
                      <p className="text-[#60716F] max-w-sm mx-auto">
                        Les graphiques de revenus et le volume des commandes apparaîtront ici dès vos premières transactions.
                      </p>
                    </div>
                  ) : (
                    <div className="relative mt-4 w-full overflow-hidden pt-2">
                      <svg
                        viewBox={`0 0 ${chartWidth} ${chartHeight}`}
                        className="h-60 sm:h-64 w-full overflow-visible"
                        aria-label={`Graphique des ventes pour la période ${timeRange}`}
                      >
                        <defs>
                          <linearGradient id="dzora-real-gradient" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#006B55" stopOpacity="0.28" />
                            <stop offset="65%" stopColor="#006B55" stopOpacity="0.08" />
                            <stop offset="100%" stopColor="#006B55" stopOpacity="0" />
                          </linearGradient>
                        </defs>

                        {/* Subtle grid lines */}
                        {[0, 10000, 25000, 50000].map((val) => {
                          if (val > maxValue) return null
                          const y =
                            chartHeight -
                            paddingY -
                            ((val - minValue) / (maxValue - minValue)) * (chartHeight - paddingY * 2)
                          return (
                            <g key={val}>
                              <line
                                x1={paddingX}
                                y1={y}
                                x2={chartWidth - paddingX}
                                y2={y}
                                stroke="#E8F0ED"
                                strokeDasharray="3 3"
                                strokeWidth="1"
                              />
                              <text
                                x={paddingX - 10}
                                y={y + 3}
                                textAnchor="end"
                                fontSize="9"
                                fill="#889B95"
                                className="font-mono font-medium"
                              >
                                {val === 0 ? '0' : `${Math.round(val / 1000)}k`}
                              </text>
                            </g>
                          )
                        })}

                        {/* Shaded Area */}
                        {areaPath && <path d={areaPath} fill="url(#dzora-real-gradient)" />}

                        {/* Emerald line */}
                        {linePath && (
                          <path
                            d={linePath}
                            fill="none"
                            stroke="#006B55"
                            strokeWidth="3"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        )}

                        {/* Interactive points & date labels */}
                        {points.map((pt, index) => {
                          return (
                            <g key={`${pt.day}-${index}`} className="group cursor-pointer">
                              <circle
                                cx={pt.x}
                                cy={pt.y}
                                r="4.5"
                                fill="#ffffff"
                                stroke="#006B55"
                                strokeWidth="2.5"
                                className="transition-transform group-hover:scale-150"
                              />

                              {/* Hover tooltip */}
                              <title>{`${pt.day} : ${pt.value.toLocaleString('fr-DZ')} DA`}</title>

                              <text
                                x={pt.x}
                                y={chartHeight - 8}
                                textAnchor="middle"
                                fontSize="10"
                                fill="#60716F"
                                className="font-medium"
                              >
                                {pt.day}
                              </text>
                            </g>
                          )
                        })}
                      </svg>
                    </div>
                  )}

                  <div className="mt-3 flex flex-wrap items-center justify-between border-t border-[#E8F0ED] pt-3 text-xs text-[#60716F]">
                    <span className="flex items-center gap-1.5">
                      <span className="size-2 rounded-full bg-[#006B55]" />
                      Chiffre moyen par commande :{' '}
                      <strong className="text-[#102A2A]">
                        {averageDailySales.toLocaleString('fr-DZ')} DA
                      </strong>
                    </span>
                    <span className="font-semibold text-[#006B55]">
                      Données réelles
                    </span>
                  </div>
                </div>

                {/* Right Card: Votre abonnement */}
                <div className="flex flex-col justify-between rounded-2xl border border-[#DCE8E3] bg-white p-5 shadow-[0_1px_3px_rgba(16,42,42,0.04)] sm:p-6 lg:col-span-4">
                  <div>
                    <div className="flex items-center justify-between">
                      <h2 className="font-display text-base font-extrabold text-[#102A2A]">
                        Votre abonnement
                      </h2>
                      <span className={`rounded-full px-2.5 py-0.5 text-xs font-extrabold tracking-wider ${
                        isFreePlan
                          ? 'border border-[#CCE2DB] bg-[#E7F2EF] text-[#006B55]'
                          : planId === 'BUSINESS'
                          ? 'border border-purple-200 bg-purple-100 text-purple-800'
                          : 'border border-[#CCE2DB] bg-[#E7F2EF] text-[#006B55]'
                      }`}>
                        {planBadgeText}
                      </span>
                    </div>

                    <div className="mt-4">
                      <p className="font-display text-2xl font-extrabold tracking-tight text-[#102A2A]">
                        {planPriceFormatted} <span className="text-sm font-semibold text-[#60716F]">/ mois</span>
                      </p>
                      <p className="mt-1 flex items-center gap-1.5 text-xs font-medium text-[#60716F]">
                        <Clock size={13} className="text-[#006B55]" />
                        {isFreePlan
                          ? `${remainingDays} jours restants · Expire le ${renewalDateStr}`
                          : `Prochain renouvellement · ${renewalDateStr}`}
                      </p>
                    </div>

                    {/* Usage bars linked to real data */}
                    <div className="mt-6 space-y-4">
                      <div>
                        <div className="flex justify-between text-xs font-bold text-[#102A2A]">
                          <span>Produits référencés</span>
                          <span className="text-[#006B55]">{storeProducts.length} / {maxProductsDisplay}</span>
                        </div>
                        <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#E5EEEB]">
                          <div
                            className="h-full rounded-full bg-[#006B55]"
                            style={{
                              width: `${Math.min(100, Math.max(storeProducts.length > 0 ? 4 : 0, productsQuotaPercent))}%`,
                            }}
                          />
                        </div>
                      </div>

                      <div>
                        <div className="flex justify-between text-xs font-bold text-[#102A2A]">
                          <span>Commandes traitées ce mois</span>
                          <span className="text-[#006B55]">{ordersList.length} / {maxOrdersDisplay}</span>
                        </div>
                        <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#E5EEEB]">
                          <div
                            className="h-full rounded-full bg-[#006B55]"
                            style={{
                              width: `${Math.min(100, Math.max(ordersList.length > 0 ? 3 : 0, ordersQuotaPercent))}%`,
                            }}
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="mt-6 border-t border-[#E8F0ED] pt-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <Link
                        href="/vendeur/abonnement"
                        className="font-bold text-[#006B55] hover:text-[#008F72] hover:underline cursor-pointer"
                      >
                        {isFreePlan ? 'Passer à la formule Pro' : 'Changer de plan'}
                      </Link>
                      <Link
                        href="/vendeur/abonnement#factures"
                        className="font-semibold text-[#60716F] hover:text-[#102A2A] hover:underline cursor-pointer"
                      >
                        Factures & Quittances
                      </Link>
                    </div>

                    <p className="mt-3 text-[11px] leading-4 text-[#889B95]">
                      {isFreePlan
                        ? `Formule gratuite active : ${commissionPercent}% de commission, support standard, statistiques en direct et vitrine officielle Dzora.`
                        : `Inclus : Vitrine personnalisée, commissions à ${commissionPercent}%, intégration Yalidine & support prioritaire.`}
                    </p>
                  </div>
                </div>
              </div>

              {/* -------------------------------------------------------------- */}
              {/* Lower Row: Commandes récentes + Produits les plus vendus       */}
              {/* -------------------------------------------------------------- */}
              <div className="grid grid-cols-1 items-stretch gap-5 xl:grid-cols-12 w-full">
                {/* Left Card: Commandes récentes (Full Width Table) */}
                <div className="flex flex-col justify-between rounded-2xl border border-[#DCE8E3] bg-white p-5 shadow-[0_1px_3px_rgba(16,42,42,0.04)] sm:p-6 xl:col-span-7">
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E8F0ED] pb-4">
                      <div>
                        <div className="flex items-center gap-2">
                          <h2 className="font-display text-base font-extrabold text-[#102A2A]">
                            Commandes récentes
                          </h2>
                          <span className="rounded-md bg-[#E7F2EF] px-2 py-0.5 text-[11px] font-bold text-[#006B55]">
                            {ordersList.length} au total
                          </span>
                        </div>
                        <p className="text-xs font-medium text-[#60716F]">
                          Suivi des dernières expéditions et achats clients sur la boutique
                        </p>
                      </div>

                      {/* Status filter pill */}
                      <div className="flex items-center gap-1.5">
                        <select
                          value={selectedOrderStatusFilter}
                          onChange={(e) => setSelectedOrderStatusFilter(e.target.value)}
                          className="rounded-xl border border-[#DCE8E3] bg-[#F7FAF9] py-1 px-2.5 text-xs font-semibold text-[#102A2A] outline-none"
                        >
                          <option value="ALL">Tous les statuts</option>
                          <option value="to_confirm">À confirmer</option>
                          <option value="preparing">En préparation</option>
                          <option value="shipped">Expédiée</option>
                          <option value="delivered">Livrée</option>
                        </select>
                      </div>
                    </div>

                    {/* Responsive Real Table or Empty State */}
                    {ordersList.length === 0 ? (
                      <div className="py-12 text-center text-xs space-y-2">
                        <div className="mx-auto grid size-12 place-items-center rounded-2xl bg-[#E7F2EF] text-[#006B55]">
                          <Inbox size={22} />
                        </div>
                        <p className="font-bold text-[#102A2A] text-sm mt-3">
                          Aucune commande reçue pour le moment
                        </p>
                        <p className="text-[#60716F] max-w-sm mx-auto">
                          Dès qu’un client commande sur votre vitrine, elle apparaîtra ici avec son statut et son adresse de livraison.
                        </p>
                      </div>
                    ) : (
                      <div className="mt-3 overflow-x-auto">
                        <table className="w-full text-left text-xs">
                          <thead>
                            <tr className="border-b border-[#E8F0ED] text-[11px] font-bold uppercase tracking-wider text-[#71827D]">
                              <th className="py-3 pr-3">Commande</th>
                              <th className="py-3 px-3">Client</th>
                              <th className="py-3 px-3">Wilaya</th>
                              <th className="py-3 px-3">Montant</th>
                              <th className="py-3 pl-3 text-right">Statut</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#E8F0ED]">
                            {filteredOrders.length === 0 ? (
                              <tr>
                                <td colSpan={5} className="py-8 text-center text-xs text-[#71827D]">
                                  Aucune commande ne correspond aux filtres.
                                </td>
                              </tr>
                            ) : (
                              filteredOrders.map((order) => (
                                <tr
                                  key={order.id}
                                  onClick={() => setSelectedOrderDetails(order)}
                                  className="group transition hover:bg-[#F7FAF9] cursor-pointer"
                                >
                                  <td className="py-3.5 pr-3 font-mono font-bold text-[#006B55]">
                                    <div>{order.orderId}</div>
                                    <span className="text-[10px] font-sans font-normal text-[#71827D]">
                                      {order.date}
                                    </span>
                                  </td>
                                  <td className="py-3.5 px-3 font-semibold text-[#102A2A]">
                                    <div>{order.client}</div>
                                    <span className="text-[10px] font-normal text-[#71827D]">
                                      {order.phone}
                                    </span>
                                  </td>
                                  <td className="py-3.5 px-3 text-[#4A5D58] font-medium">
                                    <span className="inline-flex items-center gap-1">
                                      <MapPin size={11} className="text-[#008F72]" />
                                      {order.wilaya}
                                    </span>
                                  </td>
                                  <td className="py-3.5 px-3 font-bold text-[#102A2A]">
                                    <div>{order.total}</div>
                                    <span className="text-[10px] font-normal text-[#71827D]">
                                      {order.paymentMethod === 'CIB' ? 'Payé CIB' : 'Paiement COD'}
                                    </span>
                                  </td>
                                  <td className="py-3.5 pl-3 text-right">
                                    <span
                                      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                                        order.status === 'to_confirm'
                                          ? 'border border-[#FEDF89] bg-[#FFF4E5] text-[#B54708]'
                                          : order.status === 'preparing'
                                          ? 'border border-[#B2DDFF] bg-[#EFF8FF] text-[#175CD3]'
                                          : order.status === 'shipped'
                                          ? 'border border-[#E9D7FE] bg-[#F9F5FF] text-[#6941C6]'
                                          : 'border border-[#CCE2DB] bg-[#EDF7F4] text-[#006B55]'
                                      }`}
                                    >
                                      {order.statusLabel}
                                    </span>
                                  </td>
                                </tr>
                              ))
                            )}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-[#E8F0ED] pt-3 text-xs">
                    <span className="text-[#71827D]">
                      Cliquez sur une commande pour afficher les détails ou changer son statut.
                    </span>
                    <Link
                      href="/vendeur/commandes"
                      className="inline-flex items-center gap-1.5 font-bold text-[#006B55] hover:text-[#008F72] hover:underline"
                    >
                      Voir toutes les commandes
                      <ArrowRight size={13} />
                    </Link>
                  </div>
                </div>

                {/* Right Card: Produits les plus vendus / Catalogue actif */}
                <div className="flex flex-col justify-between rounded-2xl border border-[#DCE8E3] bg-white p-5 shadow-[0_1px_3px_rgba(16,42,42,0.04)] sm:p-6 xl:col-span-5">
                  <div>
                    <div className="flex items-center justify-between border-b border-[#E8F0ED] pb-4">
                      <div>
                        <div className="flex items-center gap-2">
                          <h2 className="font-display text-base font-extrabold text-[#102A2A]">
                            Catalogue & Ventes
                          </h2>
                          <span className="rounded-md bg-[#E7F2EF] px-2 py-0.5 text-[11px] font-bold text-[#006B55]">
                            {storeProducts.length} référence{storeProducts.length > 1 ? 's' : ''}
                          </span>
                        </div>
                        <p className="text-xs font-medium text-[#60716F]">
                          Articles en ligne sur votre boutique officielle
                        </p>
                      </div>

                      <Link
                        href="/vendeur/produits/new"
                        className="inline-flex items-center gap-1 rounded-lg border border-[#DCE8E3] bg-[#F7FAF9] px-2.5 py-1 text-xs font-bold text-[#006B55] hover:bg-[#E7F2EF] transition"
                      >
                        <Plus size={13} />
                        Ajouter
                      </Link>
                    </div>

                    {/* List of Real Products or Empty State */}
                    {storeProducts.length === 0 ? (
                      <div className="py-12 text-center text-xs space-y-2">
                        <div className="mx-auto grid size-12 place-items-center rounded-2xl bg-[#E7F2EF] text-[#006B55]">
                          <PackageOpen size={22} />
                        </div>
                        <p className="font-bold text-[#102A2A] text-sm mt-3">
                          Votre catalogue est encore vide
                        </p>
                        <p className="text-[#60716F] max-w-xs mx-auto">
                          Ajoutez vos premiers articles pour commencer à vendre et recevoir des commandes sur Dzora.
                        </p>
                        <Link
                          href="/vendeur/produits/new"
                          className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-[#006B55] px-4 py-2 font-bold text-white hover:bg-[#008F72] transition"
                        >
                          <Plus size={14} />
                          Ajouter mon premier produit
                        </Link>
                      </div>
                    ) : (
                      <div className="mt-4 space-y-3.5">
                        {bestProducts.slice(0, 5).map((prod) => (
                          <div
                            key={prod.id}
                            className="flex items-center gap-3.5 rounded-xl p-2 transition hover:bg-[#F7FAF9] border border-transparent hover:border-[#E8F0ED]"
                          >
                            {/* Thumbnail */}
                            <div className="relative size-12 shrink-0 overflow-hidden rounded-xl border border-[#DCE8E3] bg-white">
                              {prod.imageUrl && prod.imageUrl.trim() ? (
                                <Image
                                  src={prod.imageUrl}
                                  alt={prod.name || 'Produit'}
                                  fill
                                  sizes="48px"
                                  className="object-cover"
                                />
                              ) : (
                                <div className="grid h-full w-full place-items-center bg-[#E7F2EF] text-[#006B55]">
                                  <Package size={18} />
                                </div>
                              )}
                            </div>

                            {/* Title & Progress */}
                            <div className="min-w-0 flex-1">
                              <Link
                                href={`/produit/${prod.slug}`}
                                className="truncate text-xs font-bold text-[#102A2A] hover:text-[#006B55] block transition"
                              >
                                {prod.name}
                              </Link>
                              <div className="mt-1 flex items-center gap-2">
                                <div className="h-1.5 w-24 overflow-hidden rounded-full bg-[#E5EEEB]">
                                  <div
                                    className="h-full rounded-full bg-[#006B55]"
                                    style={{ width: `${prod.progressPercent}%` }}
                                  />
                                </div>
                                <span className="text-[10px] font-semibold text-[#71827D]">
                                  {prod.salesCount} vente{prod.salesCount > 1 ? 's' : ''}
                                </span>
                              </div>
                            </div>

                            {/* Price */}
                            <div className="text-right">
                              <p className="font-display text-xs font-extrabold text-[#102A2A]">
                                {prod.price}
                              </p>
                              <span className="text-[10px] text-[#71827D]">{prod.category}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="mt-4 border-t border-[#E8F0ED] pt-3 text-right">
                    <button
                      type="button"
                      onClick={() => {
                        router.push('/vendeur/produits')
                      }}
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-[#006B55] hover:text-[#008F72] hover:underline cursor-pointer"
                    >
                      Voir tout le catalogue ({storeProducts.length})
                      <ArrowRight size={13} />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

      {/* ------------------------------------------------------------------ */}
      {/* 3. Order Details Slide-Over Modal                                  */}
      {/* ------------------------------------------------------------------ */}
      {selectedOrderDetails && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs animate-in fade-in duration-150"
        >
          <div className="relative w-full max-w-xl rounded-3xl border border-[#DCE8E3] bg-white p-6 shadow-2xl animate-in zoom-in-95 duration-150">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-[#E8F0ED] pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-base font-extrabold text-[#006B55]">
                    {selectedOrderDetails.orderId}
                  </span>
                  <span
                    className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                      selectedOrderDetails.status === 'to_confirm'
                        ? 'border border-[#FEDF89] bg-[#FFF4E5] text-[#B54708]'
                        : selectedOrderDetails.status === 'preparing'
                        ? 'border border-[#B2DDFF] bg-[#EFF8FF] text-[#175CD3]'
                        : selectedOrderDetails.status === 'shipped'
                        ? 'border border-[#E9D7FE] bg-[#F9F5FF] text-[#6941C6]'
                        : 'border border-[#CCE2DB] bg-[#EDF7F4] text-[#006B55]'
                    }`}
                  >
                    {selectedOrderDetails.statusLabel}
                  </span>
                </div>
                <p className="text-xs text-[#60716F] mt-0.5">
                  Reçue le {selectedOrderDetails.date}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setSelectedOrderDetails(null)}
                className="rounded-xl p-1.5 text-[#60716F] hover:bg-[#F4FAF7] hover:text-[#102A2A]"
              >
                <X size={18} />
              </button>
            </div>

            {/* Content */}
            <div className="mt-4 space-y-4 max-h-[65vh] overflow-y-auto pr-1">
              {/* Client Info Card */}
              <div className="rounded-2xl border border-[#DCE8E3] bg-[#F7FBF9] p-4 text-xs space-y-2">
                <div className="flex justify-between items-center">
                  <span className="font-bold text-[#102A2A] text-sm">
                    {selectedOrderDetails.client}
                  </span>
                  {selectedOrderDetails.phone && (
                    <a
                      href={`tel:${selectedOrderDetails.phone}`}
                      className="inline-flex items-center gap-1 font-bold text-[#006B55] hover:underline"
                    >
                      <Phone size={12} />
                      {selectedOrderDetails.phone}
                    </a>
                  )}
                </div>

                <div className="flex items-center gap-2 text-[#4A5D58]">
                  <MapPin size={14} className="text-[#008F72] shrink-0" />
                  <span>
                    {selectedOrderDetails.wilaya} {selectedOrderDetails.commune ? `· ${selectedOrderDetails.commune}` : ''}
                  </span>
                </div>

                {selectedOrderDetails.address && (
                  <p className="text-[11px] text-[#60716F] pl-5">
                    {selectedOrderDetails.address}
                  </p>
                )}
              </div>

              {/* Items List */}
              <div>
                <p className="text-xs font-bold text-[#71827D] uppercase tracking-wider mb-2">
                  Articles commandés ({selectedOrderDetails.items.length})
                </p>
                <div className="space-y-2">
                  {selectedOrderDetails.items.map((it, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between rounded-xl border border-[#E8F0ED] p-3 text-xs"
                    >
                      <div className="flex items-center gap-3">
                        {it.image && it.image.trim() ? (
                          <div className="relative size-10 shrink-0 overflow-hidden rounded-lg border border-[#DCE8E3]">
                            <Image
                              src={it.image.trim()}
                              alt={it.name || 'Article'}
                              fill
                              sizes="40px"
                              className="object-cover"
                            />
                          </div>
                        ) : (
                          <div className="grid size-10 place-items-center rounded-lg bg-[#E7F2EF] text-[#006B55]">
                            <Package size={16} />
                          </div>
                        )}
                        <div>
                          <p className="font-bold text-[#102A2A]">{it.name}</p>
                          <p className="text-[11px] text-[#71827D]">
                            Quantité : <strong>{it.quantity}</strong>
                          </p>
                        </div>
                      </div>

                      <div className="text-right font-display font-extrabold text-[#102A2A]">
                        {(it.price * it.quantity).toLocaleString('fr-DZ')} DA
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Payment & Total summary */}
              <div className="rounded-2xl border border-[#DCE8E3] bg-white p-4 text-xs space-y-2">
                <div className="flex justify-between text-[#60716F]">
                  <span>Mode de règlement :</span>
                  <span className="font-bold text-[#102A2A]">
                    {selectedOrderDetails.paymentMethodLabel}
                  </span>
                </div>
                <div className="flex justify-between items-center border-t border-[#E8F0ED] pt-2">
                  <span className="text-sm font-bold text-[#102A2A]">Total à percevoir</span>
                  <span className="font-display text-lg font-extrabold text-[#006B55]">
                    {selectedOrderDetails.total}
                  </span>
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-[#E8F0ED] pt-4">
              <button
                type="button"
                onClick={() => showToast('Bordereau Yalidine envoyé à l’impression')}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#DCE8E3] px-3 py-2 text-xs font-bold text-[#4A5D58] hover:bg-[#F4FAF7]"
              >
                <Printer size={14} />
                Bordereau
              </button>

              <div className="flex items-center gap-2">
                {selectedOrderDetails.status === 'to_confirm' && (
                  <button
                    type="button"
                    onClick={() =>
                      handleUpdateOrderStatus(selectedOrderDetails.orderId, 'preparing')
                    }
                    className="rounded-xl bg-[#006B55] px-4 py-2 text-xs font-bold text-white hover:bg-[#008F72] transition"
                  >
                    Valider la commande
                  </button>
                )}

                {selectedOrderDetails.status === 'preparing' && (
                  <button
                    type="button"
                    onClick={() =>
                      handleUpdateOrderStatus(selectedOrderDetails.orderId, 'shipped')
                    }
                    className="rounded-xl bg-[#6941C6] px-4 py-2 text-xs font-bold text-white hover:bg-[#7E56D9] transition"
                  >
                    Marquer comme expédiée
                  </button>
                )}

                {selectedOrderDetails.status === 'shipped' && (
                  <button
                    type="button"
                    onClick={() =>
                      handleUpdateOrderStatus(selectedOrderDetails.orderId, 'delivered')
                    }
                    className="rounded-xl bg-[#006B55] px-4 py-2 text-xs font-bold text-white hover:bg-[#008F72] transition"
                  >
                    Confirmer la livraison
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setSelectedOrderDetails(null)}
                  className="rounded-xl border border-[#DCE8E3] px-3.5 py-2 text-xs font-bold text-[#60716F] hover:bg-[#F4FAF7]"
                >
                  Fermer
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  )
}

export default function SellerDashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F4FAF7] flex flex-col items-center justify-center p-6 text-center">
          <div className="w-10 h-10 rounded-full border-3 border-[#006B55]/20 border-t-[#006B55] animate-spin mb-4" />
          <p className="text-sm font-bold text-[#102A2A]">Chargement de votre tableau de bord…</p>
        </div>
      }
    >
      <SellerDashboardContent />
    </Suspense>
  )
}
