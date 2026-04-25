import React, { useState } from 'react';
import { StockItem, Transaction } from '@/src/types.ts';
import { Package, AlertTriangle, TrendingDown, ClipboardList, ChevronRight, Edit2, Check, X } from 'lucide-react';
import { format } from 'date-fns';
import { cn } from '@/src/lib/utils.ts';
import { doc, writeBatch, collection, serverTimestamp } from 'firebase/firestore';
import { db } from '@/src/lib/firebase.ts';
import { toast } from 'react-hot-toast';

interface DashboardSummaryProps {
  stocks: StockItem[];
  transactions: Transaction[];
  onNavigate: (tab: any) => void;
}

export default function DashboardSummary({ stocks, transactions, onNavigate }: DashboardSummaryProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState<string>('');
  
  const filteredStocks = stocks.filter(s => 
    s.type.toLowerCase().includes(searchTerm.toLowerCase()) ||
    `${s.page}`.includes(searchTerm) ||
    s.size.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const lowStockItems = stocks.filter(s => s.quantity <= s.lowStockThreshold);
  const totalStock = stocks.reduce((sum, s) => sum + s.quantity, 0);
  const recentTxn = transactions[0];

  const today = format(new Date(), 'yyyy-MM-dd');
  const distributedToday = transactions
    .filter(t => t.date === today)
    .reduce((totals, t) => {
      const used = t.totalUsed || {};
      Object.entries(used).forEach(([id, qty]) => {
        totals[id] = (totals[id] || 0) + (qty as number);
      });
      return totals;
    }, {} as Record<string, number>);

  const handleStartEdit = (id: string, currentGiven: number) => {
    setEditingId(id);
    setEditValue(currentGiven.toString());
  };

  const handleSaveGiven = async (item: StockItem) => {
    const newValue = parseInt(editValue);
    if (isNaN(newValue) || newValue < 0) {
      toast.error("Please enter a valid number");
      return;
    }

    const currentGiven = distributedToday[item.id] || 0;
    const delta = newValue - currentGiven;

    if (delta === 0) {
      setEditingId(null);
      return;
    }

    // If increasing given count, check if we have enough stock
    if (delta > 0 && item.quantity < delta) {
      toast.error(`Insufficient stock! Need ${delta} more, but only have ${item.quantity}`);
      return;
    }

    const toastId = toast.loading("Updating distribution...");

    try {
      const batch = writeBatch(db);
      
      // Update Stock
      const stockRef = doc(db, 'stocks', item.id);
      batch.update(stockRef, {
        quantity: item.quantity - delta
      });

      // Create Adjustment Transaction
      const txnRef = doc(collection(db, 'transactions'));
      const adjustmentTxn: Partial<Transaction> = {
        date: today,
        timestamp: serverTimestamp() as any,
        classInputs: { 'MANUAL ADJUSTMENT': 1 },
        totalUsed: { [item.id]: delta }
      };
      batch.set(txnRef, adjustmentTxn);

      await batch.commit();
      toast.success("Updated successfully", { id: toastId });
      setEditingId(null);
    } catch (error) {
      console.error(error);
      toast.error("Failed to update stock", { id: toastId });
    }
  };

  const formatDate = (dateStr: string) => {
    try {
      const date = new Date(dateStr);
      if (isNaN(date.getTime())) return 'Invalid Date';
      return format(date, 'MMM dd');
    } catch {
      return 'Invalid Date';
    }
  };

  return (
    <div className="space-y-8">
      {/* Metrics Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white border border-[#141414] p-8 shadow-[4px_4px_0px_0px_#141414]">
          <div className="flex justify-between items-start mb-4">
            <Package className="w-8 h-8 opacity-20" />
            <span className="text-[10px] font-bold uppercase tracking-widest opacity-40">Total Inventory</span>
          </div>
          <p className="text-4xl font-bold font-mono tracking-tighter">{totalStock.toLocaleString()}</p>
          <p className="text-xs opacity-60 mt-2">Units across {stocks.length} categories</p>
        </div>

        <div className="bg-white border border-[#141414] p-8 shadow-[4px_4px_0px_0px_#141414]">
          <div className="flex justify-between items-start mb-4">
            <AlertTriangle className={lowStockItems.length > 0 ? "text-amber-600 w-8 h-8" : "w-8 h-8 opacity-20"} />
            <span className="text-[10px] font-bold uppercase tracking-widest opacity-40">Critical Stock</span>
          </div>
          <p className={`text-4xl font-bold font-mono tracking-tighter ${lowStockItems.length > 0 ? 'text-amber-600' : ''}`}>
            {lowStockItems.length}
          </p>
          <p className="text-xs opacity-60 mt-2">Items below threshold</p>
        </div>

        <div className="bg-[#141414] text-white p-8 shadow-[4px_4px_0px_0px_rgba(20,20,20,0.2)]">
          <div className="flex justify-between items-start mb-4">
            <TrendingDown className="w-8 h-8 opacity-40" />
            <span className="text-[10px] font-bold uppercase tracking-widest opacity-40">Distributed Today</span>
          </div>
          <p className="text-4xl font-bold font-mono tracking-tighter">
            {Object.values(distributedToday || {}).reduce((a, b) => (a as number) + (b as number), 0).toLocaleString()}
          </p>
          <div className="flex items-center justify-between mt-2">
            <p className="text-xs opacity-60 uppercase tracking-wide">As of {format(new Date(), 'MMM dd')}</p>
            {recentTxn && (
              <span className="text-[8px] font-mono opacity-30">Ref: {recentTxn.id?.slice(-6)}</span>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8">
        {/* Inventory Inquiry Section */}
        <div className="bg-white border border-[#141414] p-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4 border-b border-gray-100 pb-8">
            <div>
              <h3 className="font-serif italic text-xl">Current Inventory Inquiry</h3>
              <div className="text-[10px] uppercase font-mono tracking-widest opacity-40 mt-1 flex items-center gap-2">
                <span>Real-time available stock</span>
                {Object.values(distributedToday || {}).length > 0 && (
                  <>
                    <span className="w-1 h-1 rounded-full bg-red-600"></span>
                    <span className="text-red-600 font-bold">
                      {Object.values(distributedToday || {}).reduce((a, b) => a + b, 0).toLocaleString()} Total Notes Given Today
                    </span>
                  </>
                )}
              </div>
            </div>
            <div className="relative">
              <input 
                type="text"
                placeholder="Search Category..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-4 pr-10 py-2 border border-gray-200 text-xs font-mono focus:border-[#141414] focus:outline-none w-full md:w-64"
              />
              <div className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] uppercase font-mono tracking-widest opacity-20">
                Live
              </div>
            </div>
          </div>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {filteredStocks.map(item => (
              <div key={item.id} className="p-4 border border-gray-100 hover:border-[#141414] transition-colors group">
                <div className="flex justify-between items-start mb-2">
                  <span className="text-[10px] font-mono uppercase tracking-widest opacity-40 group-hover:opacity-100 transition-opacity">
                    {item.page}P • {item.size}
                  </span>
                  {item.quantity <= item.lowStockThreshold && (
                    <AlertTriangle className="w-3 h-3 text-amber-600" />
                  )}
                </div>
                <h4 className="font-bold text-sm mb-1">{item.type}</h4>
                <div className="flex items-end justify-between mt-4">
                  <div>
                    <div className="flex items-baseline gap-1">
                      <span className={cn(
                        "text-2xl font-mono font-bold tracking-tighter",
                        item.quantity <= item.lowStockThreshold ? "text-amber-600" : "text-[#141414]"
                      )}>
                        {item.quantity.toLocaleString()}
                      </span>
                      <span className="text-[10px] uppercase tracking-widest opacity-40">Available</span>
                    </div>
                    {distributedToday[item.id] !== undefined || editingId === item.id ? (
                      <div className="text-[10px] font-mono mt-1 flex items-center gap-2">
                        {editingId === item.id ? (
                          <div className="flex items-center gap-1 bg-gray-50 p-1 border border-gray-200">
                            <input 
                              type="number"
                              value={editValue}
                              onChange={(e) => setEditValue(e.target.value)}
                              autoFocus
                              className="w-16 bg-transparent focus:outline-none text-[10px] font-bold"
                            />
                            <button onClick={() => handleSaveGiven(item)} className="text-green-600 hover:scale-110 transition-transform">
                              <Check className="w-3 h-3" />
                            </button>
                            <button onClick={() => setEditingId(null)} className="text-gray-400 hover:scale-110 transition-transform">
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center gap-2 group/edit">
                            <div className="text-red-600 flex items-center gap-1">
                              <TrendingDown className="w-2.5 h-2.5" />
                              <span>-{distributedToday[item.id] || 0} GIVEN TODAY</span>
                            </div>
                            <button 
                              onClick={() => handleStartEdit(item.id, distributedToday[item.id] || 0)}
                              className="opacity-0 group-hover/edit:opacity-100 p-1 hover:bg-gray-100 transition-all rounded"
                            >
                              <Edit2 className="w-2.5 h-2.5 text-gray-400" />
                            </button>
                          </div>
                        )}
                      </div>
                    ) : (
                      <button 
                        onClick={() => handleStartEdit(item.id, 0)}
                        className="text-[10px] font-mono opacity-20 hover:opacity-100 mt-1 flex items-center gap-1 transition-opacity"
                      >
                        <Edit2 className="w-2.5 h-2.5" />
                        <span>QUICK DISTRIBUTE</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {filteredStocks.length === 0 && (
            <div className="py-20 text-center border border-dashed border-gray-200">
              <Package className="w-12 h-12 mx-auto mb-4 opacity-10" />
              <p className="text-sm font-mono uppercase opacity-40">
                {searchTerm ? 'No matching items found' : 'No stock data available'}
              </p>
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Low Stock List */}
        <div className="bg-white border border-[#141414] p-8">
          <div className="flex items-center justify-between mb-8">
            <h3 className="font-serif italic text-xl">Stock Alerts</h3>
            <button 
              onClick={() => onNavigate('manage')}
              className="text-[10px] font-bold uppercase tracking-widest opacity-60 hover:opacity-100 flex items-center gap-1"
            >
              Update Stock <ChevronRight className="w-3 h-3" />
            </button>
          </div>
          
          <div className="space-y-4">
            {lowStockItems.slice(0, 5).map(item => (
              <div key={item.id} className="flex items-center justify-between border-b border-gray-50 pb-4 last:border-0">
                <div>
                  <p className="font-bold text-sm">{item.type}</p>
                  <p className="text-[10px] opacity-40 uppercase font-mono tracking-widest">{item.page}P • {item.size}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-mono font-bold text-amber-600">{item.quantity} Left</p>
                  <p className="text-[10px] opacity-40 uppercase">Min: {item.lowStockThreshold}</p>
                </div>
              </div>
            ))}
            {lowStockItems.length === 0 && (
              <div className="py-12 border border-dashed border-gray-200 flex flex-col items-center opacity-40">
                <Package className="w-8 h-8 mb-2" />
                <p className="text-xs font-mono uppercase">Inventory Health Good</p>
              </div>
            )}
          </div>
        </div>

        {/* Quick Actions */}
        <div className="bg-white border border-[#141414] p-8 flex flex-col">
          <h3 className="font-serif italic text-xl mb-8">Quick Entry</h3>
          <div className="space-y-4 flex-1">
            <button 
              onClick={() => onNavigate('entry')}
              className="w-full flex items-center justify-between p-6 bg-gray-50 border border-transparent hover:border-[#141414] transition-all group"
            >
              <div className="flex items-center gap-4">
                <ClipboardList className="w-6 h-6 opacity-40 group-hover:opacity-100 transition-opacity" />
                <div className="text-left">
                  <p className="font-bold text-sm">New Distribution</p>
                  <p className="text-[10px] opacity-40 uppercase tracking-widest">Enter student counts for today</p>
                </div>
              </div>
              <ChevronRight className="w-5 h-5 opacity-0 group-hover:opacity-40 transition-all transform translate-x-2 group-hover:translate-x-0" />
            </button>

             <button 
              onClick={() => onNavigate('history')}
              className="w-full flex items-center justify-between p-6 bg-gray-50 border border-transparent hover:border-[#141414] transition-all group"
            >
              <div className="flex items-center gap-4">
                <TrendingDown className="w-6 h-6 opacity-40 group-hover:opacity-100 transition-opacity" />
                <div className="text-left">
                  <p className="font-bold text-sm">View Reports</p>
                  <p className="text-[10px] opacity-40 uppercase tracking-widest">Historical distribution data</p>
                </div>
              </div>
              <ChevronRight className="w-5 h-5 opacity-0 group-hover:opacity-40 transition-all transform translate-x-2 group-hover:translate-x-0" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
