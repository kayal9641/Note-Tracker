import React from 'react';
import { Package, AlertTriangle, ArrowUpRight } from 'lucide-react';
import { StockItem } from '@/src/types.ts';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface InventoryGridProps {
  stocks: StockItem[];
}

export default function InventoryGrid({ stocks }: InventoryGridProps) {
  const lowStockThreshold = 100; // Generic threshold for highlighting

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {stocks.map((item) => {
          const isLow = item.quantity <= (item.lowStockThreshold || lowStockThreshold);
          
          return (
            <div 
              key={item.id}
              className={cn(
                "group bg-white border p-6 transition-all duration-300 relative overflow-hidden",
                isLow ? "border-amber-500 shadow-[4px_4px_0px_0px_#f59e0b]" : "border-[#141414] shadow-[4px_4px_0px_0px_#141414]"
              )}
            >
              <div className="flex justify-between items-start mb-4">
                <div className={cn(
                  "p-2 rounded",
                  isLow ? "bg-amber-100 text-amber-600" : "bg-gray-100 text-gray-600"
                )}>
                  <Package className="w-5 h-5" />
                </div>
                {isLow && (
                  <div className="flex items-center gap-1 text-[10px] font-bold text-amber-600 uppercase tracking-widest bg-amber-50 px-2 py-1 rounded">
                    <AlertTriangle className="w-3 h-3" />
                    Low Stock
                  </div>
                )}
              </div>

              <h3 className="font-bold text-lg mb-1 leading-tight group-hover:italic transition-all">
                {item.type}
              </h3>
              <div className="flex items-center gap-2 text-xs font-mono opacity-60 uppercase tracking-widest mb-6">
                <span>{item.page} Pages</span>
                <span className="w-1 h-1 rounded-full bg-current" />
                <span>Size {item.size}</span>
              </div>

              <div className="flex items-end justify-between">
                <div>
                  <p className="text-[10px] uppercase font-bold tracking-widest opacity-40 mb-1">Available Qty</p>
                  <p className={cn(
                    "text-3xl font-bold font-mono tracking-tighter",
                    isLow ? "text-amber-600" : "text-[#141414]"
                  )}>
                    {item.quantity.toLocaleString()}
                  </p>
                </div>
                <div className="text-[10px] font-mono opacity-0 group-hover:opacity-40 transition-opacity uppercase tracking-widest">
                  ID: {item.id}
                </div>
              </div>

              {/* Decorative detail */}
              <div className="absolute top-0 right-0 p-4 transform translate-x-4 -translate-y-4 group-hover:translate-x-0 group-hover:translate-y-0 opacity-0 group-hover:opacity-100 transition-all">
                <ArrowUpRight className="w-4 h-4" />
              </div>
            </div>
          );
        })}
      </div>

      {stocks.length === 0 && (
        <div className="border border-[#141414] border-dashed p-20 flex flex-col items-center justify-center text-center">
          <Package className="w-12 h-12 opacity-20 mb-4" />
          <p className="font-serif italic text-xl">No inventory items found.</p>
          <p className="text-sm opacity-60">Try re-uploading the stock list.</p>
        </div>
      )}
    </div>
  );
}
