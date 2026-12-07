'use client';

import React, { Suspense } from 'react';
import { useParams } from 'next/navigation';
import { GuestMenuView } from '@/components/views/GuestMenuView';
import { useRestro } from '@/context/RestroContext';

function TableQrContent() {
  const params = useParams<{ tableId: string }>();
  const { ready } = useRestro();

  if (!ready) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-bg text-xs text-muted">
        Loading menu…
      </div>
    );
  }

  return <GuestMenuView tableId={params.tableId} />;
}

export default function TableQrPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-bg text-xs text-muted">
          Loading menu…
        </div>
      }
    >
      <TableQrContent />
    </Suspense>
  );
}
