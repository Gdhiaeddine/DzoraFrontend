'use client'

import React, { Suspense } from 'react'
import { SellerOrdersManager } from '@/components/seller/seller-orders-manager'
import { useSellerDashboard } from '@/components/seller-layout-shell'

function SellerOrdersPageContent() {
  const { storeDisplayName, storeSlug } = useSellerDashboard()

  return (
    <SellerOrdersManager
      storeName={storeDisplayName}
      storeSlug={storeSlug}
    />
  )
}

export default function SellerOrdersPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[400px] flex flex-col items-center justify-center p-6 text-center">
          <div className="size-10 rounded-full border-3 border-[#006B55]/20 border-t-[#006B55] animate-spin mb-4" />
          <p className="text-sm font-bold text-[#102A2A]">Chargement de vos commandes…</p>
        </div>
      }
    >
      <SellerOrdersPageContent />
    </Suspense>
  )
}
