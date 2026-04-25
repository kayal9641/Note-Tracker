import React, { useEffect, useState } from 'react';
import { collection, query, orderBy, limit, onSnapshot, doc, writeBatch } from 'firebase/firestore';
import { db } from '@/src/lib/firebase.ts';
import { format } from 'date-fns';
import { RotateCcw, ShieldCheck, Database, Calendar, AlertTriangle } from 'lucide-react';
import { Backup, StockBackupType, StockItem } from '@/src/types.ts';
import { motion, AnimatePresence } from 'motion/react';
import { toast } from 'react-hot-toast';

interface BackupManagerProps {
  stocks: StockItem[];
}

import { handleFirestoreError, OperationType } from '@/src/lib/errorUtils.ts';

export default function BackupManager({ stocks }: BackupManagerProps) {
  const [backups, setBackups] = useState<Backup[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedBackup, setSelectedBackup] = useState<Backup | null>(null);
  const [isRestoring, setIsRestoring] = useState(false);

  useEffect(() => {
    const q = query(
      collection(db, 'backups'),
      orderBy('timestamp', 'desc'),
      limit(30)
    );

    const unsub = onSnapshot(q, (snapshot) => {
      const bks = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Backup[];
      setBackups(bks);
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'backups');
      setLoading(false);
    });

    return () => unsub();
  }, []);

  const handleRestore = async (backup: Backup) => {
    if (!confirm("Are you sure? This will replace your current stock with this backup's data.")) return;

    setIsRestoring(true);
    const restoreToast = toast.loading("Restoring stock from backup...");

    try {
      const batch = writeBatch(db);
      
      // 1. Take a "Pre-Restore" backup just in case
      const timestamp = new Date().toISOString();
      const currentSnapshot: Record<string, StockItem> = {};
      stocks.forEach(s => { currentSnapshot[s.id] = s; });

      const preRestoreBackupRef = doc(collection(db, 'backups'), `edit_${Date.now()}`);
      batch.set(preRestoreBackupRef, {
        timestamp,
        stock_snapshot: currentSnapshot,
        type: StockBackupType.EDIT,
        note: `Safety backup before restoring ${backup.id}`
      });

      // 2. Overwrite current stocks with backup snapshot
      Object.entries(backup.stock_snapshot).forEach(([id, item]) => {
        const stockRef = doc(db, 'stocks', id);
        batch.set(stockRef, item);
      });

      await batch.commit();
      toast.success("Stock restored successfully!", { id: restoreToast });
      setSelectedBackup(null);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'restore');
      toast.dismiss(restoreToast);
    } finally {
      setIsRestoring(false);
    }
  };

  const createManualBackup = async () => {
    const note = prompt("Enter a note for this backup:");
    if (note === null) return;

    const backupToast = toast.loading("Creating manual backup...");
    try {
      const stockSnapshot: Record<string, StockItem> = {};
      stocks.forEach(s => { stockSnapshot[s.id] = s; });

      await writeBatch(db).set(doc(collection(db, 'backups'), `edit_${Date.now()}`), {
        timestamp: new Date().toISOString(),
        stock_snapshot: stockSnapshot,
        type: StockBackupType.EDIT,
        note: note || 'Manual snapshot'
      }).commit();

      toast.success("Backup created successfully!", { id: backupToast });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'backups/manual');
      toast.dismiss(backupToast);
    }
  };

  const formatBackupDate = (val: any, pattern: string) => {
    try {
      if (!val) return '...';
      const date = val.toDate ? val.toDate() : new Date(val);
      if (isNaN(date.getTime())) return '...';
      return format(date, pattern);
    } catch {
      return '...';
    }
  };

  if (loading) return <div className="text-center p-20 font-mono text-sm opacity-40 uppercase tracking-widest">Scanning archives...</div>;

  return (
    <div className="space-y-8">
      <div className="flex justify-between items-center bg-white border border-[#141414] p-6 shadow-[4px_4px_0px_0px_#141414]">
        <div className="flex items-center gap-4">
          <div className="p-3 bg-green-50 text-green-600 rounded-full">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <h3 className="font-bold flex items-center gap-2">Automated Protection Active</h3>
            <p className="text-xs opacity-60">System captures snapshots before every distribution and manual adjustment.</p>
          </div>
        </div>
        <button 
          onClick={createManualBackup}
          className="px-6 py-2 bg-[#141414] text-white text-xs font-bold uppercase tracking-widest hover:opacity-80 transition-opacity"
        >
          Create Manual Snapshot
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {backups.map((bk) => (
          <div 
            key={bk.id}
            className="bg-white border border-[#141414] p-6 group hover:shadow-[6px_6px_0px_0px_#141414] transition-all relative"
          >
            <div className="flex justify-between items-start mb-6">
              <div className="flex items-center gap-2">
                <Database className="w-4 h-4 opacity-40" />
                <span className={clsx(
                  "text-[10px] font-bold uppercase tracking-widest px-2 py-0.5 rounded",
                  bk.type === StockBackupType.INITIAL ? "bg-blue-100 text-blue-600" :
                  bk.type === StockBackupType.TRANSACTION ? "bg-gray-100 text-gray-600" : "bg-amber-100 text-amber-600"
                )}>
                  {bk.type}
                </span>
              </div>
              <div className="text-right">
                <p className="text-[10px] uppercase font-bold opacity-40 tracking-widest mb-1">State</p>
                <p className="text-xs font-bold font-mono">{Object.keys(bk.stock_snapshot).length} Items</p>
              </div>
            </div>

            <h4 className="font-bold text-sm mb-1 leading-tight group-hover:italic transition-all">
              {bk.note || 'Regular Snapshot'}
            </h4>
            <div className="flex items-center gap-2 text-[10px] font-mono opacity-40 uppercase tracking-widest mb-8">
              <Calendar className="w-3 h-3" />
              {formatBackupDate(bk.timestamp, 'MMM dd, yyyy • HH:mm')}
            </div>

            <button 
              onClick={() => setSelectedBackup(bk)}
              className="w-full py-3 border border-[#141414] text-xs font-bold uppercase tracking-widest hover:bg-[#141414] hover:text-white transition-all flex items-center justify-center gap-2"
            >
              <RotateCcw className="w-3 h-3" />
              Restore Point
            </button>
          </div>
        ))}
      </div>

      {/* Restore Confirmation Modal */}
      <AnimatePresence>
        {selectedBackup && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-[#141414]/80 backdrop-blur-sm">
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white border border-[#141414] p-8 max-w-lg w-full shadow-[12px_12px_0px_0px_#141414]"
            >
              <div className="flex items-center gap-4 mb-6 text-red-600">
                <AlertTriangle className="w-10 h-10" />
                <div>
                  <h2 className="text-2xl font-bold font-serif italic leading-none">Restore System?</h2>
                  <p className="text-xs font-mono uppercase tracking-widest opacity-80 mt-1">Warning: Irreversible Action</p>
                </div>
              </div>
              
              <div className="bg-gray-50 border p-4 mb-8 space-y-2">
                <div className="flex justify-between text-xs">
                  <span className="opacity-60">Backup Type:</span>
                  <span className="font-bold uppercase tracking-widest">{selectedBackup.type}</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="opacity-60">Created:</span>
                  <span className="font-bold">{formatBackupDate(selectedBackup.timestamp, 'PPpp')}</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="opacity-60">Note:</span>
                  <span className="font-bold italic">"{selectedBackup.note}"</span>
                </div>
              </div>

              <p className="text-sm border-l-2 border-red-600 pl-4 mb-8">
                Restoring this backup will overwrite the current stock levels. 
                A safety snapshot of your current state will be created before restoring.
              </p>

              <div className="flex gap-4">
                <button 
                  onClick={() => setSelectedBackup(null)}
                  className="flex-1 py-4 border border-[#141414] font-bold uppercase tracking-widest text-xs hover:bg-gray-50 transition-colors"
                >
                  Go Back
                </button>
                <button 
                  onClick={() => handleRestore(selectedBackup)}
                  disabled={isRestoring}
                  className="flex-1 py-4 bg-red-600 text-white font-bold uppercase tracking-widest text-xs hover:opacity-90 transition-opacity flex items-center justify-center gap-2"
                >
                  {isRestoring ? "Restoring..." : "Yes, Restore Now"}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

function clsx(...classes: any[]) {
  return classes.filter(Boolean).join(' ');
}
