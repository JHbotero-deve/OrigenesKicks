"use client";

import React, { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { adjustInventory } from '@/lib/actions/inventory';
import { Trash2, AlertCircle } from 'lucide-react';
import { useOnlineStatus } from '@/hooks/useOnlineStatus';

interface ManualRemovalFormProps {
  variantId: string;
  productName: string;
  size: string | null;
  currentStock: number;
  storeId?: string | null;
}

export const ManualRemovalForm: React.FC<ManualRemovalFormProps> = ({
  variantId,
  productName,
  size,
  currentStock,
  storeId,
}) => {
  const isOnline = useOnlineStatus();
  const [isOpen, setIsOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isOnline || !navigator.onLine) {
      setError('Necesitas conexión a internet para retirar mercancía.');
      return;
    }

    const normalizedReason = reason.trim();
    if (normalizedReason.length < 5) {
      alert('El motivo debe tener al menos 5 caracteres.');
      return;
    }

    if (!Number.isInteger(quantity) || quantity < 1 || quantity > currentStock) {
      alert('La cantidad indicada no es válida para el stock disponible.');
      return;
    }

    setIsSubmitting(true);

    try {
      const result = await adjustInventory({
        variantId,
        quantity: -quantity,
        reason: normalizedReason,
        storeId: storeId ?? undefined,
      });

      if (result.success) {
        alert(`Se retiraron ${quantity} pares y el movimiento quedó registrado en auditoría.`);
        setIsOpen(false);
        setReason('');
        setQuantity(1);
      } else {
        setError(`No se pudo realizar el retiro: ${result.error}`);
      }
    } catch (error) {
      console.error('Error al retirar mercancía:', error);
      setError('No se pudo confirmar el resultado. Verifica el inventario antes de volver a intentarlo.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) {
    return (
      <Button
        variant="ghost"
        size="sm"
        className="text-red-500 hover:bg-red-50 hover:text-red-700"
        onClick={() => {
          setError('');
          setIsOpen(true);
        }}
        disabled={currentStock <= 0}
      >
        <Trash2 className="mr-1 h-4 w-4" />
        Retirar
      </Button>
    );
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="manual-removal-title"
    >
      <div className="w-full max-w-md rounded-xl border-t-4 border-red-600 bg-white p-6 text-slate-900 shadow-2xl">
        <div className="mb-4 flex items-center gap-2 text-red-600">
          <AlertCircle className="h-6 w-6" />
          <h3 id="manual-removal-title" className="text-lg font-black uppercase italic">
            Retirar mercancía manualmente
          </h3>
        </div>
        {!isOnline && (
          <p className="mb-4 rounded-lg bg-amber-50 p-3 text-sm font-semibold text-amber-800" role="status">
            Sin conexión. Este cambio necesita internet y no se guardará en cola.
          </p>
        )}
        {error && <p className="mb-4 text-sm font-semibold text-red-700" role="alert">{error}</p>}

        <p className="mb-6 text-xs text-gray-500">
          Vas a retirar stock de{' '}
          <strong className="uppercase text-black">
            {productName} (Talla {size})
          </strong>
          . El movimiento quedará registrado en el Kardex de auditoría.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="removal-quantity" className="mb-1 block text-[10px] font-bold uppercase">
              Cantidad
            </label>
            <input
              id="removal-quantity"
              type="number"
              min={1}
              max={currentStock}
              value={quantity}
              onChange={(event) => setQuantity(Number(event.target.value))}
              className="w-full rounded border p-2 font-bold"
              required
            />
          </div>

          <div>
            <label htmlFor="removal-reason" className="mb-1 block text-[10px] font-bold uppercase">
              Motivo del retiro
            </label>
            <textarea
              id="removal-reason"
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              placeholder="Ej.: garantía, daño, devolución, ajuste físico de inventario."
              className="h-24 w-full resize-none rounded border p-2 text-sm"
              required
              minLength={5}
              maxLength={500}
            />
          </div>

          <div className="flex gap-3 pt-2">
            <Button
              type="button"
              variant="outline"
              className="flex-1"
              onClick={() => setIsOpen(false)}
              disabled={isSubmitting}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              className="flex-1 bg-red-600 text-white hover:bg-red-700"
              disabled={isSubmitting || !isOnline}
            >
              {isSubmitting ? 'Procesando...' : !isOnline ? 'Sin conexión' : 'Confirmar retiro'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};
