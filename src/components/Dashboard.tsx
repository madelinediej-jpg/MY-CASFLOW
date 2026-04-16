import { useState, useEffect } from 'react';
import { 
  TrendingUp, 
  TrendingDown, 
  Scale, 
  ArrowUpRight, 
  ArrowDownRight,
  Calendar as CalendarIcon
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from './ui/card';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  Legend,
  Cell
} from 'recharts';
import { transactionService } from '../services/transactionService';
import { Transaction, MonthlySummary } from '../types';
import { formatCurrency, cn } from '../lib/utils';
import { format, startOfMonth, endOfMonth, isWithinInterval, parseISO, subMonths } from 'date-fns';
import { es } from 'date-fns/locale';

interface DashboardProps {
  userId: string;
}

export function Dashboard({ userId }: DashboardProps) {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [selectedMonth, setSelectedMonth] = useState(format(new Date(), 'yyyy-MM'));

  useEffect(() => {
    const unsubscribe = transactionService.subscribeToTransactions(userId, (data) => {
      setTransactions(data);
    });
    return unsubscribe;
  }, [userId]);

  const filteredTransactions = transactions.filter(t => t.date.startsWith(selectedMonth));

  const totalIncome = filteredTransactions
    .filter(t => t.type === 'income')
    .reduce((acc, t) => acc + t.amount, 0);

  const totalExpense = filteredTransactions
    .filter(t => t.type === 'expense')
    .reduce((acc, t) => acc + t.amount, 0);

  const balance = totalIncome - totalExpense;

  // Prepare chart data for the last 6 months
  const chartData = Array.from({ length: 6 }).map((_, i) => {
    const date = subMonths(new Date(), 5 - i);
    const monthStr = format(date, 'yyyy-MM');
    const monthLabel = format(date, 'MMM', { locale: es });
    
    const monthTransactions = transactions.filter(t => t.date.startsWith(monthStr));
    const income = monthTransactions.filter(t => t.type === 'income').reduce((acc, t) => acc + t.amount, 0);
    const expense = monthTransactions.filter(t => t.type === 'expense').reduce((acc, t) => acc + t.amount, 0);
    
    return {
      name: monthLabel,
      ingresos: income,
      gastos: expense,
      balance: income - expense
    };
  });

  const stats = [
    {
      title: 'Ingresos Totales',
      value: totalIncome,
      icon: TrendingUp,
      color: 'text-emerald-600',
      bg: 'bg-emerald-50',
      trend: '+12.5%', // Mock trend for now
      trendIcon: ArrowUpRight
    },
    {
      title: 'Gastos Totales',
      value: totalExpense,
      icon: TrendingDown,
      color: 'text-rose-600',
      bg: 'bg-rose-50',
      trend: '+4.2%',
      trendIcon: ArrowUpRight
    },
    {
      title: 'Balance Mensual',
      value: balance,
      icon: Scale,
      color: balance >= 0 ? 'text-blue-600' : 'text-rose-600',
      bg: balance >= 0 ? 'bg-blue-50' : 'bg-rose-50',
      trend: '-2.1%',
      trendIcon: ArrowDownRight
    }
  ];

  return (
    <div className="space-y-8">
      {/* Month Selector */}
      <div className="flex items-center gap-2 bg-card border border-border p-1 rounded-lg w-fit">
        <input 
          type="month" 
          value={selectedMonth}
          onChange={(e) => setSelectedMonth(e.target.value)}
          className="bg-transparent border-none focus:ring-0 text-sm font-medium px-3 py-1 cursor-pointer"
        />
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {stats.map((stat, i) => (
          <Card key={i} className="overflow-hidden border-none shadow-sm hover:shadow-md transition-shadow">
            <CardContent className="p-6">
              <div className="flex justify-between items-start mb-4">
                <div className={cn("p-3 rounded-xl", stat.bg)}>
                  <stat.icon className={cn("w-6 h-6", stat.color)} />
                </div>
                <div className={cn("flex items-center gap-1 text-xs font-bold", stat.color)}>
                  <stat.trendIcon className="w-3 h-3" />
                  {stat.trend}
                </div>
              </div>
              <div className="space-y-1">
                <p className="text-sm font-medium text-muted-foreground">{stat.title}</p>
                <h3 className="text-2xl font-bold tracking-tight">{formatCurrency(stat.value)}</h3>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Chart Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2 border-none shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg font-bold">Análisis de Flujo</CardTitle>
            <CardDescription>Comparativa de ingresos vs gastos (últimos 6 meses)</CardDescription>
          </CardHeader>
          <CardContent className="h-[350px] pt-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                <XAxis 
                  dataKey="name" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fill: '#64748B', fontSize: 12 }}
                  dy={10}
                />
                <YAxis 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fill: '#64748B', fontSize: 12 }}
                />
                <Tooltip 
                  cursor={{ fill: '#F1F5F9' }}
                  contentStyle={{ 
                    borderRadius: '12px', 
                    border: 'none', 
                    boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)' 
                  }}
                />
                <Legend 
                  verticalAlign="top" 
                  align="right" 
                  iconType="circle"
                  wrapperStyle={{ paddingBottom: '20px' }}
                />
                <Bar 
                  dataKey="ingresos" 
                  name="Ingresos" 
                  fill="#10b981" 
                  radius={[4, 4, 0, 0]} 
                  barSize={32}
                />
                <Bar 
                  dataKey="gastos" 
                  name="Gastos" 
                  fill="#f43f5e" 
                  radius={[4, 4, 0, 0]} 
                  barSize={32}
                />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="border-none shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg font-bold">Distribución Mensual</CardTitle>
            <CardDescription>Resumen de este mes</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Ingresos</span>
                <span className="font-semibold">{formatCurrency(totalIncome)}</span>
              </div>
              <div className="w-full bg-emerald-100 rounded-full h-2 overflow-hidden">
                <div className="bg-emerald-500 h-full" style={{ width: '100%' }} />
              </div>
            </div>
            
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Gastos</span>
                <span className="font-semibold">{formatCurrency(totalExpense)}</span>
              </div>
              <div className="w-full bg-rose-100 rounded-full h-2 overflow-hidden">
                <div 
                  className="bg-rose-500 h-full" 
                  style={{ width: `${Math.min((totalExpense / (totalIncome || 1)) * 100, 100)}%` }} 
                />
              </div>
            </div>

            <div className="pt-6 border-t border-border">
              <div className="flex items-center justify-between p-4 bg-accent rounded-xl">
                <div>
                  <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Balance Neto</p>
                  <p className={cn("text-xl font-bold", balance >= 0 ? "text-emerald-600" : "text-rose-600")}>
                    {formatCurrency(balance)}
                  </p>
                </div>
                <div className={cn("p-2 rounded-lg", balance >= 0 ? "bg-emerald-100" : "bg-rose-100")}>
                  {balance >= 0 ? <TrendingUp className="w-5 h-5 text-emerald-600" /> : <TrendingDown className="w-5 h-5 text-rose-600" />}
                </div>
              </div>
            </div>

            {totalExpense > totalIncome && totalIncome > 0 && (
              <div className="p-3 bg-rose-50 border border-rose-100 rounded-lg flex gap-3 items-start">
                <TrendingDown className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
                <p className="text-xs text-rose-700 leading-relaxed">
                  <strong>Alerta:</strong> Tus gastos superan tus ingresos este mes. Considera revisar tus egresos.
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
