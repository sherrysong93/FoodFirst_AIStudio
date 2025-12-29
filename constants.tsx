import React from 'react';
import { 
  Carrot, 
  Apple, 
  Milk, 
  Beef, 
  Fish, 
  Package,
} from 'lucide-react-native';
import { Category } from './types';

export const CATEGORIES: { id: Category; label: string; icon: any; color: string; bgColor: string }[] = [
  { id: 'vegetables', label: '蔬菜', icon: Carrot, color: '#059669', bgColor: '#ecfdf5' },
  { id: 'fruits', label: '水果', icon: Apple, color: '#e11d48', bgColor: '#fff1f2' },
  { id: 'dairy', label: '乳制品', icon: Milk, color: '#0284c7', bgColor: '#f0f9ff' },
  { id: 'meat', label: '肉类', icon: Beef, color: '#ea580c', bgColor: '#fff7ed' },
  { id: 'fish', label: '鱼类', icon: Fish, color: '#0891b2', bgColor: '#ecfeff' },
  { id: 'others', label: '其他', icon: Package, color: '#475569', bgColor: '#f8fafc' },
];

export const QUANTITY_UNITS = [
  { value: 'g', label: '克' },
  { value: 'ml', label: '毫升' },
  { value: 'pcs', label: '个/件' },
];

export const SHELF_LIFE_UNITS = [
  { value: 'day', label: '天' },
  { value: 'month', label: '月' },
  { value: 'year', label: '年' },
];
