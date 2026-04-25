import React, { useEffect, useState } from 'react';
import { collection, query, orderBy, limit, onSnapshot, doc, deleteDoc } from 'firebase/firestore';
import { db } from '@/src/lib/firebase.ts';
import { format } from 'date-fns';
import { History, Calendar, ChevronDown, Package, Users, Trash2 } from 'lucide-react';
import { Transaction } from '@/src/types.ts';
import { motion, AnimatePresence } from 'motion/react';
import { toast } from 'react-hot-toast';

export default function TransactionHistory() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  useEffect(() => {
    const q = query(
      collection(db, 'transactions'),
      orderBy('timestamp', 'desc'),
      limit(50)
    );

    const unsub = onSnapshot(q, (snapshot) => {
      const txns = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Transaction[];
      setTransactions(txns);
      setLoading(false);
    });

    return () => unsub();
  }, []);

  const formatTxnDate = (dateStr: string) => {
    try {
      const date = new Date(dateStr);
      if (isNaN(date.getTime())) return 'N/A';
      return format(date, 'MMM dd');
    } catch {
      return 'N/A';
    }
  };

  const formatTxnTime = (timestamp: any) => {
    try {
      if (!timestamp) return '...';
      const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
      if (isNaN(date.getTime())) return '...';
      return format(date, 'HH:mm:ss');
    } catch {
      return '...';
    }
  };

  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const handleDelete = async (e: React.MouseEvent, id: string) => {
    e.preventDefault();
    e.stopPropagation();
    
    if (!id) {
      toast.error("Invalid record ID");
      return;
    }

    if (confirmDeleteId !== id) {
      setConfirmDeleteId(id);
      // Auto-reset confirmation after 3 seconds
      setTimeout(() => setConfirmDeleteId(null), 3000);
      return;
    }
    
    const toastId = toast.loading("Deleting record...");
    try {
      await deleteDoc(doc(db, 'transactions', id));
      toast.success("Deleted successfully", { id: toastId });
      setConfirmDeleteId(null);
    } catch (error) {
      console.error(error);
      toast.error("Failed to delete. Check console.", { id: toastId });
    }
  };

  if (loading) return <div className="text-center p-20 font-mono text-sm opacity-40 uppercase tracking-widest">Loading history...</div>;

  return (
    <div className="space-y-6">
      {transactions.map((txn) => (
        <div key={txn.id} className="bg-white border border-[#141414] shadow-[4px_4px_0px_0px_#141414] overflow-hidden group">
          <div 
            onClick={() => setExpandedId(expandedId === txn.id ? null : txn.id || null)}
            className="w-full flex items-center justify-between p-6 hover:bg-gray-50 transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-6">
              <div className="flex flex-col items-center justify-center border-r border-[#141414]/10 pr-6">
                <Calendar className="w-5 h-5 mb-1 opacity-40" />
                <span className="text-[10px] font-bold font-mono tracking-widest uppercase">
                  {formatTxnDate(txn.date)}
                </span>
              </div>
              <div className="text-left">
                <h3 className="font-bold text-lg leading-tight mb-1">
                  Daily Distribution Log
                </h3>
                <p className="text-[10px] font-mono opacity-40 uppercase tracking-widest">
                  Transacted at {formatTxnTime(txn.timestamp)}
                </p>
              </div>
            </div>
            
            <div className="flex items-center gap-8">
              <div className="text-right hidden md:block">
                <p className="text-[10px] uppercase font-bold opacity-40 tracking-widest mb-1">Total Impact</p>
                <p className="font-mono text-sm font-bold">
                  {Object.values(txn.totalUsed || {}).reduce((a, b) => (a as number) + (b as number), 0)} Units Distributed
                </p>
              </div>
              <div className="flex items-center gap-4">
                <button 
                  onClick={(e) => handleDelete(e, txn.id!)}
                  className={clsx(
                    "p-2 rounded transition-all flex items-center gap-2 z-10 border",
                    confirmDeleteId === txn.id 
                      ? "bg-red-600 text-white border-red-600 opacity-100" 
                      : "hover:bg-red-50 text-red-600 border-transparent opacity-0 group-hover:opacity-100"
                  )}
                  type="button"
                >
                  <Trash2 className="w-4 h-4" />
                  <span className="text-[10px] uppercase font-bold">
                    {confirmDeleteId === txn.id ? "Confirm Delete?" : "Delete"}
                  </span>
                </button>
                <ChevronDown className={clsx("w-5 h-5 transition-transform duration-300", expandedId === txn.id && "rotate-180")} />
              </div>
            </div>
          </div>

          <AnimatePresence>
            {expandedId === txn.id && (
              <motion.div 
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="overflow-hidden border-t border-[#141414]/10"
              >
                <div className="p-8 grid grid-cols-1 md:grid-cols-2 gap-12">
                  {/* Summary of Notebooks */}
                  <div>
                    <h4 className="flex items-center gap-2 font-serif italic text-sm font-bold mb-4 opacity-100">
                      <Package className="w-4 h-4" />
                      Usage Summary
                    </h4>
                    <div className="space-y-3">
                      {Object.entries(txn.totalUsed || {}).map(([id, count]) => (
                        <div key={id} className="flex justify-between items-end border-b border-gray-50 pb-2">
                          <span className="text-xs font-mono opacity-60">{id.replace(/_/g, ' ')}</span>
                          <span className="text-sm font-bold text-red-600">-{count}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Class-wise Details */}
                  <div>
                    <h4 className="flex items-center gap-2 font-serif italic text-sm font-bold mb-4 opacity-100">
                      <Users className="w-4 h-4" />
                      Class Attendance Input
                    </h4>
                    <div className="grid grid-cols-4 gap-4 max-h-[200px] overflow-y-auto pr-2 custom-scrollbar">
                      {Object.entries(txn.classInputs || {}).map(([cls, count]) => {
                        if (count === 0) return null;
                        
                        return (
                          <div key={cls} className="p-2 border border-gray-100 rounded text-center">
                            <p className="text-[10px] font-bold opacity-40 mb-1">{cls}</p>
                            <p className="font-mono text-xs font-bold">{count}</p>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      ))}

      {transactions.length === 0 && (
        <div className="border border-[#141414] border-dashed p-20 flex flex-col items-center justify-center text-center">
          <History className="w-12 h-12 opacity-20 mb-4" />
          <p className="font-serif italic text-xl">No transactions recorded yet.</p>
          <p className="text-sm opacity-60">Distribution logs will appear here after entry.</p>
        </div>
      )}
    </div>
  );
}

// Utility class helper moved inside or imported if shared
function clsx(...classes: any[]) {
  return classes.filter(Boolean).join(' ');
}
