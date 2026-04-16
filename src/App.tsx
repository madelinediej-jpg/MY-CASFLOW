/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { auth, signInWithGoogle, logout } from './firebase';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Toaster } from 'sonner';
import { 
  LayoutDashboard, 
  ReceiptText, 
  PlusCircle, 
  LogOut, 
  Wallet,
  TrendingUp,
  TrendingDown,
  Calendar as CalendarIcon,
  FileUp,
  Settings,
  Menu,
  X,
  Sun,
  Moon
} from 'lucide-react';
import { Button } from './components/ui/button';
import { Dashboard } from './components/Dashboard';
import { TransactionList } from './components/TransactionList';
import { TransactionModal } from './components/TransactionModal';
import { ImportModal } from './components/ImportModal';
import { CategorySettings } from './components/CategorySettings';
import { cn } from './lib/utils';
import { motion, AnimatePresence } from 'motion/react';

import { categoryService } from './services/categoryService';

type View = 'dashboard' | 'transactions' | 'settings';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [currentView, setCurrentView] = useState<View>('dashboard');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);

  const [theme, setTheme] = useState<'light' | 'dark'>('light');

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setUser(user);
      setLoading(false);
      if (user) {
        categoryService.forceSeedDefaultCategories(user.uid);
      }
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [theme]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <motion.div 
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
          className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full"
        />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-background p-4">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-md w-full text-center space-y-8"
        >
          <div className="space-y-2">
            <div className="flex justify-center">
              <div className="p-4 bg-primary/10 rounded-2xl">
                <Wallet className="w-12 h-12 text-primary" />
              </div>
            </div>
            <h1 className="text-4xl font-bold tracking-tight">FinFlow</h1>
            <p className="text-muted-foreground text-lg">
              Toma el control total de tus finanzas personales con análisis inteligente.
            </p>
          </div>
          
          <Button 
            onClick={signInWithGoogle}
            size="lg"
            className="w-full h-14 text-lg font-medium shadow-xl hover:shadow-primary/20 transition-all"
          >
            Comenzar con Google
          </Button>
          
          <div className="grid grid-cols-3 gap-4 pt-8">
            <div className="p-4 bg-card rounded-xl border border-border">
              <TrendingUp className="w-6 h-6 text-emerald-500 mx-auto mb-2" />
              <p className="text-xs font-medium">Ingresos</p>
            </div>
            <div className="p-4 bg-card rounded-xl border border-border">
              <TrendingDown className="w-6 h-6 text-rose-500 mx-auto mb-2" />
              <p className="text-xs font-medium">Gastos</p>
            </div>
            <div className="p-4 bg-card rounded-xl border border-border">
              <ReceiptText className="w-6 h-6 text-blue-500 mx-auto mb-2" />
              <p className="text-xs font-medium">Reportes</p>
            </div>
          </div>
        </motion.div>
      </div>
    );
  }

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'transactions', label: 'Movimientos', icon: ReceiptText },
    { id: 'settings', label: 'Categorías', icon: Settings },
  ];

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-[#F8F9FA] dark:bg-background text-foreground flex">
        {/* Sidebar Desktop */}
        <aside className="hidden md:flex flex-col w-64 border-r border-border bg-card sticky top-0 h-screen">
          <div className="p-6 flex items-center gap-3">
            <div className="w-10 h-10 bg-primary rounded-xl flex items-center justify-center shadow-lg shadow-primary/20">
              <Wallet className="w-6 h-6 text-primary-foreground" />
            </div>
            <span className="text-xl font-bold tracking-tight">FinFlow</span>
          </div>

          <nav className="flex-1 px-4 space-y-2 mt-4">
            {navItems.map((item) => (
              <button
                key={item.id}
                onClick={() => setCurrentView(item.id as View)}
                className={cn(
                  "w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 font-medium",
                  currentView === item.id 
                    ? "bg-primary text-primary-foreground shadow-md shadow-primary/10" 
                    : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                )}
              >
                <item.icon className="w-5 h-5" />
                {item.label}
              </button>
            ))}
          </nav>

          <div className="p-4 mt-auto border-t border-border">
            <div className="flex items-center justify-between mb-4 px-2">
              <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Tema</span>
              <Button 
                variant="ghost" 
                size="icon" 
                onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}
                className="h-8 w-8 rounded-lg"
              >
                {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
              </Button>
            </div>
            <div className="flex items-center gap-3 p-3 mb-4">
              <img 
                src={user.photoURL || ''} 
                alt={user.displayName || ''} 
                className="w-10 h-10 rounded-full border-2 border-primary/10"
                referrerPolicy="no-referrer"
              />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold truncate">{user.displayName}</p>
                <p className="text-xs text-muted-foreground truncate">{user.email}</p>
              </div>
            </div>
            <Button 
              variant="ghost" 
              onClick={logout}
              className="w-full justify-start text-rose-500 hover:text-rose-600 hover:bg-rose-50"
            >
              <LogOut className="w-5 h-5 mr-3" />
              Cerrar sesión
            </Button>
          </div>
        </aside>

        {/* Mobile Nav */}
        <div className="md:hidden fixed top-0 left-0 right-0 z-50 bg-card border-b border-border p-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Wallet className="w-6 h-6 text-primary" />
            <span className="font-bold">FinFlow</span>
          </div>
          <Button variant="ghost" size="icon" onClick={() => setIsSidebarOpen(!isSidebarOpen)}>
            {isSidebarOpen ? <X /> : <Menu />}
          </Button>
        </div>

        {/* Mobile Sidebar Overlay */}
        <AnimatePresence>
          {isSidebarOpen && (
            <>
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setIsSidebarOpen(false)}
                className="fixed inset-0 bg-black/50 z-40 md:hidden"
              />
              <motion.aside
                initial={{ x: '-100%' }}
                animate={{ x: 0 }}
                exit={{ x: '-100%' }}
                className="fixed top-0 left-0 bottom-0 w-72 bg-card z-50 md:hidden p-6 flex flex-col"
              >
                <div className="flex items-center gap-3 mb-8">
                  <Wallet className="w-8 h-8 text-primary" />
                  <span className="text-xl font-bold">FinFlow</span>
                </div>
                <nav className="flex-1 space-y-2">
                  {navItems.map((item) => (
                    <button
                      key={item.id}
                      onClick={() => {
                        setCurrentView(item.id as View);
                        setIsSidebarOpen(false);
                      }}
                      className={cn(
                        "w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all font-medium",
                        currentView === item.id 
                          ? "bg-primary text-primary-foreground" 
                          : "text-muted-foreground hover:bg-accent"
                      )}
                    >
                      <item.icon className="w-5 h-5" />
                      {item.label}
                    </button>
                  ))}
                </nav>
                <Button variant="outline" onClick={logout} className="mt-auto">
                  <LogOut className="w-4 h-4 mr-2" />
                  Cerrar sesión
                </Button>
              </motion.aside>
            </>
          )}
        </AnimatePresence>

        {/* Main Content */}
        <main className="flex-1 p-4 md:p-8 pt-20 md:pt-8 max-w-7xl mx-auto w-full">
          <header className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
            <div>
              <h2 className="text-3xl font-bold tracking-tight">
                {currentView === 'dashboard' ? 'Dashboard' : 
                 currentView === 'transactions' ? 'Movimientos' : 'Configuración'}
              </h2>
              <p className="text-muted-foreground">
                {currentView === 'dashboard' ? 'Resumen general de tu flujo de caja.' : 
                 currentView === 'transactions' ? 'Gestiona tus ingresos y gastos detalladamente.' : 'Personaliza tus categorías de gasto e ingreso.'}
              </p>
            </div>
            
            <div className="flex items-center gap-2">
              <Button 
                variant="outline" 
                onClick={() => setIsImportModalOpen(true)}
                className="hidden sm:flex items-center gap-2"
              >
                <FileUp className="w-4 h-4" />
                Importar
              </Button>
              <Button 
                onClick={() => setIsAddModalOpen(true)}
                className="flex items-center gap-2 shadow-lg shadow-primary/20"
              >
                <PlusCircle className="w-4 h-4" />
                Nuevo Registro
              </Button>
            </div>
          </header>

          <AnimatePresence mode="wait">
            <motion.div
              key={currentView}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
            >
              {currentView === 'dashboard' && <Dashboard userId={user.uid} />}
              {currentView === 'transactions' && <TransactionList userId={user.uid} />}
              {currentView === 'settings' && <CategorySettings userId={user.uid} />}
            </motion.div>
          </AnimatePresence>
        </main>

        {/* Modals */}
        <TransactionModal 
          isOpen={isAddModalOpen} 
          onClose={() => setIsAddModalOpen(false)} 
        />
        <ImportModal 
          isOpen={isImportModalOpen} 
          onClose={() => setIsImportModalOpen(false)} 
        />
        
        <Toaster position="top-right" richColors />
      </div>
    </ErrorBoundary>
  );
}
