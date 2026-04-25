import React, { useState, useMemo } from 'react';
import { db } from '@/src/lib/firebase.ts';
import { collection, doc, writeBatch, serverTimestamp, getDocs } from 'firebase/firestore';
import { format } from 'date-fns';
import { Calculator, Save, ArrowLeft, Users, CheckCircle2, AlertCircle } from 'lucide-react';
import { Toaster, toast } from 'react-hot-toast';
import { motion, AnimatePresence } from 'motion/react';

import { CLASSES, CLASS_ALLOCATIONS } from '@/src/data/notebookAllocation.ts';
import { StockItem, StockBackupType } from '@/src/types.ts';

interface DailyEntryFormProps {
  stocks: StockItem[];
  onBack: () => void;
}

import { handleFirestoreError, OperationType } from '@/src/lib/errorUtils.ts';

export default function DailyEntryForm({ stocks, onBack }: DailyEntryFormProps) {
  const [date, setDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [counts, setCounts] = useState<Record<string, number>>(() => {
    const initial: Record<string, number> = {};
    CLASSES.forEach(cls => {
      initial[cls] = 0;
    });
    return initial;
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPreview, setShowPreview] = useState(false);

  const handleCountChange = (cls: string, value: string) => {
    const num = parseInt(value) || 0;
    setCounts(prev => ({
      ...prev,
      [cls]: Math.max(0, num)
    }));
  };

  const totalsUsed = useMemo(() => {
    const totals: Record<string, number> = {};
    
    Object.entries(counts).forEach(([cls, studentCount]) => {
      if ((studentCount as number) > 0 && CLASS_ALLOCATIONS[cls]) {
        CLASS_ALLOCATIONS[cls].forEach((alloc) => {
          const stockId = `${alloc.type}_${alloc.page}_${alloc.size}`.replace(/\s+/g, '_').toUpperCase();
          totals[stockId] = (totals[stockId] || 0) + ((studentCount as number) * alloc.quantityPerStudent);
        });
      }
    });
    
    return totals;
  }, [counts]);

  const handleSubmit = async () => {
    if (Object.keys(totalsUsed).length === 0) {
      toast.error("Please enter at least one student count");
      return;
    }

    // Check for stock sufficiency
    const missingStocks: string[] = [];
    const lowStocks: string[] = [];
    const stockIdMap: Record<string, string> = {}; 
    
    Object.entries(totalsUsed).forEach(([calcId, used]) => {
      // Find stock by normalized properties to be resilient
      const parts = calcId.split('_');
      const size = (parts.pop() || '').toUpperCase();
      const pageStr = parts.pop() || '0';
      const type = parts.join(' ').toUpperCase();
      const page = parseInt(pageStr);
      
      const stock = stocks.find(s => {
        const sType = (s.type || '').trim().toUpperCase();
        const sSize = (s.size || '').trim().toUpperCase();
        const sPage = parseInt(String(s.page || 0));
        
        // Also check by standardized ID as primary method
        if (s.id && s.id.toUpperCase().replace(/\s+/g, '_') === calcId) return true;
        
        return sType === type && sPage === page && sSize === size;
      });

      if (!stock) {
        missingStocks.push(`${type} ${page} ${size}`);
      } else {
        stockIdMap[calcId] = stock.id;
        if (Number(stock.quantity) < (used as number)) {
          lowStocks.push(`${type} ${page} ${size} (Need ${used}, have ${stock.quantity})`);
        }
      }
    });

    if (missingStocks.length > 0) {
      toast.error(`Missing items in stock: ${missingStocks.join(', ')}. Please ensure these are added in Stock Management with matching Page and Size.`);
      return;
    }

    if (lowStocks.length > 0) {
      toast.error(`Insufficient stock: ${lowStocks.join(', ')}`);
      return;
    }

    setIsSubmitting(true);
    const loadingToast = toast.loading("Processing transaction...");
    
    try {
      const batch = writeBatch(db);
      const timestamp = new Date().toISOString();
      const transactionId = `txn_${Date.now()}`;

      // 1. Create Backup Snapshot (Current state before update)
      const stockSnapshot: Record<string, StockItem> = {};
      stocks.forEach(s => { stockSnapshot[s.id] = s; });

      const backupRef = doc(collection(db, 'backups'), `transaction_${Date.now()}`);
      batch.set(backupRef, {
        timestamp,
        stock_snapshot: stockSnapshot,
        type: StockBackupType.TRANSACTION,
        note: `Backup before transaction ${date}`
      });

      // 2. Update Stocks and Create Transaction
      const updatedStocks: Record<string, StockItem> = { ...stockSnapshot };
      Object.entries(totalsUsed).forEach(([calcId, used]) => {
        const id = stockIdMap[calcId];
        if (!id) return;

        const stockRef = doc(db, 'stocks', id);
        const currentQty = stockSnapshot[id]?.quantity || 0;
        const usedQty = used as number;
        const newQty = Math.max(0, currentQty - usedQty);
        
        batch.update(stockRef, { quantity: newQty });
        
        if (updatedStocks[id]) {
          updatedStocks[id] = { ...updatedStocks[id], quantity: newQty };
        }
      });

      // 3. Save Transaction Log
      const txnRef = doc(collection(db, 'transactions'), transactionId);
      batch.set(txnRef, {
        date,
        classInputs: counts,
        totalUsed: totalsUsed,
        stockAfter: updatedStocks,
        timestamp
      });

      await batch.commit();
      toast.success("Transaction completed successfully!", { id: loadingToast });
      onBack();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'transaction');
      toast.dismiss(loadingToast);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <button 
          onClick={onBack}
          className="flex items-center gap-2 text-xs font-mono uppercase tracking-widest hover:opacity-60 transition-opacity"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Dashboard
        </button>
        
        <div className="flex items-center gap-4">
          <label className="text-[10px] uppercase font-bold tracking-widest opacity-40">Entry Date</label>
          <input 
            type="date" 
            value={date} 
            onChange={(e) => setDate(e.target.value)}
            className="bg-white border border-[#141414] px-4 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#141414]/20"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Input Table */}
        <div className="bg-white border border-[#141414] p-8 shadow-[8px_8px_0px_0px_#141414]">
          <h2 className="text-xl font-bold mb-6 flex items-center gap-2 font-serif italic">
            <Users className="w-5 h-5" />
            Class-wise Student Enrollment
          </h2>
          
          <div className="overflow-x-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr className="border-b border-[#141414]">
                  <th className="text-left py-3 font-serif italic text-sm opacity-60">Class</th>
                  <th className="text-right py-3 font-serif italic text-sm opacity-60">Student Count</th>
                </tr>
              </thead>
              <tbody>
                {CLASSES.map(cls => (
                  <tr key={cls} className="border-b border-gray-100 last:border-b-0 hover:bg-gray-50">
                    <td className="py-4 font-bold text-sm">{cls}</td>
                    <td className="py-2">
                      <input 
                        type="number"
                        value={counts[cls] || ''}
                        placeholder="0"
                        onChange={(e) => handleCountChange(cls, e.target.value)}
                        className="w-full text-right py-2 bg-transparent border-b border-transparent focus:border-[#141414] focus:outline-none font-mono text-sm"
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Calculation Preview */}
        <div className="flex flex-col gap-8">
          <div className="bg-[#141414] text-white p-8 shadow-[8px_8px_0px_0px_rgba(20,20,20,0.2)]">
            <h2 className="text-xl font-bold mb-6 flex items-center gap-2 font-serif italic">
              <Calculator className="w-5 h-5" />
              Calculated Notebook Usage
            </h2>
            
            <div className="space-y-4 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
              {Object.entries(totalsUsed).map(([calcId, used]) => {
                const parts = calcId.split('_');
                const size = parts.pop();
                const page = parseInt(parts.pop() || '0');
                const type = parts.join(' ');
                
                const stock = stocks.find(s => 
                  s.type.toUpperCase() === type.toUpperCase() && 
                  s.page === page && 
                  s.size === size
                );
                
                return (
                  <div key={calcId} className="flex items-center justify-between border-b border-white/10 pb-4 last:border-0">
                    <div>
                      <p className="text-sm font-bold">{stock?.type || type}</p>
                      <p className="text-[10px] uppercase font-mono tracking-widest opacity-40">
                        {stock?.page || page} Pages • {stock?.size || size}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-lg font-mono font-bold">-{used}</p>
                      <p className="text-[10px] opacity-40 uppercase">Total Items</p>
                    </div>
                  </div>
                );
              })}
              {Object.keys(totalsUsed).length === 0 && (
                <div className="py-20 text-center opacity-40">
                  <p className="text-sm font-mono uppercase tracking-widest">Entry Data Empty</p>
                </div>
              )}
            </div>

            <button 
              onClick={() => setShowPreview(true)}
              disabled={Object.keys(totalsUsed).length === 0}
              className="w-full mt-8 bg-white text-[#141414] py-4 font-bold uppercase tracking-widest hover:bg-[#E4E3E0] transition-colors disabled:opacity-20 disabled:cursor-not-allowed text-xs flex items-center justify-center gap-2"
            >
              Review Transaction
            </button>
          </div>

          <div className="bg-white border border-[#141414] p-6 flex items-center gap-4">
            <div className="p-3 bg-blue-50 text-blue-600 rounded">
              <AlertCircle className="w-6 h-6" />
            </div>
            <div>
              <p className="text-sm font-bold">Safety Rule</p>
              <p className="text-xs opacity-60">System will automatically take a backup before performing subtraction.</p>
            </div>
          </div>
        </div>
      </div>

      {/* Confirmation Modal */}
      <AnimatePresence>
        {showPreview && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-[#141414]/80 backdrop-blur-sm">
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white border border-[#141414] p-8 max-w-xl w-full shadow-[12px_12px_0px_0px_#141414]"
            >
              <h2 className="text-2xl font-bold mb-2 font-serif italic">Final Confirmation</h2>
              <p className="text-sm opacity-60 mb-8 border-b border-gray-100 pb-4">
                Review the calculated usage for {date} before finalizing the stock update.
              </p>
              
              <div className="space-y-3 mb-8">
                {Object.entries(totalsUsed).map(([calcId, used]) => {
                  const parts = calcId.split('_');
                  const size = parts.pop();
                  const page = parseInt(parts.pop() || '0');
                  const type = parts.join(' ');
                  return (
                    <div key={calcId} className="flex justify-between text-sm py-2 border-b border-gray-50 last:border-0">
                      <span className="opacity-60">{type} {page} {size}</span>
                      <span className="font-mono font-bold text-red-600">-{used} Units</span>
                    </div>
                  );
                })}
              </div>

              <div className="flex gap-4">
                <button 
                  onClick={() => setShowPreview(false)}
                  className="flex-1 py-4 border border-[#141414] font-bold uppercase tracking-widest text-xs hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button 
                  onClick={handleSubmit}
                  disabled={isSubmitting}
                  className="flex-1 py-4 bg-[#141414] text-white font-bold uppercase tracking-widest text-xs hover:opacity-90 transition-opacity flex items-center justify-center gap-2"
                >
                  {isSubmitting ? "Processing..." : "Confirm & Update"}
                  {!isSubmitting && <CheckCircle2 className="w-4 h-4" />}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
