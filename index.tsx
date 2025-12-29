import React, { useState, useEffect, useMemo } from 'react';
import { 
  StyleSheet, 
  View, 
  Text, 
  ScrollView, 
  TouchableOpacity, 
  Modal, 
  TextInput, 
  Alert, 
  SafeAreaView,
  Platform,
  ActivityIndicator,
  Dimensions
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ImagePicker from 'expo-image-picker';
import { 
  Plus, 
  Camera, 
  ChevronRight, 
  Clock, 
  Trash2, 
  Utensils, 
  X,
  AlertTriangle,
  Home,
  List as ListIcon,
  ChefHat,
  Settings as SettingsIcon,
  AlertCircle,
  Package,
  Image as ImageIcon
} from 'lucide-react-native';

import { 
  Category, 
  Ingredient, 
  ShelfLifeUnit, 
  QuantityUnit, 
  IngredientStatus, 
  ConsumptionRecord, 
  ConsumptionReason,
  UserProfile
} from './types';
import { CATEGORIES, QUANTITY_UNITS, SHELF_LIFE_UNITS } from './constants';
import { extractFoodInfoFromImage } from './services/geminiService';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const IS_WEB = Platform.OS === 'web';

/**
 * 核心逻辑与工具函数
 */
const addTime = (date: string, value: number, unit: ShelfLifeUnit): string => {
  const d = new Date(date);
  if (unit === ShelfLifeUnit.DAY) d.setDate(d.getDate() + value);
  else if (unit === ShelfLifeUnit.MONTH) d.setMonth(d.getMonth() + value);
  else if (unit === ShelfLifeUnit.YEAR) d.setFullYear(d.getFullYear() + value);
  return d.toISOString();
};

const getRemainingDays = (expiry: string): number => {
  const diff = new Date(expiry).getTime() - new Date().getTime();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
};

const formatShortDate = (date: string) => {
  return new Date(date).toLocaleDateString('zh-CN', { month: 'numeric', day: 'numeric' });
};

export default function App() {
  // --- State ---
  const [currentUser] = useState<UserProfile>({ id: 'user_1', name: '默认用户', avatar: '👤' });
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [consumptions, setConsumptions] = useState<ConsumptionRecord[]>([]);
  
  const [activeTab, setActiveTab] = useState<'home' | 'list' | 'recipes' | 'settings'>('home');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isConsumeModalOpen, setIsConsumeModalOpen] = useState<Ingredient | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<Category | 'all'>('all');

  // --- Add Form State ---
  const [newName, setNewName] = useState('');
  const [newLife, setNewLife] = useState('7');
  const [newUnit, setNewUnit] = useState<QuantityUnit>(QuantityUnit.PCS);

  // --- Load/Save Data (AsyncStorage) ---
  useEffect(() => {
    const loadData = async () => {
      try {
        const storedIngredients = await AsyncStorage.getItem(`ingredients_${currentUser.id}`);
        if (storedIngredients) setIngredients(JSON.parse(storedIngredients));
      } catch (e) { console.error(e); }
    };
    loadData();
  }, []);

  useEffect(() => {
    AsyncStorage.setItem(`ingredients_${currentUser.id}`, JSON.stringify(ingredients));
  }, [ingredients]);

  // --- Logic ---
  const stats = useMemo(() => {
    const active = ingredients.filter(i => i.status === IngredientStatus.ACTIVE);
    const expiringSoon = active.filter(i => getRemainingDays(i.expiryDate) <= 3).length;
    return { total: active.length, expiringSoon };
  }, [ingredients]);

  const handleAdd = () => {
    if (!newName) return Alert.alert('提示', '请输入名称');
    const ingredient: Ingredient = {
      id: Math.random().toString(36).substring(7),
      userId: currentUser.id,
      name: newName,
      category: 'others',
      productionDate: new Date().toISOString(),
      shelfLifeValue: parseInt(newLife),
      shelfLifeUnit: ShelfLifeUnit.DAY,
      expiryDate: addTime(new Date().toISOString(), parseInt(newLife), ShelfLifeUnit.DAY),
      initialQuantity: 1,
      currentQuantity: 1,
      quantityUnit: newUnit,
      status: IngredientStatus.ACTIVE,
      createdAt: new Date().toISOString(),
    };
    setIngredients([ingredient, ...ingredients]);
    setIsAddModalOpen(false);
    setNewName('');
  };

  const handleConsume = (id: string) => {
    setIngredients(ingredients.map(i => i.id === id ? { ...i, status: IngredientStatus.CONSUMED } : i));
    setIsConsumeModalOpen(null);
  };

  const pickImage = async () => {
    setIsProcessing(true);
    const result = await ImagePicker.launchCameraAsync({ base64: true, quality: 0.5 });
    if (!result.canceled && result.assets[0].base64) {
      const info = await extractFoodInfoFromImage(result.assets[0].base64);
      if (info) {
        setNewName(info.name);
        setNewLife(info.shelfLifeValue?.toString() || '7');
      }
    }
    setIsProcessing(false);
  };

  // --- UI Components ---
  const IngredientItem = ({ item }: { item: Ingredient }) => {
    const remaining = getRemainingDays(item.expiryDate);
    const isRisk = remaining <= 2;
    const cat = CATEGORIES.find(c => c.id === item.category);

    return (
      <TouchableOpacity style={styles.card} onPress={() => setIsConsumeModalOpen(item)}>
        <View style={[styles.cardIcon, { backgroundColor: cat?.bgColor }]}>
          {cat ? <cat.icon size={20} color={cat.color} /> : <Package size={20} color="#64748b" />}
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.cardName}>{item.name}</Text>
          <Text style={styles.cardDetail}>{formatShortDate(item.expiryDate)} 过期</Text>
        </View>
        <View style={[styles.badge, { backgroundColor: isRisk ? '#fee2e2' : '#f1f5f9' }]}>
          <Text style={[styles.badgeText, { color: isRisk ? '#ef4444' : '#64748b' }]}>
            {remaining <= 0 ? '已过期' : `${remaining}天`}
          </Text>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.root}>
      <View style={styles.responsiveContainer}>
        {activeTab === 'home' && (
          <ScrollView style={styles.content}>
            <View style={styles.header}>
              <View>
                <Text style={styles.headerTitle}>FreshTrack</Text>
                <Text style={styles.headerSub}>管理你的厨房库存</Text>
              </View>
              <Text style={{ fontSize: 32 }}>{currentUser.avatar}</Text>
            </View>

            <View style={styles.statsRow}>
              <View style={styles.statBox}>
                <Text style={styles.statLabel}>当前库存</Text>
                <Text style={styles.statValue}>{stats.total}</Text>
              </View>
              <View style={[styles.statBox, { borderColor: stats.expiringSoon > 0 ? '#fecaca' : '#f1f5f9' }]}>
                <Text style={styles.statLabel}>即将过期</Text>
                <Text style={[styles.statValue, { color: stats.expiringSoon > 0 ? '#ef4444' : '#1e293b' }]}>
                  {stats.expiringSoon}
                </Text>
              </View>
            </View>

            <Text style={styles.sectionTitle}>最近加入</Text>
            {ingredients.filter(i => i.status === IngredientStatus.ACTIVE).slice(0, 5).map(item => (
              <IngredientItem key={item.id} item={item} />
            ))}
          </ScrollView>
        )}

        {activeTab === 'list' && (
          <ScrollView style={styles.content}>
            <Text style={styles.sectionTitle}>所有食材</Text>
            {ingredients.filter(i => i.status === IngredientStatus.ACTIVE).map(item => (
              <IngredientItem key={item.id} item={item} />
            ))}
          </ScrollView>
        )}

        {/* Navigation Bar */}
        <View style={styles.navBar}>
          <TouchableOpacity onPress={() => setActiveTab('home')}><Home color={activeTab === 'home' ? '#4f46e5' : '#94a3b8'} /></TouchableOpacity>
          <TouchableOpacity onPress={() => setActiveTab('list')}><ListIcon color={activeTab === 'list' ? '#4f46e5' : '#94a3b8'} /></TouchableOpacity>
          <TouchableOpacity style={styles.fab} onPress={() => setIsAddModalOpen(true)}><Plus color="#fff" size={30} /></TouchableOpacity>
          <TouchableOpacity onPress={() => setActiveTab('recipes')}><ChefHat color={activeTab === 'recipes' ? '#4f46e5' : '#94a3b8'} /></TouchableOpacity>
          <TouchableOpacity onPress={() => setActiveTab('settings')}><SettingsIcon color={activeTab === 'settings' ? '#4f46e5' : '#94a3b8'} /></TouchableOpacity>
        </View>

        {/* Add Modal */}
        <Modal visible={isAddModalOpen} animationType="slide">
          <SafeAreaView style={{ flex: 1 }}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>新食材入库</Text>
                <TouchableOpacity onPress={() => setIsAddModalOpen(false)}><X color="#64748b" /></TouchableOpacity>
              </View>
              
              <TouchableOpacity style={styles.aiBtn} onPress={pickImage} disabled={isProcessing}>
                {isProcessing ? <ActivityIndicator color="#4f46e5" /> : <Camera color="#4f46e5" />}
                <Text style={styles.aiBtnText}>{isProcessing ? 'AI 识别中...' : '拍照自动填充'}</Text>
              </TouchableOpacity>

              <TextInput 
                style={styles.input} 
                placeholder="名称" 
                value={newName} 
                onChangeText={setNewName} 
              />
              <TextInput 
                style={styles.input} 
                placeholder="保质期 (天)" 
                keyboardType="numeric" 
                value={newLife} 
                onChangeText={setNewLife} 
              />
              
              <TouchableOpacity style={styles.submitBtn} onPress={handleAdd}>
                <Text style={styles.submitBtnText}>确认入库</Text>
              </TouchableOpacity>
            </View>
          </SafeAreaView>
        </Modal>

        {/* Consume Modal */}
        <Modal visible={!!isConsumeModalOpen} transparent animationType="fade">
          <View style={styles.overlay}>
            <View style={styles.popup}>
              <Text style={styles.popupTitle}>标记为已消耗？</Text>
              <Text style={styles.popupSub}>{isConsumeModalOpen?.name}</Text>
              <View style={styles.row}>
                <TouchableOpacity style={styles.cancelBtn} onPress={() => setIsConsumeModalOpen(null)}>
                  <Text>取消</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.confirmBtn} onPress={() => handleConsume(isConsumeModalOpen!.id)}>
                  <Text style={{ color: '#fff' }}>确认消耗</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#f8fafc', alignItems: 'center' },
  responsiveContainer: { flex: 1, width: '100%', maxWidth: 600, backgroundColor: '#fff' },
  content: { flex: 1, padding: 20 },
  header: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 30 },
  headerTitle: { fontSize: 28, fontWeight: 'bold', color: '#1e293b' },
  headerSub: { color: '#64748b' },
  statsRow: { flexDirection: 'row', gap: 12, marginBottom: 30 },
  statBox: { flex: 1, padding: 16, backgroundColor: '#fff', borderRadius: 16, borderWidth: 1, borderColor: '#f1f5f9' },
  statLabel: { fontSize: 12, color: '#64748b', marginBottom: 4 },
  statValue: { fontSize: 24, fontWeight: 'bold' },
  sectionTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: 16 },
  card: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', padding: 16, borderRadius: 16, marginBottom: 12, borderWidth: 1, borderColor: '#f1f5f9' },
  cardIcon: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  cardName: { fontWeight: 'bold', color: '#1e293b' },
  cardDetail: { fontSize: 12, color: '#94a3b8' },
  badge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  badgeText: { fontSize: 10, fontWeight: 'bold' },
  navBar: { height: 80, flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center', borderTopWidth: 1, borderTopColor: '#f1f5f9', backgroundColor: '#fff' },
  fab: { width: 56, height: 56, backgroundColor: '#4f46e5', borderRadius: 28, alignItems: 'center', justifyContent: 'center', marginTop: -40, elevation: 4 },
  modalContent: { padding: 24, gap: 16 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 20 },
  modalTitle: { fontSize: 20, fontWeight: 'bold' },
  aiBtn: { backgroundColor: '#f5f3ff', padding: 20, borderRadius: 16, alignItems: 'center', borderStyle: 'dashed', borderWidth: 2, borderColor: '#ddd6fe' },
  aiBtnText: { color: '#4f46e5', fontWeight: 'bold', marginTop: 8 },
  input: { backgroundColor: '#f8fafc', padding: 16, borderRadius: 12 },
  submitBtn: { backgroundColor: '#4f46e5', padding: 18, borderRadius: 12, alignItems: 'center', marginTop: 20 },
  submitBtnText: { color: '#fff', fontWeight: 'bold' },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center' },
  popup: { backgroundColor: '#fff', padding: 24, borderRadius: 20, width: '80%', maxWidth: 300 },
  popupTitle: { fontSize: 18, fontWeight: 'bold', textAlign: 'center' },
  popupSub: { textAlign: 'center', color: '#64748b', marginVertical: 10 },
  row: { flexDirection: 'row', gap: 10, marginTop: 20 },
  cancelBtn: { flex: 1, padding: 14, alignItems: 'center', borderRadius: 12, backgroundColor: '#f1f5f9' },
  confirmBtn: { flex: 1, padding: 14, alignItems: 'center', borderRadius: 12, backgroundColor: '#4f46e5' },
});
