export enum StockBackupType {
  INITIAL = 'initial',
  EDIT = 'edit',
  TRANSACTION = 'transaction'
}

export interface StockItem {
  id: string; // type_page_size
  type: string;
  page: number;
  size: 'K' | 'L';
  quantity: number;
  lowStockThreshold: number;
}

export interface Backup {
  id?: string;
  timestamp: string;
  stock_snapshot: Record<string, StockItem>;
  type: StockBackupType;
  note?: string;
}

export interface Transaction {
  id?: string;
  date: string;
  classInputs: Record<string, number>; 
  totalUsed: Record<string, number>; // stockId -> count
  timestamp: string;
}
