'use client'

import React, { useState, useEffect, useMemo, useCallback } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import {
  ShoppingCart,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  Truck,
  Check,
  X,
  Eye,
  RefreshCw,
  Printer,
  Phone,
  MapPin,
  Calendar,
  CreditCard,
  Download,
  AlertCircle,
  Package,
  ArrowUpDown,
  ExternalLink,
  ChevronDown,
  ChevronRight,
  TrendingUp,
  Inbox,
  User,
} from 'lucide-react'
import { useSellerDashboard } from '@/components/seller-layout-shell'
import {
  getClientOrders,
  updateClientOrderStatusInStorage,
  type ClientOrder,
} from '@/lib/client-account'
import { api } from '@/lib/api'

export type OrderStatus = 'to_confirm' | 'preparing' | 'shipped' | 'delivered' | 'cancelled'

export interface SellerOrderItem {
  id: string
  orderId: string
  client: string
  phone: string
  wilaya: string
  commune: string
  address: string
  total: string
  totalRaw: number
  status: OrderStatus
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

interface SellerOrdersManagerProps {
  storeName: string
  storeSlug: string
}

const STATUS_LABELS: Record<OrderStatus, string> = {
  to_confirm: 'À confirmer',
  preparing: 'En préparation',
  shipped: 'Expédiée',
  delivered: 'Livrée',
  cancelled: 'Annulée',
}

const STATUS_BADGE_STYLES: Record<OrderStatus, { bg: string; text: string; dot: string; border: string }> = {
  to_confirm: {
    bg: 'bg-amber-50',
    text: 'text-amber-800',
    dot: 'bg-amber-500',
    border: 'border-amber-200',
  },
  preparing: {
    bg: 'bg-blue-50',
    text: 'text-blue-800',
    dot: 'bg-blue-500',
    border: 'border-blue-200',
  },
  shipped: {
    bg: 'bg-indigo-50',
    text: 'text-indigo-800',
    dot: 'bg-indigo-500',
    border: 'border-indigo-200',
  },
  delivered: {
    bg: 'bg-emerald-50',
    text: 'text-emerald-800',
    dot: 'bg-emerald-500',
    border: 'border-emerald-200',
  },
  cancelled: {
    bg: 'bg-gray-100',
    text: 'text-gray-700',
    dot: 'bg-gray-400',
    border: 'border-gray-200',
  },
}

export function SellerOrdersManager({ storeName, storeSlug }: SellerOrdersManagerProps) {
  const { showToast, setPendingOrdersCount } = useSellerDashboard()

  const [orders, setOrders] = useState<SellerOrderItem[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)

  // Filters & Search
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedStatusTab, setSelectedStatusTab] = useState<'ALL' | OrderStatus>('ALL')
  const [selectedWilaya, setSelectedWilaya] = useState<string>('ALL')
  const [sortBy, setSortBy] = useState<'date_desc' | 'date_asc' | 'total_desc' | 'total_asc'>('date_desc')

  // Selected order for detailed modal
  const [selectedOrder, setSelectedOrder] = useState<SellerOrderItem | null>(null)

  // Load orders from client checkout and vendor storage
  const loadOrders = useCallback(() => {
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
              : co.status === 'CANCELLED'
              ? 'cancelled'
              : 'to_confirm',
          statusLabel: co.statusLabel || STATUS_LABELS[co.status === 'CONFIRMED' ? 'preparing' : 'to_confirm'],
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

    setOrders(storedOrders)
    setIsLoading(false)

    // Update pending counter in context
    const pendingCount = storedOrders.filter((o) => o.status === 'to_confirm').length
    setPendingOrdersCount(pendingCount)
  }, [storeSlug, setPendingOrdersCount])

  useEffect(() => {
    loadOrders()

    const onOrdersUpdated = () => {
      loadOrders()
    }

    window.addEventListener('dzora-seller-orders-updated', onOrdersUpdated)
    window.addEventListener('storage', onOrdersUpdated)

    return () => {
      window.removeEventListener('dzora-seller-orders-updated', onOrdersUpdated)
      window.removeEventListener('storage', onOrdersUpdated)
    }
  }, [loadOrders])

  const handleManualRefresh = () => {
    setIsRefreshing(true)
    loadOrders()
    setTimeout(() => {
      setIsRefreshing(false)
      showToast('Commandes actualisées avec succès')
    }, 400)
  }

  // Update order status and persist
  const handleUpdateStatus = (orderId: string, newStatus: OrderStatus) => {
    const targetOrder = orders.find((o) => o.orderId === orderId)
    const shouldRecordCodSale =
      newStatus === 'delivered' &&
      targetOrder &&
      targetOrder.paymentMethod === 'COD' &&
      !(targetOrder as any).saleRecorded

    const updated = orders.map((o) =>
      o.orderId === orderId
        ? {
            ...o,
            status: newStatus,
            statusLabel: STATUS_LABELS[newStatus],
            ...(shouldRecordCodSale ? { saleRecorded: true } : {}),
          }
        : o
    )

    setOrders(updated)

    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem(`dzora_seller_orders_${storeSlug}`, JSON.stringify(updated))
        const clientStatusMap: Record<OrderStatus, ClientOrder['status']> = {
          to_confirm: 'PENDING',
          preparing: 'CONFIRMED',
          shipped: 'SHIPPED',
          delivered: 'DELIVERED',
          cancelled: 'CANCELLED',
        }
        updateClientOrderStatusInStorage(
          orderId,
          clientStatusMap[newStatus],
          STATUS_LABELS[newStatus]
        )
        window.dispatchEvent(new Event('dzora-seller-orders-updated'))
      } catch {
        // Storage fallback
      }
    }

    if (shouldRecordCodSale && targetOrder.items?.length) {
      void api.seller
        .recordProductSale(
          targetOrder.items.map((it: any) => ({
            productId: it.productId || it.id,
            slug: it.slug,
            name: it.name,
            quantity: it.quantity || 1,
          }))
        )
        .catch(() => {})
    }

    if (selectedOrder && selectedOrder.orderId === orderId) {
      setSelectedOrder((prev) =>
        prev
          ? {
              ...prev,
              status: newStatus,
              statusLabel: STATUS_LABELS[newStatus],
            }
          : null
      )
    }

    const pending = updated.filter((o) => o.status === 'to_confirm').length
    setPendingOrdersCount(pending)

    showToast(`Commande ${orderId} passée à : « ${STATUS_LABELS[newStatus]} »`)
  }

  // Compute metrics
  const totalOrdersCount = orders.length
  const toConfirmCount = useMemo(() => orders.filter((o) => o.status === 'to_confirm').length, [orders])
  const preparingCount = useMemo(() => orders.filter((o) => o.status === 'preparing').length, [orders])
  const shippedCount = useMemo(() => orders.filter((o) => o.status === 'shipped').length, [orders])
  const deliveredCount = useMemo(() => orders.filter((o) => o.status === 'delivered').length, [orders])
  const cancelledCount = useMemo(() => orders.filter((o) => o.status === 'cancelled').length, [orders])

  const totalRevenue = useMemo(() => {
    return orders
      .filter((o) => o.status !== 'cancelled')
      .reduce((acc, curr) => acc + curr.totalRaw, 0)
  }, [orders])

  // Extract unique Wilayas
  const uniqueWilayas = useMemo(() => {
    const set = new Set<string>()
    orders.forEach((o) => {
      if (o.wilaya && o.wilaya.trim()) set.add(o.wilaya.trim())
    })
    return Array.from(set).sort()
  }, [orders])

  // Filtered & Sorted orders
  const filteredOrders = useMemo(() => {
    let result = [...orders]

    // Status filter
    if (selectedStatusTab !== 'ALL') {
      result = result.filter((o) => o.status === selectedStatusTab)
    }

    // Wilaya filter
    if (selectedWilaya !== 'ALL') {
      result = result.filter((o) => o.wilaya.toLowerCase() === selectedWilaya.toLowerCase())
    }

    // Search query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim()
      result = result.filter(
        (o) =>
          o.orderId.toLowerCase().includes(q) ||
          o.client.toLowerCase().includes(q) ||
          o.phone.includes(q) ||
          o.wilaya.toLowerCase().includes(q) ||
          o.commune.toLowerCase().includes(q)
      )
    }

    // Sorting
    result.sort((a, b) => {
      if (sortBy === 'date_desc') {
        return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
      }
      if (sortBy === 'date_asc') {
        return new Date(a.createdAt || 0).getTime() - new Date(b.createdAt || 0).getTime()
      }
      if (sortBy === 'total_desc') {
        return b.totalRaw - a.totalRaw
      }
      if (sortBy === 'total_asc') {
        return a.totalRaw - b.totalRaw
      }
      return 0
    })

    return result
  }, [orders, selectedStatusTab, selectedWilaya, searchQuery, sortBy])

  // Export CSV
  const handleExportCSV = () => {
    if (orders.length === 0) {
      showToast('Aucune commande à exporter')
      return
    }

    const headers = ['ID Commande', 'Date', 'Client', 'Téléphone', 'Wilaya', 'Commune', 'Montant DA', 'Statut', 'Paiement']
    const rows = orders.map((o) => [
      o.orderId,
      o.date,
      `"${o.client.replace(/"/g, '""')}"`,
      `"${o.phone}"`,
      `"${o.wilaya}"`,
      `"${o.commune}"`,
      o.totalRaw,
      o.statusLabel,
      o.paymentMethodLabel,
    ])

    const csvContent = 'data:text/csv;charset=utf-8,\uFEFF' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n')
    const encodedUri = encodeURI(csvContent)
    const link = document.createElement('a')
    link.setAttribute('href', encodedUri)
    link.setAttribute('download', `commandes_${storeSlug}_${new Date().toISOString().slice(0, 10)}.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)

    showToast('Export CSV téléchargé')
  }

  // Print delivery slip
  const handlePrintSlip = (order: SellerOrderItem) => {
    const printWindow = window.open('', '_blank', 'width=800,height=800')
    if (!printWindow) return

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Bordereau de livraison - ${order.orderId}</title>
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; padding: 30px; color: #102a2a; }
            .header { display: flex; justify-content: space-between; border-bottom: 2px solid #006B55; padding-bottom: 20px; }
            .brand { font-size: 24px; font-weight: 800; color: #006B55; }
            .subtitle { font-size: 13px; color: #60716F; }
            .info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 30px; margin: 25px 0; }
            .box { background: #f8faf9; padding: 15px; border-radius: 8px; border: 1px solid #e0eae6; }
            .box-title { font-size: 11px; text-transform: uppercase; font-weight: 800; color: #006B55; margin-bottom: 8px; }
            table { width: 100%; border-collapse: collapse; margin-top: 20px; }
            th { text-align: left; background: #006B55; color: white; padding: 10px; font-size: 12px; }
            td { padding: 10px; border-bottom: 1px solid #e0eae6; font-size: 13px; }
            .total-row td { font-weight: 800; font-size: 15px; border-top: 2px solid #006B55; }
            .footer { margin-top: 40px; font-size: 11px; text-align: center; color: #71827d; border-top: 1px dashed #ccd9d5; padding-top: 15px; }
            @media print { body { padding: 0; } button { display: none; } }
          </style>
        </head>
        <body>
          <div class="header">
            <div>
              <div class="brand">DZORA MARKETPLACE</div>
              <div class="subtitle">Bordereau de livraison vendeur officiel · ${storeName}</div>
            </div>
            <div style="text-align: right;">
              <div style="font-size: 18px; font-weight: 800; color: #102A2A;">${order.orderId}</div>
              <div style="font-size: 12px; color: #60716F;">Date : ${order.date}</div>
            </div>
          </div>

          <div class="info-grid">
            <div class="box">
              <div class="box-title">Destinataire (Acheteur)</div>
              <div style="font-size: 15px; font-weight: bold;">${order.client}</div>
              <div style="margin-top: 4px;">Tél : ${order.phone}</div>
              <div style="margin-top: 4px;">${order.address || 'Adresse standard'}</div>
              <div style="font-weight: 600; color: #006B55;">${order.commune ? `${order.commune}, ` : ''}${order.wilaya}</div>
            </div>
            <div class="box">
              <div class="box-title">Expéditeur & Modalités</div>
              <div style="font-size: 15px; font-weight: bold;">${storeName}</div>
              <div style="margin-top: 4px;">Boutique certifiée Dzora</div>
              <div style="margin-top: 4px;">Mode de paiement : <strong>${order.paymentMethodLabel}</strong></div>
              <div style="margin-top: 4px; font-weight: 600;">Montant à encaisser : ${order.total}</div>
            </div>
          </div>

          <table>
            <thead>
              <tr>
                <th>Article</th>
                <th style="text-align: center;">Quantité</th>
                <th style="text-align: right;">Prix Unitaire</th>
                <th style="text-align: right;">Total</th>
              </tr>
            </thead>
            <tbody>
              ${order.items
                .map(
                  (it) => `
                <tr>
                  <td>${it.name}</td>
                  <td style="text-align: center;">${it.quantity}</td>
                  <td style="text-align: right;">${(it.price / it.quantity).toLocaleString('fr-DZ')} DA</td>
                  <td style="text-align: right;">${it.price.toLocaleString('fr-DZ')} DA</td>
                </tr>
              `
                )
                .join('')}
              <tr class="total-row">
                <td colspan="3" style="text-align: right;">Total TTC à régler :</td>
                <td style="text-align: right; color: #006B55;">${order.total}</td>
              </tr>
            </tbody>
          </table>

          <div class="footer">
            Merci d'avoir commandé sur Dzora. En cas de réclamation, contactez le support Dzora ou le vendeur directement.
          </div>

          <script>
            window.onload = function() { window.print(); }
          </script>
        </body>
      </html>
    `)
    printWindow.document.close()
  }

  if (isLoading) {
    return (
      <div className="w-full space-y-6 animate-pulse">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="space-y-2">
            <div className="h-3.5 w-36 rounded bg-[#DCE8E3]" />
            <div className="h-8 w-64 rounded-xl bg-[#DCE8E3]" />
            <div className="h-3.5 w-80 max-w-full rounded bg-[#EAEFEF]" />
          </div>
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-28 rounded-xl bg-[#EAEFEF]" />
            <div className="h-9 w-32 rounded-xl bg-[#E7F2EF]" />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 md:gap-5 w-full">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="rounded-2xl border border-[#DCE8E3] bg-white p-5 sm:p-6 space-y-4">
              <div className="flex justify-between items-center">
                <div className="h-3 w-24 rounded bg-[#EAEFEF]" />
                <div className="size-9 rounded-xl bg-[#E7F2EF]" />
              </div>
              <div className="space-y-2">
                <div className="h-8 w-28 rounded-lg bg-[#DCE8E3]" />
                <div className="h-3 w-36 rounded bg-[#EAEFEF]" />
              </div>
            </div>
          ))}
        </div>

        <div className="rounded-2xl border border-[#DCE8E3] bg-white p-5 space-y-4">
          <div className="flex gap-2">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="h-8 w-24 rounded-xl bg-[#EAEFEF]" />
            ))}
          </div>
          <div className="space-y-3 pt-2">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="flex items-center justify-between gap-4 py-3 border-t border-[#F0F5F3]">
                <div className="h-4 w-28 rounded bg-[#DCE8E3]" />
                <div className="h-4 w-36 rounded bg-[#EAEFEF]" />
                <div className="h-4 w-24 rounded bg-[#DCE8E3]" />
                <div className="h-6 w-20 rounded-full bg-[#E7F2EF]" />
              </div>
            ))}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="w-full space-y-6">
      {/* ------------------------------------------------------------------ */}
      {/* 1. Header & Actions                                                */}
      {/* ------------------------------------------------------------------ */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          {/* Breadcrumb */}
          <div className="flex items-center gap-2 text-xs font-semibold text-[#71827D] mb-1">
            <Link href="/vendeur/dashboard" className="hover:text-[#006B55] transition">
              Tableau de bord
            </Link>
            <ChevronRight size={13} />
            <span className="text-[#102A2A]">Commandes</span>
          </div>

          <div className="flex items-center gap-3">
            <h1 className="font-display text-2xl font-extrabold tracking-[-0.035em] text-[#102A2A] sm:text-3xl">
              Gestion des commandes
            </h1>
            <span className="rounded-full bg-[#E7F2EF] px-2.5 py-0.5 text-xs font-extrabold text-[#006B55]">
              {totalOrdersCount} au total
            </span>
            {toConfirmCount > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 border border-amber-200 px-2.5 py-0.5 text-xs font-extrabold text-amber-900 animate-pulse">
                <AlertCircle size={13} />
                {toConfirmCount} à confirmer
              </span>
            )}
          </div>
          <p className="mt-1 text-sm font-medium text-[#60716F]">
            Suivez en temps réel les commandes de votre boutique Dzora, confirmez les colis et gérez les livraisons.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            type="button"
            onClick={handleManualRefresh}
            disabled={isRefreshing}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#DCE8E3] bg-white px-3.5 py-2 text-xs font-bold text-[#102A2A] shadow-xs hover:bg-[#F7FAF9] transition cursor-pointer disabled:opacity-60"
          >
            <RefreshCw size={14} className={isRefreshing ? 'animate-spin text-[#006B55]' : 'text-[#71827D]'} />
            <span>Actualiser</span>
          </button>

          <button
            type="button"
            onClick={handleExportCSV}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#BBDDD4] bg-[#E7F2EF] px-3.5 py-2 text-xs font-bold text-[#006B55] shadow-xs hover:bg-[#d5eae4] transition cursor-pointer"
          >
            <Download size={14} />
            <span>Exporter CSV</span>
          </button>
        </div>
      </div>

      {/* ------------------------------------------------------------------ */}
      {/* 2. Order Metric Summary Cards (Dzora System)                       */}
      {/* ------------------------------------------------------------------ */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 md:gap-5 w-full">
        {/* Card 1: Total Orders */}
        <div className="rounded-2xl border border-[#DCE8E3] bg-white p-5 shadow-[0_1px_3px_rgba(16,42,42,0.04)] sm:p-6 transition hover:border-[#008F72]/40">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#60716F]">
              Total commandes
            </span>
            <div className="grid size-9 place-items-center rounded-xl bg-[#E7F2EF] text-[#006B55]">
              <ShoppingCart size={18} />
            </div>
          </div>
          <div className="mt-4">
            <p className="font-display text-2xl font-extrabold tracking-tight text-[#102A2A] sm:text-3xl">
              {totalOrdersCount}
            </p>
            <p className="mt-1 text-xs font-medium text-[#71827D]">
              Toutes commandes confondues
            </p>
          </div>
        </div>

        {/* Card 2: To Confirm (Priority) */}
        <div className={`rounded-2xl border p-5 shadow-[0_1px_3px_rgba(16,42,42,0.04)] sm:p-6 transition ${
          toConfirmCount > 0
            ? 'border-amber-300 bg-amber-50/40 hover:border-amber-400'
            : 'border-[#DCE8E3] bg-white hover:border-[#008F72]/40'
        }`}>
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#60716F]">
              À confirmer
            </span>
            <div className={`grid size-9 place-items-center rounded-xl ${
              toConfirmCount > 0 ? 'bg-amber-100 text-amber-700' : 'bg-[#E7F2EF] text-[#006B55]'
            }`}>
              <Clock size={18} />
            </div>
          </div>
          <div className="mt-4">
            <p className={`font-display text-2xl font-extrabold tracking-tight sm:text-3xl ${
              toConfirmCount > 0 ? 'text-amber-900' : 'text-[#102A2A]'
            }`}>
              {toConfirmCount}
            </p>
            <p className="mt-1 text-xs font-semibold text-amber-800">
              {toConfirmCount > 0 ? 'Action requise : valider les commandes' : 'Aucune commande en attente'}
            </p>
          </div>
        </div>

        {/* Card 3: In Transit / Delivered */}
        <div className="rounded-2xl border border-[#DCE8E3] bg-white p-5 shadow-[0_1px_3px_rgba(16,42,42,0.04)] sm:p-6 transition hover:border-[#008F72]/40">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#60716F]">
              Expédiées & Livrées
            </span>
            <div className="grid size-9 place-items-center rounded-xl bg-[#E7F2EF] text-[#006B55]">
              <Truck size={18} />
            </div>
          </div>
          <div className="mt-4">
            <p className="font-display text-2xl font-extrabold tracking-tight text-[#102A2A] sm:text-3xl">
              {shippedCount + deliveredCount}
            </p>
            <p className="mt-1 text-xs font-medium text-[#71827D]">
              {shippedCount} en transit · {deliveredCount} livrées
            </p>
          </div>
        </div>

        {/* Card 4: Total Generated Revenue */}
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
            <p className="mt-1 text-xs font-medium text-[#008F72]">
              Sur les commandes actives
            </p>
          </div>
        </div>
      </div>

      {/* ------------------------------------------------------------------ */}
      {/* 3. Filters & Search Bar                                            */}
      {/* ------------------------------------------------------------------ */}
      <div className="rounded-2xl border border-[#DCE8E3] bg-white p-4 sm:p-5 shadow-[0_1px_3px_rgba(16,42,42,0.04)] space-y-4">
        {/* Status Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
          <button
            type="button"
            onClick={() => setSelectedStatusTab('ALL')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold transition shrink-0 cursor-pointer ${
              selectedStatusTab === 'ALL'
                ? 'bg-[#006B55] text-white shadow-xs'
                : 'bg-[#F4FAF7] text-[#4A5D58] hover:bg-[#E7F2EF] hover:text-[#102A2A]'
            }`}
          >
            <span>Toutes</span>
            <span className={`rounded-full px-1.5 py-0.2 text-[10px] font-bold ${
              selectedStatusTab === 'ALL' ? 'bg-white/20 text-white' : 'bg-[#DCE8E3] text-[#102A2A]'
            }`}>
              {totalOrdersCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setSelectedStatusTab('to_confirm')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold transition shrink-0 cursor-pointer ${
              selectedStatusTab === 'to_confirm'
                ? 'bg-amber-600 text-white shadow-xs'
                : 'bg-amber-50 text-amber-900 hover:bg-amber-100'
            }`}
          >
            <Clock size={13} />
            <span>À confirmer</span>
            <span className={`rounded-full px-1.5 py-0.2 text-[10px] font-bold ${
              selectedStatusTab === 'to_confirm' ? 'bg-white/20 text-white' : 'bg-amber-200 text-amber-950'
            }`}>
              {toConfirmCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setSelectedStatusTab('preparing')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold transition shrink-0 cursor-pointer ${
              selectedStatusTab === 'preparing'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'bg-blue-50 text-blue-900 hover:bg-blue-100'
            }`}
          >
            <Package size={13} />
            <span>En préparation</span>
            <span className={`rounded-full px-1.5 py-0.2 text-[10px] font-bold ${
              selectedStatusTab === 'preparing' ? 'bg-white/20 text-white' : 'bg-blue-200 text-blue-950'
            }`}>
              {preparingCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setSelectedStatusTab('shipped')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold transition shrink-0 cursor-pointer ${
              selectedStatusTab === 'shipped'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-indigo-50 text-indigo-900 hover:bg-indigo-100'
            }`}
          >
            <Truck size={13} />
            <span>Expédiées</span>
            <span className={`rounded-full px-1.5 py-0.2 text-[10px] font-bold ${
              selectedStatusTab === 'shipped' ? 'bg-white/20 text-white' : 'bg-indigo-200 text-indigo-950'
            }`}>
              {shippedCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setSelectedStatusTab('delivered')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold transition shrink-0 cursor-pointer ${
              selectedStatusTab === 'delivered'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'bg-emerald-50 text-emerald-900 hover:bg-emerald-100'
            }`}
          >
            <CheckCircle2 size={13} />
            <span>Livrées</span>
            <span className={`rounded-full px-1.5 py-0.2 text-[10px] font-bold ${
              selectedStatusTab === 'delivered' ? 'bg-white/20 text-white' : 'bg-emerald-200 text-emerald-950'
            }`}>
              {deliveredCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setSelectedStatusTab('cancelled')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold transition shrink-0 cursor-pointer ${
              selectedStatusTab === 'cancelled'
                ? 'bg-gray-700 text-white shadow-xs'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            <X size={13} />
            <span>Annulées</span>
            <span className={`rounded-full px-1.5 py-0.2 text-[10px] font-bold ${
              selectedStatusTab === 'cancelled' ? 'bg-white/20 text-white' : 'bg-gray-300 text-gray-900'
            }`}>
              {cancelledCount}
            </span>
          </button>
        </div>

        {/* Search & Secondary Filter Row */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2 border-t border-[#E8F0ED]">
          {/* Search Input */}
          <div className="relative flex-1 max-w-md">
            <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#71827D]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Rechercher par n° de commande, client, téléphone, wilaya…"
              className="w-full rounded-xl border border-[#DCE8E3] bg-[#F7FAF9] pl-9.5 pr-4 py-2 text-xs font-medium text-[#102A2A] placeholder-[#889B95] outline-none transition focus:border-[#006B55] focus:bg-white"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#71827D] hover:text-[#102A2A]"
              >
                <X size={14} />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            {/* Wilaya Filter */}
            {uniqueWilayas.length > 0 && (
              <div className="relative">
                <select
                  value={selectedWilaya}
                  onChange={(e) => setSelectedWilaya(e.target.value)}
                  className="appearance-none rounded-xl border border-[#DCE8E3] bg-[#F7FAF9] pl-3 pr-8 py-2 text-xs font-bold text-[#102A2A] outline-none transition focus:border-[#006B55] focus:bg-white cursor-pointer"
                >
                  <option value="ALL">Toutes les wilayas</option>
                  {uniqueWilayas.map((w) => (
                    <option key={w} value={w}>
                      {w}
                    </option>
                  ))}
                </select>
                <ChevronDown size={14} className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[#71827D]" />
              </div>
            )}

            {/* Sort Dropdown */}
            <div className="relative">
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className="appearance-none rounded-xl border border-[#DCE8E3] bg-[#F7FAF9] pl-3 pr-8 py-2 text-xs font-bold text-[#102A2A] outline-none transition focus:border-[#006B55] focus:bg-white cursor-pointer"
              >
                <option value="date_desc">Plus récentes d’abord</option>
                <option value="date_asc">Plus anciennes d’abord</option>
                <option value="total_desc">Montant le plus élevé</option>
                <option value="total_asc">Montant le plus faible</option>
              </select>
              <ChevronDown size={14} className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[#71827D]" />
            </div>
          </div>
        </div>
      </div>

      {/* ------------------------------------------------------------------ */}
      {/* 4. Orders Table View                                               */}
      {/* ------------------------------------------------------------------ */}
      <div className="rounded-2xl border border-[#DCE8E3] bg-white shadow-[0_1px_3px_rgba(16,42,42,0.04)] overflow-hidden">
        {isLoading ? (
          <div className="p-12 text-center space-y-3">
            <div className="size-10 rounded-full border-3 border-[#006B55]/20 border-t-[#006B55] animate-spin mx-auto" />
            <p className="text-xs font-bold text-[#102A2A]">Chargement de vos commandes…</p>
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <div className="mx-auto grid size-12 place-items-center rounded-2xl bg-[#E7F2EF] text-[#006B55]">
              <Inbox size={22} />
            </div>
            <h3 className="font-display text-base font-extrabold text-[#102A2A]">
              Aucune commande trouvée
            </h3>
            <p className="text-xs text-[#60716F] max-w-sm mx-auto">
              {searchQuery || selectedStatusTab !== 'ALL' || selectedWilaya !== 'ALL'
                ? 'Aucune commande ne correspond à vos critères de recherche ou de filtre.'
                : 'Votre boutique n’a pas encore reçu de commande. Partagez votre vitrine pour attirer vos premiers clients !'}
            </p>
            {(searchQuery || selectedStatusTab !== 'ALL' || selectedWilaya !== 'ALL') && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('')
                  setSelectedStatusTab('ALL')
                  setSelectedWilaya('ALL')
                }}
                className="mt-2 text-xs font-bold text-[#006B55] hover:underline cursor-pointer"
              >
                Réinitialiser les filtres
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#E8F0ED] bg-[#F7FAF9] text-[11px] font-extrabold uppercase tracking-wider text-[#60716F]">
                  <th className="px-5 py-3.5">Commande</th>
                  <th className="px-5 py-3.5">Client</th>
                  <th className="px-5 py-3.5">Destination</th>
                  <th className="px-5 py-3.5">Montant</th>
                  <th className="px-5 py-3.5">Statut</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0F5F3]">
                {filteredOrders.map((ord) => {
                  const badge = STATUS_BADGE_STYLES[ord.status] || STATUS_BADGE_STYLES.to_confirm

                  return (
                    <tr
                      key={ord.id}
                      className="hover:bg-[#F9FCFA] transition cursor-pointer"
                      onClick={() => setSelectedOrder(ord)}
                    >
                      {/* Commande */}
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-extrabold text-[#006B55]">
                            {ord.orderId}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#71827D] mt-0.5">
                          {ord.date} · {ord.paymentMethodLabel}
                        </p>
                      </td>

                      {/* Client */}
                      <td className="px-5 py-4">
                        <p className="font-bold text-[#102A2A]">{ord.client}</p>
                        {ord.phone ? (
                          <a
                            href={`tel:${ord.phone}`}
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex items-center gap-1 text-[11px] text-[#006B55] hover:underline mt-0.5"
                          >
                            <Phone size={11} />
                            <span>{ord.phone}</span>
                          </a>
                        ) : (
                          <span className="text-[11px] text-[#71827D]">Téléphone non renseigné</span>
                        )}
                      </td>

                      {/* Destination */}
                      <td className="px-5 py-4">
                        <p className="font-bold text-[#102A2A]">
                          {ord.commune ? `${ord.commune}, ` : ''}{ord.wilaya}
                        </p>
                        <p className="text-[11px] text-[#71827D] truncate max-w-[200px] mt-0.5">
                          {ord.address || 'Livraison standard'}
                        </p>
                      </td>

                      {/* Montant */}
                      <td className="px-5 py-4">
                        <p className="font-display font-extrabold text-[#102A2A] text-sm">
                          {ord.total}
                        </p>
                        <span className="text-[10px] font-semibold text-[#71827D]">
                          {ord.items.length} article{ord.items.length > 1 ? 's' : ''}
                        </span>
                      </td>

                      {/* Statut */}
                      <td className="px-5 py-4">
                        <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-bold ${badge.bg} ${badge.text} ${badge.border}`}>
                          <span className={`size-1.5 rounded-full ${badge.dot}`} />
                          {ord.statusLabel}
                        </span>
                      </td>

                      {/* Actions */}
                      <td className="px-5 py-4 text-right" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-end gap-1.5">
                          {/* Quick progression buttons */}
                          {ord.status === 'to_confirm' && (
                            <button
                              type="button"
                              onClick={() => handleUpdateStatus(ord.orderId, 'preparing')}
                              className="inline-flex items-center gap-1 rounded-lg bg-[#006B55] px-2.5 py-1 text-xs font-bold text-white hover:bg-[#005544] transition shadow-2xs cursor-pointer"
                              title="Confirmer la commande et passer en préparation"
                            >
                              <Check size={12} />
                              <span>Confirmer</span>
                            </button>
                          )}

                          {ord.status === 'preparing' && (
                            <button
                              type="button"
                              onClick={() => handleUpdateStatus(ord.orderId, 'shipped')}
                              className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1 text-xs font-bold text-white hover:bg-indigo-700 transition shadow-2xs cursor-pointer"
                              title="Marquer comme expédiée"
                            >
                              <Truck size={12} />
                              <span>Expédier</span>
                            </button>
                          )}

                          {ord.status === 'shipped' && (
                            <button
                              type="button"
                              onClick={() => handleUpdateStatus(ord.orderId, 'delivered')}
                              className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-bold text-white hover:bg-emerald-700 transition shadow-2xs cursor-pointer"
                              title="Marquer comme livrée"
                            >
                              <CheckCircle2 size={12} />
                              <span>Livrée</span>
                            </button>
                          )}

                          {/* Print slip button */}
                          <button
                            type="button"
                            onClick={() => handlePrintSlip(ord)}
                            className="grid size-7 place-items-center rounded-lg border border-[#DCE8E3] bg-white text-[#4A5D58] hover:bg-[#E7F2EF] hover:text-[#006B55] transition cursor-pointer"
                            title="Imprimer le bon de livraison"
                          >
                            <Printer size={13} />
                          </button>

                          {/* Inspect Details button */}
                          <button
                            type="button"
                            onClick={() => setSelectedOrder(ord)}
                            className="grid size-7 place-items-center rounded-lg border border-[#DCE8E3] bg-white text-[#4A5D58] hover:bg-[#E7F2EF] hover:text-[#006B55] transition cursor-pointer"
                            title="Voir les détails"
                          >
                            <Eye size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ------------------------------------------------------------------ */}
      {/* 5. Detailed Order Modal (Slide-Over / Dialog)                      */}
      {/* ------------------------------------------------------------------ */}
      {selectedOrder && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs animate-in fade-in duration-150"
        >
          <div className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl border border-[#DCE8E3] bg-white p-6 shadow-2xl animate-in zoom-in-95 duration-150 space-y-5">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-[#E8F0ED] pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-lg font-extrabold text-[#006B55]">
                    {selectedOrder.orderId}
                  </span>
                  <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-bold ${
                    STATUS_BADGE_STYLES[selectedOrder.status].bg
                  } ${STATUS_BADGE_STYLES[selectedOrder.status].text} ${STATUS_BADGE_STYLES[selectedOrder.status].border}`}>
                    <span className={`size-1.5 rounded-full ${STATUS_BADGE_STYLES[selectedOrder.status].dot}`} />
                    {selectedOrder.statusLabel}
                  </span>
                </div>
                <p className="mt-1 text-xs text-[#71827D]">
                  Reçue le {selectedOrder.date} · Mode de paiement : {selectedOrder.paymentMethodLabel}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="grid size-8 place-items-center rounded-full text-[#71827D] hover:bg-[#E7F2EF] hover:text-[#102A2A] transition cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {/* Client & Delivery Info Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Buyer info */}
              <div className="rounded-2xl border border-[#DCE8E3] bg-[#F7FAF9] p-4 space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#006B55]">
                  <User size={14} />
                  <span>Informations acheteur</span>
                </div>
                <p className="font-bold text-[#102A2A] text-sm">{selectedOrder.client}</p>
                {selectedOrder.phone && (
                  <p className="text-xs text-[#4A5D58] flex items-center gap-1.5">
                    <Phone size={13} className="text-[#006B55]" />
                    <a href={`tel:${selectedOrder.phone}`} className="hover:underline font-semibold">
                      {selectedOrder.phone}
                    </a>
                  </p>
                )}
              </div>

              {/* Shipping address */}
              <div className="rounded-2xl border border-[#DCE8E3] bg-[#F7FAF9] p-4 space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#006B55]">
                  <MapPin size={14} />
                  <span>Adresse de livraison</span>
                </div>
                <p className="font-bold text-[#102A2A] text-sm">
                  {selectedOrder.commune ? `${selectedOrder.commune}, ` : ''}{selectedOrder.wilaya}
                </p>
                <p className="text-xs text-[#4A5D58]">
                  {selectedOrder.address || 'Livraison à domicile standard'}
                </p>
              </div>
            </div>

            {/* Articles Breakdown */}
            <div>
              <h4 className="font-display text-xs font-extrabold uppercase tracking-wider text-[#60716F] mb-2.5">
                Articles commandés ({selectedOrder.items.length})
              </h4>
              <div className="rounded-2xl border border-[#E8F0ED] divide-y divide-[#F0F5F3] overflow-hidden">
                {selectedOrder.items.map((it, idx) => (
                  <div key={idx} className="flex items-center justify-between p-3.5 hover:bg-[#F9FCFA]">
                    <div className="flex items-center gap-3">
                      <div className="relative size-11 shrink-0 overflow-hidden rounded-xl border border-[#DCE8E3] bg-white">
                        {it.image ? (
                          <Image src={it.image} alt={it.name} fill sizes="44px" className="object-cover" />
                        ) : (
                          <div className="grid h-full w-full place-items-center bg-[#E7F2EF] text-[#006B55]">
                            <Package size={16} />
                          </div>
                        )}
                      </div>
                      <div>
                        <p className="font-bold text-xs text-[#102A2A]">{it.name}</p>
                        <p className="text-[11px] text-[#71827D]">
                          Quantité : <strong>{it.quantity}</strong>
                        </p>
                      </div>
                    </div>
                    <p className="font-display font-extrabold text-xs text-[#102A2A]">
                      {it.price.toLocaleString('fr-DZ')} DA
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Financial Summary */}
            <div className="rounded-2xl border border-[#DCE8E3] bg-[#F7FAF9] p-4 space-y-2 text-xs">
              <div className="flex justify-between text-[#60716F]">
                <span>Sous-total articles</span>
                <span>{selectedOrder.total}</span>
              </div>
              <div className="flex justify-between text-[#60716F]">
                <span>Frais de livraison</span>
                <span className="text-[#006B55] font-semibold">Inclus / Calculé</span>
              </div>
              <div className="flex justify-between border-t border-[#E0EAE6] pt-2 font-display text-sm font-extrabold text-[#102A2A]">
                <span>Total à encaisser</span>
                <span className="text-[#006B55]">{selectedOrder.total}</span>
              </div>
            </div>

            {/* Status Change Controls */}
            <div className="space-y-2 border-t border-[#E8F0ED] pt-4">
              <label className="text-xs font-extrabold text-[#102A2A]">
                Modifier le statut de la commande :
              </label>
              <div className="flex flex-wrap gap-2">
                {(['to_confirm', 'preparing', 'shipped', 'delivered', 'cancelled'] as OrderStatus[]).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => handleUpdateStatus(selectedOrder.orderId, st)}
                    className={`rounded-xl px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                      selectedOrder.status === st
                        ? 'bg-[#006B55] text-white shadow-xs'
                        : 'border border-[#DCE8E3] bg-white text-[#4A5D58] hover:bg-[#E7F2EF] hover:text-[#006B55]'
                    }`}
                  >
                    {STATUS_LABELS[st]}
                  </button>
                ))}
              </div>
            </div>

            {/* Modal Footer Actions */}
            <div className="flex items-center justify-between border-t border-[#E8F0ED] pt-4">
              <button
                type="button"
                onClick={() => handlePrintSlip(selectedOrder)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#BBDDD4] bg-[#E7F2EF] px-3.5 py-2 text-xs font-bold text-[#006B55] hover:bg-[#d5eae4] transition cursor-pointer"
              >
                <Printer size={14} />
                <span>Imprimer le bon de livraison</span>
              </button>

              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="rounded-xl bg-[#102A2A] px-4 py-2 text-xs font-bold text-white hover:bg-black transition cursor-pointer"
              >
                Fermer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
