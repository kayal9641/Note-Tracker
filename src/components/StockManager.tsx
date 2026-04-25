import React, { useState } from 'react';
import { db } from '@/src/lib/firebase.ts';
import { collection, doc, writeBatch, deleteDoc, updateDoc, setDoc } from 'firebase/firestore';
import { Plus, Edit2, Trash2, Save, X, Package, AlertTriangle, Search } from 'lucide-react';
import { StockItem, StockBackupType } from '@/src/types.ts';
import { toast } from 'react-hot-toast';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface StockManagerProps {
  stocks: StockItem[];
}

import { handleFirestoreError, OperationType } from '@/src/lib/errorUtils.ts';

export default function StockManager({ stocks }: StockManagerProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [isAdding, setIsAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  
  const [formData, setFormData] = useState<Partial<StockItem>>({
    type: '',
    page: 192,
    size: 'K',
    quantity: 0,
    lowStockThreshold: 100
  });

  const filteredStocks = stocks.filter(s => 
    s.type.toLowerCase().includes(searchTerm.toLowerCase()) ||
    s.id.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const resetForm = () => {
    setFormData({
      type: '',
      page: 192,
      size: 'K',
      quantity: 0,
      lowStockThreshold: 100
    });
    setIsAdding(false);
    setEditingId(null);
  };

  const createBackup = async (batch: any, note: string) => {
    const stockSnapshot: Record<string, StockItem> = {};
    stocks.forEach(s => { stockSnapshot[s.id] = s; });
    
    const backupRef = doc(collection(db, 'backups'), `edit_${Date.now()}`);
    batch.set(backupRef, {
      timestamp: new Date().toISOString(),
      stock_snapshot: stockSnapshot,
      type: StockBackupType.EDIT,
      note
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.type || !formData.page || !formData.size) {
      toast.error("Please fill all required fields");
      return;
    }

    const standardizedType = formData.type?.trim().toUpperCase() || '';
    const standardizedSize = formData.size?.trim().toUpperCase() || 'K';
    const standardizedPage = Number(formData.page);
    
    // Compute the ID based on current form values
    const newId = `${standardizedType}_${standardizedPage}_${standardizedSize}`.replace(/\s+/g, '_').toUpperCase();
    const loadingToast = toast.loading(editingId ? "Updating stock..." : "Adding stock...");

    try {
      const batch = writeBatch(db);
      await createBackup(batch, editingId ? `Edit stock: ${standardizedType}` : `Add stock: ${standardizedType}`);

      // If we are editing and the ID has changed (e.g. user changed type/page/size),
      // we need to remove the old document as document IDs are immutable in Firestore.
      if (editingId && editingId !== newId) {
        batch.delete(doc(db, 'stocks', editingId));
      }

      const itemRef = doc(db, 'stocks', newId);
      const itemData: StockItem = {
        id: newId,
        type: standardizedType,
        page: standardizedPage,
        size: standardizedSize as 'K' | 'L',
        quantity: Number(formData.quantity || 0),
        lowStockThreshold: Number(formData.lowStockThreshold || 100)
      };

      batch.set(itemRef, itemData);
      await batch.commit();
      
      toast.success(editingId ? "Stock updated" : "Stock added", { id: loadingToast });
      resetForm();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `stocks/${newId}`);
      toast.dismiss(loadingToast);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this stock item? This action is irreversible.")) return;

    const loadingToast = toast.loading("Deleting stock...");
    try {
      const batch = writeBatch(db);
      await createBackup(batch, `Delete stock: ${id}`);
      
      const itemRef = doc(db, 'stocks', id);
      batch.delete(itemRef);
      await batch.commit();
      
      toast.success("Stock deleted", { id: loadingToast });
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `stocks/${id}`);
      toast.dismiss(loadingToast);
    }
  };

  const startEdit = (item: StockItem) => {
    setEditingId(item.id);
    setFormData(item);
    setIsAdding(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 opacity-40" />
          <input 
            type="text"
            placeholder="Search notebooks..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-white border border-[#141414] text-xs font-mono focus:outline-none focus:ring-2 focus:ring-[#141414]/10"
          />
        </div>
        <button 
          onClick={() => { setIsAdding(true); setEditingId(null); }}
          className="flex items-center justify-center gap-2 bg-[#141414] text-white px-6 py-2 font-bold uppercase tracking-widest text-[10px] hover:opacity-90 transition-opacity"
        >
          <Plus className="w-3 h-3" />
          Add New Stock
        </button>
      </div>

      {/* Form Area */}
      {(isAdding || editingId) && (
        <div className="bg-white border border-[#141414] p-8 shadow-[8px_8px_0px_0px_#141414] mb-12">
          <div className="flex items-center justify-between mb-6">
            <h3 className="font-serif italic text-xl">{editingId ? 'Edit Stock Item' : 'Add New Notebook Type'}</h3>
            <button onClick={resetForm} className="p-1 hover:bg-gray-100 rounded transition-colors">
              <X className="w-5 h-5" />
            </button>
          </div>
          
          <form onSubmit={handleSave} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <div className="space-y-4 md:col-span-2 lg:col-span-3">
              <label className="text-[10px] uppercase font-bold tracking-widest opacity-40">Notebook Type</label>
              <div className="flex flex-wrap gap-2 mb-2">
                {[
                  '4 LINE', '2 LINE', 'CHECKED', 'MATHS RULED', 'RULED', 
                  'OSR', 'UNRULED', 'MATHS UNRULED', 'GEOMENTRY', 'GEOMETRY',
                  'GRAPH', 'COMPOSITION', 'COMPOS', 'ACCOUNTANCY'
                ].map(stdType => (
                  <button
                    key={stdType}
                    type="button"
                    onClick={() => setFormData({ ...formData, type: stdType })}
                    className="px-2 py-1 border border-gray-200 text-[10px] font-mono hover:bg-[#141414] hover:text-white transition-colors"
                  >
                    {stdType}
                  </button>
                ))}
              </div>
              <input 
                value={formData.type}
                onChange={e => setFormData({ ...formData, type: e.target.value.toUpperCase() })}
                className="w-full border border-[#141414] px-4 py-2 text-sm font-mono focus:outline-none uppercase"
                placeholder="Select above or type manually..."
              />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] uppercase font-bold tracking-widest opacity-40">Page Count</label>
              <input 
                type="number"
                value={formData.page}
                onChange={e => setFormData({ ...formData, page: Number(e.target.value) })}
                className="w-full border border-[#141414] px-4 py-2 text-sm font-mono focus:outline-none"
              />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] uppercase font-bold tracking-widest opacity-40">Size (K/L)</label>
              <select 
                value={formData.size}
                onChange={e => setFormData({ ...formData, size: e.target.value as 'K' | 'L' })}
                className="w-full border border-[#141414] px-4 py-2 text-sm font-mono focus:outline-none bg-white"
              >
                <option value="K">K (King)</option>
                <option value="L">L (Long)</option>
              </select>
            </div>
            <div className="space-y-2">
              <label className="text-[10px] uppercase font-bold tracking-widest opacity-40">Current Quantity</label>
              <input 
                type="number"
                value={formData.quantity}
                onChange={e => setFormData({ ...formData, quantity: Number(e.target.value) })}
                className="w-full border border-[#141414] px-4 py-2 text-sm font-mono focus:outline-none"
              />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] uppercase font-bold tracking-widest opacity-40">Low Stock Threshold</label>
              <input 
                type="number"
                value={formData.lowStockThreshold}
                onChange={e => setFormData({ ...formData, lowStockThreshold: Number(e.target.value) })}
                className="w-full border border-[#141414] px-4 py-2 text-sm font-mono focus:outline-none"
              />
            </div>
            <div className="flex items-end">
              <button 
                type="submit"
                className="w-full bg-[#141414] text-white py-2 font-bold uppercase tracking-widest text-[10px] hover:opacity-90 flex items-center justify-center gap-2"
              >
                <Save className="w-4 h-4" />
                {editingId ? 'Update Stock' : 'Create Item'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Stock Table */}
      <div className="bg-white border border-[#141414] overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-[#141414] text-white">
              <th className="p-4 text-[10px] uppercase tracking-widest font-bold">Type</th>
              <th className="p-4 text-[10px] uppercase tracking-widest font-bold">Pages</th>
              <th className="p-4 text-[10px] uppercase tracking-widest font-bold">Size</th>
              <th className="p-4 text-[10px] uppercase tracking-widest font-bold">Stock</th>
              <th className="p-4 text-[10px] uppercase tracking-widest font-bold text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredStocks.map(item => {
              const isLow = item.quantity <= item.lowStockThreshold;
              return (
                <tr key={item.id} className="border-b border-gray-100 last:border-0 hover:bg-gray-50 transition-colors">
                  <td className="p-4">
                    <span className="font-bold text-sm">{item.type}</span>
                  </td>
                  <td className="p-4">
                    <span className="text-xs font-mono opacity-60">{item.page}</span>
                  </td>
                  <td className="p-4">
                    <span className="text-xs font-mono opacity-60">{item.size}</span>
                  </td>
                  <td className="p-4">
                    <div className="flex items-center gap-2">
                       <span className={cn(
                        "font-bold font-mono text-lg",
                        isLow ? "text-amber-600" : "text-[#141414]"
                      )}>
                        {item.quantity.toLocaleString()}
                      </span>
                      {isLow && <AlertTriangle className="w-3 h-3 text-amber-600" />}
                    </div>
                  </td>
                  <td className="p-4 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button 
                        onClick={() => startEdit(item)}
                        className="p-2 hover:bg-gray-200 rounded transition-colors text-gray-600"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button 
                        onClick={() => handleDelete(item.id)}
                        className="p-2 hover:bg-red-50 rounded transition-colors text-red-500"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
            {filteredStocks.length === 0 && (
              <tr>
                <td colSpan={5} className="p-20 text-center opacity-40">
                  <Package className="w-8 h-8 mx-auto mb-4" />
                  <p className="font-mono text-[10px] uppercase tracking-widest">No matching stock found</p>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
