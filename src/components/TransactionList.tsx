import { useState, useEffect } from 'react';
import { 
  Search, 
  Filter, 
  MoreVertical, 
  Trash2, 
  Edit2, 
  ArrowUpCircle, 
  ArrowDownCircle,
  Download,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from './ui/table';
import { Input } from './ui/input';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuTrigger 
} from './ui/dropdown-menu';
import { TransactionModal } from './TransactionModal';
import { transactionService } from '../services/transactionService';
import { Transaction } from '../types';
import { formatCurrency, cn } from '../lib/utils';
import { format, parseISO } from 'date-fns';
import { es } from 'date-fns/locale';
import { toast } from 'sonner';
import { jsPDF } from 'jspdf';
import 'jspdf-autotable';

interface TransactionListProps {
  userId: string;
}

export function TransactionList({ userId }: TransactionListProps) {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'income' | 'expense'>('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);
  const itemsPerPage = 10;

  useEffect(() => {
    const unsubscribe = transactionService.subscribeToTransactions(userId, (data) => {
      setTransactions(data);
    });
    return unsubscribe;
  }, [userId]);

  const filteredTransactions = transactions.filter(t => {
    const matchesSearch = t.description.toLowerCase().includes(searchTerm.toLowerCase()) || 
                         t.category.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesType = typeFilter === 'all' || t.type === typeFilter;
    return matchesSearch && matchesType;
  });

  const totalPages = Math.ceil(filteredTransactions.length / itemsPerPage);
  const paginatedTransactions = filteredTransactions.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const handleDelete = async (id: string) => {
    if (confirm('¿Estás seguro de que deseas eliminar este registro?')) {
      try {
        await transactionService.deleteTransaction(id);
        toast.success('Registro eliminado correctamente');
      } catch (error) {
        toast.error('Error al eliminar el registro');
      }
    }
  };

  const exportToPDF = () => {
    const doc = new jsPDF();
    doc.text('Reporte de Movimientos - FinFlow', 14, 15);
    
    const tableData = filteredTransactions.map(t => [
      format(parseISO(t.date), 'dd/MM/yyyy'),
      t.description,
      t.category,
      t.type === 'income' ? 'Ingreso' : 'Gasto',
      formatCurrency(t.amount)
    ]);

    (doc as any).autoTable({
      head: [['Fecha', 'Descripción', 'Categoría', 'Tipo', 'Monto']],
      body: tableData,
      startY: 25,
    });

    doc.save(`reporte-finflow-${format(new Date(), 'yyyy-MM-dd')}.pdf`);
    toast.success('PDF exportado correctamente');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row gap-4 justify-between items-center bg-card p-4 rounded-xl border border-border shadow-sm">
        <div className="relative w-full md:w-96">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input 
            placeholder="Buscar por descripción o categoría..." 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10 bg-accent/50 border-none"
          />
        </div>
        
        <div className="flex items-center gap-2 w-full md:w-auto">
          <div className="flex bg-accent rounded-lg p-1">
            <button
              onClick={() => setTypeFilter('all')}
              className={cn(
                "px-3 py-1.5 text-xs font-medium rounded-md transition-all",
                typeFilter === 'all' ? "bg-background shadow-sm" : "text-muted-foreground"
              )}
            >
              Todos
            </button>
            <button
              onClick={() => setTypeFilter('income')}
              className={cn(
                "px-3 py-1.5 text-xs font-medium rounded-md transition-all",
                typeFilter === 'income' ? "bg-background text-emerald-600 shadow-sm" : "text-muted-foreground"
              )}
            >
              Ingresos
            </button>
            <button
              onClick={() => setTypeFilter('expense')}
              className={cn(
                "px-3 py-1.5 text-xs font-medium rounded-md transition-all",
                typeFilter === 'expense' ? "bg-background text-rose-600 shadow-sm" : "text-muted-foreground"
              )}
            >
              Gastos
            </button>
          </div>
          
          <Button variant="outline" size="icon" onClick={exportToPDF}>
            <Download className="w-4 h-4" />
          </Button>
        </div>
      </div>

      <div className="bg-card rounded-xl border border-border shadow-sm overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-accent/50 hover:bg-accent/50">
              <TableHead className="w-[120px]">Fecha</TableHead>
              <TableHead>Descripción</TableHead>
              <TableHead>Categoría</TableHead>
              <TableHead>Tipo</TableHead>
              <TableHead className="text-right">Monto</TableHead>
              <TableHead className="w-[80px]"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {paginatedTransactions.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="h-32 text-center text-muted-foreground">
                  No se encontraron movimientos.
                </TableCell>
              </TableRow>
            ) : (
              paginatedTransactions.map((t) => (
                <TableRow key={t.id} className="group">
                  <TableCell className="font-medium">
                    {format(parseISO(t.date), 'dd MMM yyyy', { locale: es })}
                  </TableCell>
                  <TableCell className="max-w-[200px] truncate">
                    {t.description}
                  </TableCell>
                  <TableCell>
                    <Badge variant="secondary" className="font-normal">
                      {t.category}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      {t.type === 'income' ? (
                        <ArrowUpCircle className="w-4 h-4 text-emerald-500" />
                      ) : (
                        <ArrowDownCircle className="w-4 h-4 text-rose-500" />
                      )}
                      <span className={cn(
                        "text-xs font-semibold uppercase tracking-wider",
                        t.type === 'income' ? "text-emerald-600" : "text-rose-600"
                      )}>
                        {t.type === 'income' ? 'Ingreso' : 'Gasto'}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell className={cn(
                    "text-right font-bold",
                    t.type === 'income' ? "text-emerald-600" : "text-rose-600"
                  )}>
                    {t.type === 'income' ? '+' : '-'}{formatCurrency(t.amount)}
                  </TableCell>
                  <TableCell>
                    <div className="flex justify-end opacity-0 group-hover:opacity-100 transition-opacity gap-1">
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        className="h-8 w-8 text-primary hover:text-primary hover:bg-primary/10"
                        onClick={() => setEditingTransaction(t)}
                      >
                        <Edit2 className="w-4 h-4" />
                      </Button>
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        className="h-8 w-8 text-rose-500 hover:text-rose-600 hover:bg-rose-50"
                        onClick={() => handleDelete(t.id)}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between px-2">
          <p className="text-sm text-muted-foreground">
            Mostrando {paginatedTransactions.length} de {filteredTransactions.length} registros
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="icon"
              disabled={currentPage === 1}
              onClick={() => setCurrentPage(p => p - 1)}
            >
              <ChevronLeft className="w-4 h-4" />
            </Button>
            <span className="text-sm font-medium">
              Página {currentPage} de {totalPages}
            </span>
            <Button
              variant="outline"
              size="icon"
              disabled={currentPage === totalPages}
              onClick={() => setCurrentPage(p => p + 1)}
            >
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
        </div>
      )}

      <TransactionModal 
        isOpen={!!editingTransaction}
        onClose={() => setEditingTransaction(null)}
        transaction={editingTransaction}
      />
    </div>
  );
}
