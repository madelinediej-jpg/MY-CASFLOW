import React, { useState, useEffect } from 'react';
import { 
  Plus, 
  Trash2, 
  Palette, 
  TrendingUp, 
  TrendingDown,
  Tag
} from 'lucide-react';
import { motion } from 'motion/react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Badge } from './ui/badge';
import { categoryService } from '../services/categoryService';
import { Category, TransactionType } from '../types';
import { toast } from 'sonner';
import { cn } from '../lib/utils';

interface CategorySettingsProps {
  userId: string;
}

const DEFAULT_COLORS = [
  '#3b82f6', '#10b981', '#f43f5e', '#f59e0b', '#8b5cf6', 
  '#ec4899', '#06b6d4', '#14b8a6', '#f97316', '#64748b'
];

export function CategorySettings({ userId }: CategorySettingsProps) {
  const [categories, setCategories] = useState<Category[]>([]);
  const [newName, setNewName] = useState('');
  const [newType, setNewType] = useState<TransactionType>('expense');
  const [newColor, setNewColor] = useState(DEFAULT_COLORS[0]);
  const [isAdding, setIsAdding] = useState(false);

  useEffect(() => {
    const unsubscribe = categoryService.subscribeToCategories(userId, (data) => {
      setCategories(data);
    });
    return unsubscribe;
  }, [userId]);

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName) return;

    setIsAdding(true);
    try {
      await categoryService.addCategory({
        name: newName,
        type: newType,
        color: newColor
      });
      setNewName('');
      toast.success('Categoría añadida');
    } catch (error) {
      toast.error('Error al añadir categoría');
    } finally {
      setIsAdding(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await categoryService.deleteCategory(id);
      toast.success('Categoría eliminada');
    } catch (error) {
      toast.error('Error al eliminar categoría');
    }
  };

  const incomeCategories = categories.filter(c => c.type === 'income');
  const expenseCategories = categories.filter(c => c.type === 'expense');

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
      <div className="lg:col-span-1 space-y-6">
        <Card className="border-none shadow-xl bg-card/50 backdrop-blur-sm h-fit sticky top-8">
          <CardHeader>
            <CardTitle className="text-xl font-bold">Nueva Categoría</CardTitle>
            <CardDescription>Crea categorías personalizadas para tus movimientos.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleAddCategory} className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="name" className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Nombre de la Categoría</Label>
                <Input 
                  id="name" 
                  placeholder="Ej: Comida, Sueldo..." 
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  required
                  className="h-12 bg-background/50 border-border/50 focus:ring-primary/20 transition-all"
                />
              </div>

              <div className="space-y-2">
                <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Tipo de Movimiento</Label>
                <div className="flex bg-accent/50 rounded-xl p-1.5 border border-border/50 shadow-inner">
                  <button
                    type="button"
                    id="base-ui-_r_d_-toggle-expense"
                    onClick={() => setNewType('expense')}
                    className={cn(
                      "flex-1 py-2.5 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-2",
                      newType === 'expense' 
                        ? "bg-background text-rose-600 shadow-md ring-1 ring-rose-200/50 scale-[1.02]" 
                        : "text-muted-foreground hover:text-foreground hover:bg-background/30"
                    )}
                  >
                    <TrendingDown className="w-3.5 h-3.5" />
                    Gasto
                  </button>
                  <button
                    type="button"
                    id="base-ui-_r_d_-toggle-income"
                    onClick={() => setNewType('income')}
                    className={cn(
                      "flex-1 py-2.5 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-2",
                      newType === 'income' 
                        ? "bg-background text-emerald-600 shadow-md ring-1 ring-emerald-200/50 scale-[1.02]" 
                        : "text-muted-foreground hover:text-foreground hover:bg-background/30"
                    )}
                  >
                    <TrendingUp className="w-3.5 h-3.5" />
                    Ingreso
                  </button>
                </div>
              </div>

              <div className="space-y-3">
                <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Color Identificador</Label>
                <div className="grid grid-cols-5 gap-3">
                  {DEFAULT_COLORS.map((color) => (
                    <button
                      key={color}
                      type="button"
                      onClick={() => setNewColor(color)}
                      className={cn(
                        "w-full aspect-square rounded-full border-2 transition-all relative group",
                        newColor === color 
                          ? "border-primary scale-110 shadow-lg ring-4 ring-primary/10" 
                          : "border-transparent hover:scale-105"
                      )}
                      style={{ backgroundColor: color }}
                    >
                      {newColor === color && (
                        <div className="absolute inset-0 flex items-center justify-center">
                          <div className="w-1.5 h-1.5 bg-white rounded-full shadow-sm" />
                        </div>
                      )}
                    </button>
                  ))}
                </div>
              </div>

              <Button type="submit" className="w-full h-12 text-sm font-bold shadow-lg shadow-primary/20 hover:scale-[1.01] active:scale-[0.99] transition-all" disabled={isAdding}>
                <Plus className="w-4 h-4 mr-2" />
                {isAdding ? 'Añadiendo...' : 'Crear Categoría'}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>

      <div className="lg:col-span-2 space-y-8">
        <Card className="border-none shadow-sm bg-card/30">
          <CardHeader className="pb-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-rose-100 dark:bg-rose-900/30 rounded-lg">
                  <TrendingDown className="w-5 h-5 text-rose-600" />
                </div>
                <div>
                  <CardTitle className="text-lg font-bold">Gastos</CardTitle>
                  <CardDescription>Categorías para tus egresos</CardDescription>
                </div>
              </div>
              <Badge variant="outline" className="bg-rose-50 text-rose-600 border-rose-100">
                {expenseCategories.length} Total
              </Badge>
            </div>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-3">
              {expenseCategories.length === 0 ? (
                <div className="w-full py-8 text-center border-2 border-dashed border-border rounded-xl">
                  <p className="text-sm text-muted-foreground">No hay categorías de gastos.</p>
                </div>
              ) : (
                expenseCategories.map((c) => (
                  <motion.div 
                    layout
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    key={c.id}
                    className="flex items-center gap-2 bg-card pl-3 pr-1 py-1.5 rounded-full border border-border shadow-sm group hover:border-rose-200 transition-colors"
                  >
                    <div className="w-3 h-3 rounded-full shadow-inner" style={{ backgroundColor: c.color }} />
                    <span className="text-sm font-semibold text-foreground/80">{c.name}</span>
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className="h-7 w-7 rounded-full opacity-0 group-hover:opacity-100 transition-all text-rose-500 hover:bg-rose-50 hover:text-rose-600"
                      onClick={() => handleDelete(c.id)}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </motion.div>
                ))
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="border-none shadow-sm bg-card/30">
          <CardHeader className="pb-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-emerald-100 dark:bg-emerald-900/30 rounded-lg">
                  <TrendingUp className="w-5 h-5 text-emerald-600" />
                </div>
                <div>
                  <CardTitle className="text-lg font-bold">Ingresos</CardTitle>
                  <CardDescription>Categorías para tus entradas</CardDescription>
                </div>
              </div>
              <Badge variant="outline" className="bg-emerald-50 text-emerald-600 border-emerald-100">
                {incomeCategories.length} Total
              </Badge>
            </div>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-3">
              {incomeCategories.length === 0 ? (
                <div className="w-full py-8 text-center border-2 border-dashed border-border rounded-xl">
                  <p className="text-sm text-muted-foreground">No hay categorías de ingresos.</p>
                </div>
              ) : (
                incomeCategories.map((c) => (
                  <motion.div 
                    layout
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    key={c.id}
                    className="flex items-center gap-2 bg-card pl-3 pr-1 py-1.5 rounded-full border border-border shadow-sm group hover:border-emerald-200 transition-colors"
                  >
                    <div className="w-3 h-3 rounded-full shadow-inner" style={{ backgroundColor: c.color }} />
                    <span className="text-sm font-semibold text-foreground/80">{c.name}</span>
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className="h-7 w-7 rounded-full opacity-0 group-hover:opacity-100 transition-all text-rose-500 hover:bg-rose-50 hover:text-rose-600"
                      onClick={() => handleDelete(c.id)}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </motion.div>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
