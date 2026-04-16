import React, { useState, useRef } from 'react';
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogDescription,
  DialogFooter
} from './ui/dialog';
import { Button } from './ui/button';
import { FileUp, FileText, Table as TableIcon, Loader2, CheckCircle2, AlertCircle } from 'lucide-react';
import { aiService } from '../services/aiService';
import { transactionService } from '../services/transactionService';
import { toast } from 'sonner';
import * as XLSX from 'xlsx';

interface ImportModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function ImportModal({ isOpen, onClose }: ImportModalProps) {
  const [isUploading, setIsUploading] = useState(false);
  const [preview, setPreview] = useState<any[] | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    try {
      if (file.type === 'application/pdf' || file.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onload = async () => {
          const base64 = (reader.result as string).split(',')[1];
          const results = await aiService.parseTransactionFile(base64, file.type);
          setPreview(results);
          setIsUploading(false);
        };
        reader.readAsDataURL(file);
      } else if (file.name.endsWith('.xlsx') || file.name.endsWith('.xls') || file.name.endsWith('.csv')) {
        const reader = new FileReader();
        reader.onload = (e) => {
          const data = e.target?.result;
          const workbook = XLSX.read(data, { type: 'binary' });
          const sheetName = workbook.SheetNames[0];
          const worksheet = workbook.Sheets[sheetName];
          const json = XLSX.utils.sheet_to_json(worksheet);
          
          // Basic mapping for Excel (assuming columns like Amount, Date, Category, etc.)
          const mapped = json.map((row: any) => ({
            amount: parseFloat(row.Monto || row.Amount || row.monto || row.amount || 0),
            date: row.Fecha || row.Date || row.fecha || row.date || new Date().toISOString(),
            category: row.Categoria || row.Category || row.categoria || row.category || 'Otros',
            description: row.Descripcion || row.Description || row.descripcion || row.description || '',
            type: (row.Tipo || row.Type || row.tipo || row.type || 'expense').toLowerCase().includes('ingreso') ? 'income' : 'expense'
          }));
          setPreview(mapped);
          setIsUploading(false);
        };
        reader.readAsBinaryString(file);
      } else {
        toast.error('Formato de archivo no soportado. Usa PDF, Excel o CSV.');
        setIsUploading(false);
      }
    } catch (error) {
      console.error(error);
      toast.error('Error al procesar el archivo');
      setIsUploading(false);
    }
  };

  const handleConfirmImport = async () => {
    if (!preview) return;

    setIsUploading(true);
    try {
      for (const t of preview) {
        await transactionService.addTransaction({
          amount: t.amount,
          date: new Date(t.date).toISOString(),
          category: t.category,
          description: t.description,
          type: t.type
        });
      }
      toast.success(`${preview.length} registros importados correctamente`);
      setPreview(null);
      onClose();
    } catch (error) {
      toast.error('Error al importar los registros');
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold">Importar Datos</DialogTitle>
          <DialogDescription>
            Sube un archivo PDF (facturas, extractos) o Excel/CSV para procesar automáticamente.
          </DialogDescription>
        </DialogHeader>

        <div className="py-6">
          {!preview ? (
            <div 
              onClick={() => fileInputRef.current?.click()}
              className="border-2 border-dashed border-border rounded-2xl p-10 flex flex-col items-center justify-center gap-4 hover:border-primary/50 hover:bg-accent/50 transition-all cursor-pointer group"
            >
              <div className="p-4 bg-primary/10 rounded-full group-hover:scale-110 transition-transform">
                <FileUp className="w-8 h-8 text-primary" />
              </div>
              <div className="text-center">
                <p className="font-semibold">Haz clic para subir</p>
                <p className="text-xs text-muted-foreground mt-1">PDF, Excel, CSV o Imágenes</p>
              </div>
              <input 
                type="file" 
                ref={fileInputRef} 
                onChange={handleFileChange} 
                className="hidden" 
                accept=".pdf,.xlsx,.xls,.csv,image/*"
              />
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between p-3 bg-emerald-50 border border-emerald-100 rounded-xl">
                <div className="flex items-center gap-3">
                  <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                  <div>
                    <p className="text-sm font-bold text-emerald-900">Archivo procesado</p>
                    <p className="text-xs text-emerald-700">Se encontraron {preview.length} movimientos</p>
                  </div>
                </div>
                <Button variant="ghost" size="sm" onClick={() => setPreview(null)} className="text-emerald-700">
                  Cambiar
                </Button>
              </div>

              <div className="max-h-[250px] overflow-y-auto border border-border rounded-xl">
                <table className="w-full text-xs">
                  <thead className="bg-accent sticky top-0">
                    <tr>
                      <th className="p-2 text-left">Fecha</th>
                      <th className="p-2 text-left">Desc.</th>
                      <th className="p-2 text-right">Monto</th>
                    </tr>
                  </thead>
                  <tbody>
                    {preview.map((t, i) => (
                      <tr key={i} className="border-t border-border">
                        <td className="p-2">{t.date.split('T')[0]}</td>
                        <td className="p-2 truncate max-w-[150px]">{t.description || t.category}</td>
                        <td className={`p-2 text-right font-bold ${t.type === 'income' ? 'text-emerald-600' : 'text-rose-600'}`}>
                          {t.type === 'income' ? '+' : '-'}{t.amount}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {isUploading && (
            <div className="absolute inset-0 bg-background/80 backdrop-blur-sm flex flex-col items-center justify-center z-50 rounded-lg">
              <Loader2 className="w-10 h-10 text-primary animate-spin mb-4" />
              <p className="font-bold">Procesando archivo...</p>
              <p className="text-xs text-muted-foreground">Esto puede tardar unos segundos</p>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={isUploading}>
            Cancelar
          </Button>
          <Button 
            onClick={handleConfirmImport} 
            disabled={!preview || isUploading}
            className="shadow-lg shadow-primary/20"
          >
            Confirmar Importación
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
