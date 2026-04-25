/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { collection, onSnapshot, doc, setDoc, getDocs, writeBatch, serverTimestamp, query, orderBy, limit, addDoc } from 'firebase/firestore';
import { db } from '@/src/lib/firebase.ts';
import { Toaster, toast } from 'react-hot-toast';
import { LayoutDashboard, ClipboardList, History, RotateCcw, AlertTriangle, CheckCircle2, ChevronRight, Package, Users, LogOut, FileText } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { format } from 'date-fns';
import { cn } from '@/src/lib/utils.ts';

import { CLASSES, CLASS_ALLOCATIONS } from '@/src/data/notebookAllocation.ts';
import { StockItem, Backup, StockBackupType, Transaction } from '@/src/types.ts';
import DailyEntryForm from '@/src/components/DailyEntryForm.tsx';
import StockManager from '@/src/components/StockManager.tsx';
import TransactionHistory from '@/src/components/TransactionHistory.tsx';
import BackupManager from '@/src/components/BackupManager.tsx';
import DashboardSummary from '@/src/components/DashboardSummary.tsx';

const APP_NAME = "SMMHSS note tracker";

import { handleFirestoreError, OperationType } from '@/src/lib/errorUtils.ts';

export default function App() {
  const [stocks, setStocks] = useState<StockItem[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'manage' | 'entry' | 'history' | 'backups'>('dashboard');

  useEffect(() => {
    setLoading(true);
    const unsub = onSnapshot(collection(db, 'stocks'), (snapshot) => {
      const stockData = snapshot.docs.map(doc => doc.data() as StockItem);
      setStocks(stockData);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'stocks');
      setLoading(false);
    });

    const txnQuery = query(collection(db, 'transactions'), orderBy('timestamp', 'desc'), limit(10));
    const unsubTxn = onSnapshot(txnQuery, (snapshot) => {
      const txnData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }) as Transaction);
      setTransactions(txnData);
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'transactions');
      setLoading(false);
    });

    return () => {
      unsub();
      unsubTxn();
    };
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#E4E3E0] font-sans">
        <motion.div 
          animate={{ scale: [1, 1.1, 1] }}
          transition={{ repeat: Infinity, duration: 1.5 }}
          className="text-[#141414] font-mono text-sm uppercase tracking-widest"
        >
          Connecting to System...
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#E4E3E0] font-sans text-[#141414]">
      <Toaster position="bottom-right" />
      
      <nav className="fixed top-0 left-0 h-full w-20 flex flex-col items-center py-8 bg-[#141414] text-white z-50">
        <div className="mb-12 font-serif italic text-2xl">S.</div>
        <div className="flex flex-col gap-8">
          <NavIcon 
            icon={LayoutDashboard} 
            active={activeTab === 'dashboard'} 
            onClick={() => setActiveTab('dashboard')} 
            label="Inquiry"
          />
          <NavIcon 
            icon={Package} 
            active={activeTab === 'manage'} 
            onClick={() => setActiveTab('manage')} 
            label="Stock Section"
          />
          <NavIcon 
            icon={ClipboardList} 
            active={activeTab === 'entry'} 
            onClick={() => setActiveTab('entry')} 
            label="Daily Entry"
          />
          <NavIcon 
            icon={History} 
            active={activeTab === 'history'} 
            onClick={() => setActiveTab('history')} 
            label="Reports"
          />
          <NavIcon 
            icon={RotateCcw} 
            active={activeTab === 'backups'} 
            onClick={() => setActiveTab('backups')} 
            label="Backup Manager"
          />
        </div>
        <div className="mt-auto">
        </div>
      </nav>

      <main className="pl-20 min-h-screen">
        <div className="max-w-7xl mx-auto p-6 lg:p-12">
          <header className="flex flex-col md:flex-row md:items-end md:justify-between mb-12 gap-4">
            <div>
              <h1 className="font-serif italic text-4xl lg:text-5xl mb-2">{APP_NAME}</h1>
              <div className="flex items-center gap-4 text-xs font-mono uppercase tracking-widest opacity-60">
                <span>{format(new Date(), 'EEEE, MMMM dd, yyyy')}</span>
                <span className="w-1 h-1 rounded-full bg-[#141414]" />
                <span>Active Inventory: {stocks.length} Items</span>
              </div>
            </div>
            
            <div className="flex items-center gap-4">
              <div className="px-4 py-2 border border-[#141414] bg-white text-xs font-mono uppercase tracking-widest">
                Session: <span className="text-green-600">Administrator</span>
              </div>
            </div>
          </header>

          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
            >
              {activeTab === 'dashboard' && <DashboardSummary stocks={stocks} transactions={transactions} onNavigate={(tab) => setActiveTab(tab)} />}
              {activeTab === 'manage' && <StockManager stocks={stocks} />}
              {activeTab === 'entry' && <DailyEntryForm stocks={stocks} onBack={() => setActiveTab('dashboard')} />}
              {activeTab === 'history' && <TransactionHistory />}
              {activeTab === 'backups' && <BackupManager stocks={stocks} />}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}

function NavIcon({ icon: Icon, active, onClick, label }: { icon: any, active: boolean, onClick: () => void, label: string }) {
  return (
    <button 
      onClick={onClick}
      className={cn(
        "group relative p-3 transition-colors duration-200",
        active ? "text-white" : "text-white/40 hover:text-white"
      )}
    >
      <Icon className="w-6 h-6" />
      {active && (
        <motion.div 
          layoutId="tab-indicator"
          className="absolute inset-0 bg-white/10 rounded-lg -z-10"
        />
      )}
      <div className="absolute left-full ml-4 px-2 py-1 bg-[#141414] border border-white/20 text-[10px] uppercase tracking-widest whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
        {label}
      </div>
    </button>
  );
}

