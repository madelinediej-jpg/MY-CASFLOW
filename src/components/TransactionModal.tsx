import React, { useState, useEffect } from 'react';
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogFooter,
  DialogDescription
} from './ui/dialog';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from './ui/select';
import { transactionService } from '../services/transactionService';
import { categoryService } from '../services/categoryService';
import { Category, Transaction, TransactionType } from '../types';
import { auth } from '../firebase';
import { toast } from 'sonner';
import { format, parseISO } from 'date-fns';

interface TransactionModalProps {
  isOpen: boolean;
  onClose: () => void;
  transaction?: Transaction | null;
}

export function TransactionModal({ isOpen, onClose, transaction }: TransactionModalProps) {
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [type, setType] = useState<TransactionType>('expense');
  const [category, setCategory] = useState('');
  const [description, setDescription] = useState('');
  const [categories, setCategories] = useState<Category[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isEditing = !!transaction;

  useEffect(() => {
    if (auth.currentUser) {
      const unsubscribe = categoryService.subscribeToCategories(auth.currentUser.uid, (data) => {
        setCategories(data);
      });
      return unsubscribe;
    }
  }, [isOpen]);

  useEffect(() => {
    if (transaction) {
      setAmount(transaction.amount.toString());
      setDate(format(parseISO(transaction.date), 'yyyy-MM-dd'));
      setType(transaction.type);
      setCategory(transaction.category);
      setDescription(transaction.description);
    } else {
      resetForm();
    }
  }, [transaction, isOpen]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!amount || !date || !category) {
      toast.error('Por favor completa los campos obligatorios');
      return;
    }

    setIsSubmitting(true);
    try {
      const data = {
        amount: parseFloat(amount),
        date: new Date(date).toISOString(),
        type,
        category,
        description
      };

      if (isEditing && transaction) {
        await transactionService.updateTransaction(transaction.id, data);
        toast.success('Registro actualizado correctamente');
      } else {
        await transactionService.addTransaction(data);
        toast.success('Registro guardado correctamente');
      }
      
      onClose();
    } catch (error) {
      toast.error('Error al guardar el registro');
    } finally {
      setIsSubmitting(false);
    }
  };

  const resetForm = () => {
    setAmount('');
    setDate(format(new Date(), 'yyyy-MM-dd'));
    setType('expense');
    setCategory('');
    setDescription('');
  };

  const filteredCategories = categories.filter(c => c.type === type);

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold">
            {isEditing ? 'Editar Registro' : 'Nuevo Registro'}
          </DialogTitle>
          <DialogDescription>
            {isEditing 
              ? 'Modifica los detalles de tu movimiento financiero.' 
              : 'Añade un nuevo ingreso o gasto a tu flujo de caja.'}
          </DialogDescription>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-6 py-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Tipo</Label>
              <div className="flex bg-accent rounded-lg p-1">
                <button
                  type="button"
                  onClick={() => setType('expense')}
                  className={`flex-1 py-2 text-xs font-bold rounded-md transition-all ${
                    type === 'expense' ? 'bg-background text-rose-600 shadow-sm' : 'text-muted-foreground'
                  }`}
                >
                  Gasto
                </button>
                <button
                  type="button"
                  onClick={() => setType('income')}
                  className={`flex-1 py-2 text-xs font-bold rounded-md transition-all ${
                    type === 'income' ? 'bg-background text-emerald-600 shadow-sm' : 'text-muted-foreground'
                  }`}
                >
                  Ingreso
                </button>
              </div>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="amount">Monto</Label>
              <Input 
                id="amount" 
                type="number" 
                step="0.01" 
                placeholder="0.00" 
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="date">Fecha</Label>
              <Input 
                id="date" 
                type="date" 
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
              />
            </div>
            
            <div className="space-y-2">
              <Label>Categoría</Label>
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger>
                  <SelectValue placeholder="Seleccionar..." />
                </SelectTrigger>
                <SelectContent>
                  {filteredCategories.length > 0 ? (
                    filteredCategories.map((c) => (
                      <SelectItem key={c.id} value={c.name}>
                        {c.name}
                      </SelectItem>
                    ))
                  ) : (
                    <div className="p-2 text-xs text-muted-foreground text-center">
                      No hay categorías. Créalas en Ajustes.
                    </div>
                  )}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Descripción</Label>
            <Input 
              id="description" 
              placeholder="Ej: Compra de supermercado" 
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <DialogFooter className="pt-4">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? 'Guardando...' : 'Guardar Cambios'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
