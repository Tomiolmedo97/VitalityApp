'use client'

import React, { useState, useEffect, useCallback } from 'react';

// Helper functions for localStorage
const storage = {
  get: (key) => {
    if (typeof window === 'undefined') return null;
    try {
      const item = localStorage.getItem(key);
      return item ? JSON.parse(item) : null;
    } catch (e) {
      console.error('Error reading from localStorage:', e);
      return null;
    }
  },
  set: (key, value) => {
    if (typeof window === 'undefined') return;
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (e) {
      console.error('Error writing to localStorage:', e);
    }
  },
  remove: (key) => {
    if (typeof window === 'undefined') return;
    try {
      localStorage.removeItem(key);
    } catch (e) {
      console.error('Error removing from localStorage:', e);
    }
  }
};

const VitalityApp = () => {
  // Core state
  const [activeTab, setActiveTab] = useState('water');
  const [darkMode, setDarkMode] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  
  // Modals
  const [activeModal, setActiveModal] = useState(null);
  
  // Animation
  const [animateWater, setAnimateWater] = useState(false);
  
  // Form states
  const [newFood, setNewFood] = useState({ name: '', calories: '', protein: '', carbs: '', fat: '', portion: '', meal: 'snacks' });
  const [searchQuery, setSearchQuery] = useState('');
  const [newMealName, setNewMealName] = useState('');
  const [selectedFoodsForMeal, setSelectedFoodsForMeal] = useState([]);
  
  // User profile for TDEE
  const [profile, setProfile] = useState({
    age: '',
    gender: 'male',
    height: '',
    activityLevel: 'moderate',
    goalType: 'maintain'
  });
  
  // Weight tracking
  const [weightEntries, setWeightEntries] = useState([]);
  const [newWeight, setNewWeight] = useState('');
  const [bodyMeasurements, setBodyMeasurements] = useState({
    chest: '',
    waist: '',
    hips: '',
    arms: '',
    thighs: ''
  });

  // Today's data
  const [todayData, setTodayData] = useState({
    date: new Date().toISOString().split('T')[0],
    water: 0,
    foods: [],
    notes: ''
  });
  
  // History & saved data
  const [history, setHistory] = useState([]);
  const [favorites, setFavorites] = useState([]);
  const [recentFoods, setRecentFoods] = useState([]);
  const [savedMeals, setSavedMeals] = useState([]);
  
  // Goals
  const [goals, setGoals] = useState({
    water: 2500,
    calories: 2000,
    protein: 150,
    carbs: 250,
    fat: 65,
    mealDistribution: {
      breakfast: 25,
      lunch: 35,
      dinner: 30,
      snacks: 10
    }
  });

  const [reminders, setReminders] = useState({
    enabled: false,
    waterInterval: 60
  });

  // Helpers
  const getTodayString = () => new Date().toISOString().split('T')[0];
  const getYesterdayString = () => {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    return d.toISOString().split('T')[0];
  };

  // TDEE Calculator
  const calculateTDEE = () => {
    if (!profile.age || !profile.height || weightEntries.length === 0) return null;
    
    const weight = weightEntries[0].weight;
    const height = parseFloat(profile.height);
    const age = parseInt(profile.age);
    
    let bmr;
    if (profile.gender === 'male') {
      bmr = 10 * weight + 6.25 * height - 5 * age + 5;
    } else {
      bmr = 10 * weight + 6.25 * height - 5 * age - 161;
    }
    
    const activityMultipliers = {
      sedentary: 1.2,
      light: 1.375,
      moderate: 1.55,
      active: 1.725,
      veryActive: 1.9
    };
    
    const tdee = bmr * activityMultipliers[profile.activityLevel];
    
    let targetCalories = tdee;
    if (profile.goalType === 'lose') targetCalories = tdee - 500;
    if (profile.goalType === 'gain') targetCalories = tdee + 300;
    
    const protein = Math.round(weight * 2);
    const fat = Math.round((targetCalories * 0.25) / 9);
    const carbs = Math.round((targetCalories - protein * 4 - fat * 9) / 4);
    
    return {
      bmr: Math.round(bmr),
      tdee: Math.round(tdee),
      targetCalories: Math.round(targetCalories),
      protein,
      carbs,
      fat
    };
  };

  const applyTDEEToGoals = () => {
    const tdee = calculateTDEE();
    if (tdee) {
      const newGoals = {
        ...goals,
        calories: tdee.targetCalories,
        protein: tdee.protein,
        carbs: tdee.carbs,
        fat: tdee.fat
      };
      setGoals(newGoals);
      saveGoals(newGoals);
      setActiveModal(null);
    }
  };

  const calculateBMI = () => {
    if (!profile.height || weightEntries.length === 0) return null;
    const weight = weightEntries[0].weight;
    const heightM = parseFloat(profile.height) / 100;
    const bmi = weight / (heightM * heightM);
    return bmi.toFixed(1);
  };

  const getBMICategory = (bmi) => {
    if (bmi < 18.5) return { label: 'Bajo peso', color: '#3b82f6' };
    if (bmi < 25) return { label: 'Normal', color: '#22c55e' };
    if (bmi < 30) return { label: 'Sobrepeso', color: '#f59e0b' };
    return { label: 'Obesidad', color: '#ef4444' };
  };

  // Load data from localStorage on mount
  useEffect(() => {
    const loadData = () => {
      const savedGoals = storage.get('vitality-goals');
      const savedDarkMode = storage.get('vitality-darkmode');
      const savedReminders = storage.get('vitality-reminders');
      const savedHistory = storage.get('vitality-history');
      const savedProfile = storage.get('vitality-profile');
      const savedWeightEntries = storage.get('vitality-weightEntries');
      const savedFavorites = storage.get('vitality-favorites');
      const savedRecentFoods = storage.get('vitality-recentFoods');
      const savedSavedMeals = storage.get('vitality-savedMeals');
      const savedMeasurements = storage.get('vitality-measurements');
      
      if (savedGoals) setGoals(savedGoals);
      if (savedDarkMode !== null) setDarkMode(savedDarkMode);
      if (savedReminders) setReminders(savedReminders);
      if (savedHistory) setHistory(savedHistory);
      if (savedProfile) setProfile(savedProfile);
      if (savedWeightEntries) setWeightEntries(savedWeightEntries);
      if (savedFavorites) setFavorites(savedFavorites);
      if (savedRecentFoods) setRecentFoods(savedRecentFoods);
      if (savedSavedMeals) setSavedMeals(savedSavedMeals);
      if (savedMeasurements) setBodyMeasurements(savedMeasurements);
      
      // Load today's data
      const todayString = getTodayString();
      const savedTodayData = storage.get(`vitality-day-${todayString}`);
      if (savedTodayData) {
        setTodayData(savedTodayData);
      }
      
      setIsLoading(false);
    };
    
    loadData();
  }, []);

  // Save functions
  const saveTodayData = useCallback((data) => {
    storage.set(`vitality-day-${data.date}`, data);
    
    const totals = data.foods.reduce((acc, f) => ({
      calories: acc.calories + (f.calories || 0),
      protein: acc.protein + (f.protein || 0),
      carbs: acc.carbs + (f.carbs || 0),
      fat: acc.fat + (f.fat || 0)
    }), { calories: 0, protein: 0, carbs: 0, fat: 0 });
    
    const newHistory = [...history];
    const idx = newHistory.findIndex(h => h.date === data.date);
    const entry = { date: data.date, water: data.water, ...totals };
    
    if (idx >= 0) newHistory[idx] = entry;
    else newHistory.unshift(entry);
    
    const trimmed = newHistory.slice(0, 60);
    setHistory(trimmed);
    storage.set('vitality-history', trimmed);
  }, [history]);

  const saveGoals = (g) => { setGoals(g); storage.set('vitality-goals', g); };
  const saveProfile = (p) => { setProfile(p); storage.set('vitality-profile', p); };
  const saveWeightEntries = (w) => { setWeightEntries(w); storage.set('vitality-weightEntries', w); };
  const saveFavorites = (f) => { setFavorites(f); storage.set('vitality-favorites', f); };
  const saveRecentFoods = (r) => { setRecentFoods(r); storage.set('vitality-recentFoods', r); };
  const saveSavedMeals = (m) => { setSavedMeals(m); storage.set('vitality-savedMeals', m); };
  const saveMeasurements = (m) => { setBodyMeasurements(m); storage.set('vitality-measurements', m); };

  const toggleDarkMode = () => {
    const newMode = !darkMode;
    setDarkMode(newMode);
    storage.set('vitality-darkmode', newMode);
  };

  // Water functions
  const addWater = (amount) => {
    setAnimateWater(true);
    const newData = { ...todayData, water: Math.max(0, todayData.water + amount) };
    setTodayData(newData);
    saveTodayData(newData);
    setTimeout(() => setAnimateWater(false), 500);
  };

  // Food functions
  const addFood = (food, meal = 'snacks') => {
    const newFoodItem = {
      ...food,
      id: Date.now() + Math.random(),
      meal: food.meal || meal,
      time: new Date().toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' })
    };
    const newData = { ...todayData, foods: [...todayData.foods, newFoodItem] };
    setTodayData(newData);
    saveTodayData(newData);
    
    const newRecent = [food, ...recentFoods.filter(f => f.name !== food.name)].slice(0, 15);
    saveRecentFoods(newRecent);
  };

  const removeFood = (id) => {
    const newData = { ...todayData, foods: todayData.foods.filter(f => f.id !== id) };
    setTodayData(newData);
    saveTodayData(newData);
  };

  const addCustomFood = () => {
    if (newFood.name && newFood.calories) {
      addFood({
        name: newFood.name,
        calories: parseInt(newFood.calories) || 0,
        protein: parseInt(newFood.protein) || 0,
        carbs: parseInt(newFood.carbs) || 0,
        fat: parseInt(newFood.fat) || 0,
        portion: newFood.portion || '1 porción',
        meal: newFood.meal
      });
      setNewFood({ name: '', calories: '', protein: '', carbs: '', fat: '', portion: '', meal: 'snacks' });
      setActiveModal(null);
    }
  };

  // Favorites
  const toggleFavorite = (food) => {
    const exists = favorites.find(f => f.name === food.name);
    if (exists) {
      saveFavorites(favorites.filter(f => f.name !== food.name));
    } else {
      saveFavorites([...favorites, { ...food, id: undefined }]);
    }
  };

  const isFavorite = (foodName) => favorites.some(f => f.name === foodName);

  // Saved Meals
  const saveMeal = () => {
    if (newMealName && selectedFoodsForMeal.length > 0) {
      const meal = {
        id: Date.now(),
        name: newMealName,
        foods: selectedFoodsForMeal,
        totalCalories: selectedFoodsForMeal.reduce((a, f) => a + f.calories, 0),
        totalProtein: selectedFoodsForMeal.reduce((a, f) => a + f.protein, 0),
        totalCarbs: selectedFoodsForMeal.reduce((a, f) => a + f.carbs, 0),
        totalFat: selectedFoodsForMeal.reduce((a, f) => a + f.fat, 0)
      };
      saveSavedMeals([...savedMeals, meal]);
      setNewMealName('');
      setSelectedFoodsForMeal([]);
      setActiveModal(null);
    }
  };

  const addSavedMeal = (meal, mealType) => {
    meal.foods.forEach(food => addFood(food, mealType));
  };

  const deleteSavedMeal = (id) => {
    saveSavedMeals(savedMeals.filter(m => m.id !== id));
  };

  // Copy yesterday
  const copyYesterday = () => {
    const yesterdayString = getYesterdayString();
    const yesterdayData = storage.get(`vitality-day-${yesterdayString}`);
    
    if (yesterdayData && yesterdayData.foods && yesterdayData.foods.length > 0) {
      const newFoods = yesterdayData.foods.map(f => ({
        ...f,
        id: Date.now() + Math.random(),
        time: new Date().toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' })
      }));
      const newData = { ...todayData, foods: [...todayData.foods, ...newFoods] };
      setTodayData(newData);
      saveTodayData(newData);
      return true;
    }
    return false;
  };

  // Weight tracking
  const addWeightEntry = () => {
    if (newWeight) {
      const entry = {
        date: getTodayString(),
        weight: parseFloat(newWeight),
        measurements: { ...bodyMeasurements }
      };
      const newEntries = [entry, ...weightEntries.filter(e => e.date !== entry.date)].slice(0, 365);
      saveWeightEntries(newEntries);
      saveMeasurements(bodyMeasurements);
      setNewWeight('');
    }
  };

  // Calculations
  const totals = todayData.foods.reduce((acc, food) => ({
    calories: acc.calories + (food.calories || 0),
    protein: acc.protein + (food.protein || 0),
    carbs: acc.carbs + (food.carbs || 0),
    fat: acc.fat + (food.fat || 0)
  }), { calories: 0, protein: 0, carbs: 0, fat: 0 });

  const getMealGoal = (meal) => Math.round(goals.calories * goals.mealDistribution[meal] / 100);

  const waterPercentage = Math.min((todayData.water / goals.water) * 100, 100);

  const calculateStreak = () => {
    let streak = 0;
    const sorted = [...history].sort((a, b) => new Date(b.date) - new Date(a.date));
    for (const day of sorted) {
      if (day.water >= goals.water * 0.8) streak++;
      else break;
    }
    return streak;
  };

  // Food database
  const foodDatabase = [
    { name: 'Huevos revueltos (2)', calories: 180, protein: 12, carbs: 2, fat: 14, category: 'desayuno' },
    { name: 'Avena con leche', calories: 280, protein: 10, carbs: 48, fat: 6, category: 'desayuno' },
    { name: 'Tostadas con palta', calories: 320, protein: 6, carbs: 28, fat: 22, category: 'desayuno' },
    { name: 'Yogur griego', calories: 100, protein: 17, carbs: 6, fat: 1, category: 'desayuno' },
    { name: 'Granola (50g)', calories: 220, protein: 5, carbs: 36, fat: 8, category: 'desayuno' },
    { name: 'Medialunas (2)', calories: 340, protein: 6, carbs: 38, fat: 18, category: 'desayuno' },
    { name: 'Café con leche', calories: 120, protein: 6, carbs: 10, fat: 6, category: 'bebidas' },
    { name: 'Café solo', calories: 5, protein: 0, carbs: 1, fat: 0, category: 'bebidas' },
    { name: 'Té verde', calories: 2, protein: 0, carbs: 0, fat: 0, category: 'bebidas' },
    { name: 'Jugo de naranja', calories: 110, protein: 2, carbs: 26, fat: 0, category: 'bebidas' },
    { name: 'Licuado de banana', calories: 180, protein: 4, carbs: 36, fat: 2, category: 'bebidas' },
    { name: 'Pechuga de pollo (150g)', calories: 165, protein: 31, carbs: 0, fat: 4, category: 'proteínas' },
    { name: 'Carne vacuna (150g)', calories: 250, protein: 26, carbs: 0, fat: 16, category: 'proteínas' },
    { name: 'Salmón (150g)', calories: 280, protein: 30, carbs: 0, fat: 18, category: 'proteínas' },
    { name: 'Atún en lata', calories: 120, protein: 26, carbs: 0, fat: 1, category: 'proteínas' },
    { name: 'Milanesa de pollo', calories: 350, protein: 28, carbs: 18, fat: 18, category: 'proteínas' },
    { name: 'Milanesa de carne', calories: 420, protein: 24, carbs: 20, fat: 28, category: 'proteínas' },
    { name: 'Arroz blanco (150g)', calories: 195, protein: 4, carbs: 43, fat: 0, category: 'carbohidratos' },
    { name: 'Arroz integral (150g)', calories: 170, protein: 4, carbs: 36, fat: 1, category: 'carbohidratos' },
    { name: 'Pasta cocida (150g)', calories: 220, protein: 8, carbs: 43, fat: 1, category: 'carbohidratos' },
    { name: 'Papa hervida (150g)', calories: 130, protein: 3, carbs: 30, fat: 0, category: 'carbohidratos' },
    { name: 'Pan integral (2 rebanadas)', calories: 160, protein: 8, carbs: 28, fat: 2, category: 'carbohidratos' },
    { name: 'Ensalada mixta', calories: 80, protein: 3, carbs: 10, fat: 4, category: 'vegetales' },
    { name: 'Ensalada César', calories: 320, protein: 12, carbs: 14, fat: 24, category: 'vegetales' },
    { name: 'Verduras salteadas', calories: 120, protein: 4, carbs: 16, fat: 5, category: 'vegetales' },
    { name: 'Brócoli (150g)', calories: 50, protein: 4, carbs: 10, fat: 0, category: 'vegetales' },
    { name: 'Banana', calories: 105, protein: 1, carbs: 27, fat: 0, category: 'frutas' },
    { name: 'Manzana', calories: 95, protein: 0, carbs: 25, fat: 0, category: 'frutas' },
    { name: 'Naranja', calories: 62, protein: 1, carbs: 15, fat: 0, category: 'frutas' },
    { name: 'Frutillas (150g)', calories: 48, protein: 1, carbs: 12, fat: 0, category: 'frutas' },
    { name: 'Almendras (30g)', calories: 170, protein: 6, carbs: 6, fat: 15, category: 'snacks' },
    { name: 'Nueces (30g)', calories: 185, protein: 4, carbs: 4, fat: 18, category: 'snacks' },
    { name: 'Barra de cereal', calories: 140, protein: 2, carbs: 26, fat: 4, category: 'snacks' },
    { name: 'Chocolate (30g)', calories: 160, protein: 2, carbs: 17, fat: 9, category: 'snacks' },
    { name: 'Empanada de carne', calories: 280, protein: 10, carbs: 24, fat: 16, category: 'comidas' },
    { name: 'Pizza (2 porciones)', calories: 540, protein: 22, carbs: 58, fat: 24, category: 'comidas' },
    { name: 'Hamburguesa completa', calories: 550, protein: 28, carbs: 40, fat: 32, category: 'comidas' },
    { name: 'Sándwich jamón y queso', calories: 350, protein: 18, carbs: 32, fat: 16, category: 'comidas' },
    { name: 'Tarta de verduras', calories: 280, protein: 10, carbs: 22, fat: 18, category: 'comidas' },
  ];

  const filteredFoods = searchQuery.length > 0 
    ? foodDatabase.filter(f => f.name.toLowerCase().includes(searchQuery.toLowerCase()))
    : foodDatabase;

  const groupedFoods = filteredFoods.reduce((acc, food) => {
    if (!acc[food.category]) acc[food.category] = [];
    acc[food.category].push(food);
    return acc;
  }, {});

  // Theme
  const theme = darkMode ? {
    bg: 'linear-gradient(180deg, #0f172a 0%, #1e293b 100%)',
    card: '#1e293b',
    cardAlt: '#334155',
    text: '#f1f5f9',
    textSecondary: '#94a3b8',
    accent: '#06b6d4',
    border: '#334155',
    inputBg: '#0f172a',
  } : {
    bg: 'linear-gradient(180deg, #ecfeff 0%, #f8fafc 40%, #fffbeb 100%)',
    card: '#ffffff',
    cardAlt: '#f8fafc',
    text: '#0f172a',
    textSecondary: '#64748b',
    accent: '#0891b2',
    border: '#e2e8f0',
    inputBg: '#ffffff',
  };

  const mealLabels = {
    breakfast: { label: 'Desayuno', icon: '🌅', color: '#f59e0b' },
    lunch: { label: 'Almuerzo', icon: '☀️', color: '#22c55e' },
    dinner: { label: 'Cena', icon: '🌙', color: '#8b5cf6' },
    snacks: { label: 'Snacks', icon: '🍎', color: '#ec4899' }
  };

  const categoryLabels = {
    desayuno: '🌅 Desayuno', bebidas: '☕ Bebidas', proteínas: '🥩 Proteínas',
    carbohidratos: '🍚 Carbohidratos', vegetales: '🥗 Vegetales', frutas: '🍎 Frutas',
    snacks: '🍫 Snacks', comidas: '🍽️ Comidas'
  };

  // Components
  const MacroRing = ({ value, max, color, label }) => {
    const pct = max > 0 ? Math.min((value / max) * 100, 100) : 0;
    const r = 22, c = 2 * Math.PI * r;
    return (
      <div style={{ textAlign: 'center', flex: 1 }}>
        <svg width="54" height="54" style={{ transform: 'rotate(-90deg)' }}>
          <circle cx="27" cy="27" r={r} fill="none" stroke={darkMode ? '#334155' : '#f1f5f9'} strokeWidth="5" />
          <circle cx="27" cy="27" r={r} fill="none" stroke={color} strokeWidth="5"
            strokeDasharray={c} strokeDashoffset={c - (pct / 100) * c} strokeLinecap="round"
            style={{ transition: 'stroke-dashoffset 0.5s ease' }} />
        </svg>
        <div style={{ marginTop: '-46px', height: '38px', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
          <span style={{ fontSize: '12px', fontWeight: '600', color: theme.text }}>{value}g</span>
        </div>
        <p style={{ fontSize: '10px', color: theme.textSecondary, margin: '2px 0 0' }}>{label}</p>
      </div>
    );
  };

  const MealSection = ({ meal, foods }) => {
    const info = mealLabels[meal];
    const mealFoods = foods.filter(f => f.meal === meal);
    const total = mealFoods.reduce((a, f) => a + f.calories, 0);
    const goal = getMealGoal(meal);
    const pct = goal > 0 ? Math.min((total / goal) * 100, 100) : 0;
    
    return (
      <div style={{ background: theme.card, borderRadius: '16px', padding: '14px', marginBottom: '12px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '18px' }}>{info.icon}</span>
            <span style={{ fontWeight: '600', color: theme.text }}>{info.label}</span>
          </div>
          <div style={{ textAlign: 'right' }}>
            <span style={{ fontWeight: '600', color: info.color }}>{total}</span>
            <span style={{ color: theme.textSecondary, fontSize: '13px' }}> / {goal} kcal</span>
          </div>
        </div>
        <div style={{ height: '6px', background: darkMode ? '#334155' : '#f1f5f9', borderRadius: '3px', overflow: 'hidden', marginBottom: mealFoods.length > 0 ? '10px' : '0' }}>
          <div style={{ height: '100%', width: pct + '%', background: info.color, borderRadius: '3px', transition: 'width 0.3s' }} />
        </div>
        {mealFoods.map(food => (
          <div key={food.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderTop: `1px solid ${theme.border}` }}>
            <div style={{ flex: 1, minWidth: 0 }}>
              <span style={{ fontSize: '13px', color: theme.text, display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{food.name}</span>
              <span style={{ fontSize: '11px', color: theme.textSecondary }}>{food.time}</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ fontSize: '13px', fontWeight: '500', color: info.color }}>{food.calories} kcal</span>
              <button onClick={() => removeFood(food.id)} style={{ width: '24px', height: '24px', border: 'none', borderRadius: '6px', background: darkMode ? '#7f1d1d' : '#fee2e2', color: '#ef4444', cursor: 'pointer', fontSize: '11px' }}>✕</button>
            </div>
          </div>
        ))}
        <button onClick={() => { setNewFood({...newFood, meal}); setActiveModal('addFood'); }} style={{ width: '100%', padding: '8px', border: `1px dashed ${theme.border}`, borderRadius: '8px', background: 'transparent', color: theme.textSecondary, fontSize: '12px', cursor: 'pointer', marginTop: mealFoods.length > 0 ? '8px' : '0' }}>
          + Agregar a {info.label.toLowerCase()}
        </button>
      </div>
    );
  };

  // Export function
  const exportData = (format) => {
    const content = {
      fecha: new Date().toLocaleString('es-AR'),
      perfil: profile,
      metas: goals,
      peso: weightEntries,
      historial: history,
      hoy: { ...todayData, totales: totals }
    };

    if (format === 'json') {
      const blob = new Blob([JSON.stringify(content, null, 2)], { type: 'application/json' });
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
      a.download = `vitality-backup-${getTodayString()}.json`; a.click();
    } else if (format === 'csv') {
      let csv = 'Fecha,Agua,Calorías,Proteínas,Carbohidratos,Grasas\n';
      history.forEach(d => csv += `${d.date},${d.water},${d.calories},${d.protein},${d.carbs},${d.fat}\n`);
      const blob = new Blob([csv], { type: 'text/csv' });
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
      a.download = `vitality-historial-${getTodayString()}.csv`; a.click();
    }
    setActiveModal(null);
  };

  if (isLoading) {
    return (
      <div style={{ minHeight: '100vh', background: theme.bg, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ textAlign: 'center', color: theme.text }}>
          <div style={{ fontSize: '32px', marginBottom: '12px' }}>✦</div>
          <p>Cargando...</p>
        </div>
      </div>
    );
  }

  const streak = calculateStreak();
  const bmi = calculateBMI();
  const tdeeData = calculateTDEE();

  return (
    <div style={{ minHeight: '100vh', background: theme.bg, fontFamily: "'DM Sans', -apple-system, sans-serif", color: theme.text, paddingBottom: '100px' }}>
      {/* Header */}
      <header style={{ background: 'linear-gradient(135deg, #0e7490 0%, #0891b2 50%, #06b6d4 100%)', padding: '16px 16px 20px', borderRadius: '0 0 24px 24px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', maxWidth: '600px', margin: '0 auto' }}>
          <div>
            <h1 style={{ fontFamily: "'Playfair Display', serif", fontSize: 'clamp(22px, 5vw, 28px)', color: '#fff' }}>✦ Vitality</h1>
            <p style={{ color: 'rgba(255,255,255,0.85)', fontSize: '13px', marginTop: '2px', textTransform: 'capitalize' }}>
              {new Date().toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long' })}
            </p>
          </div>
          <div style={{ display: 'flex', gap: '6px' }}>
            {[
              { icon: darkMode ? '☀️' : '🌙', action: toggleDarkMode },
              { icon: '⚖️', action: () => setActiveModal('weight') },
              { icon: '📊', action: () => setActiveModal('history') },
              { icon: '⚙️', action: () => setActiveModal('settings') },
            ].map((btn, i) => (
              <button key={i} onClick={btn.action} style={{ width: '38px', height: '38px', border: 'none', borderRadius: '10px', background: 'rgba(255,255,255,0.2)', fontSize: '17px', cursor: 'pointer' }}>{btn.icon}</button>
            ))}
          </div>
        </div>
        {streak > 0 && (
          <div style={{ display: 'inline-flex', background: 'rgba(255,255,255,0.2)', padding: '6px 14px', borderRadius: '16px', fontSize: '12px', fontWeight: '600', color: '#fff', marginTop: '12px' }}>
            🔥 {streak} días de racha
          </div>
        )}
      </header>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: '8px', padding: '0 16px', maxWidth: '600px', margin: '20px auto 0' }}>
        {['water', 'nutrition', 'body'].map(tab => (
          <button key={tab} onClick={() => setActiveTab(tab)} style={{
            flex: 1, padding: '12px 8px', border: 'none', borderRadius: '14px', fontSize: '13px', fontWeight: '600', cursor: 'pointer',
            background: activeTab === tab ? theme.card : 'transparent',
            color: activeTab === tab ? (tab === 'water' ? '#06b6d4' : tab === 'nutrition' ? '#f59e0b' : '#8b5cf6') : theme.textSecondary,
            boxShadow: activeTab === tab ? '0 4px 12px rgba(0,0,0,0.1)' : 'none'
          }}>
            {tab === 'water' ? '💧 Agua' : tab === 'nutrition' ? '🍎 Nutrición' : '📏 Cuerpo'}
          </button>
        ))}
      </div>

      {/* Main Content */}
      <main style={{ padding: '16px', maxWidth: '600px', margin: '0 auto' }}>
        
        {/* WATER TAB */}
        {activeTab === 'water' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div style={{ background: theme.card, borderRadius: '20px', padding: '20px', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
              <div style={{ position: 'relative', width: 'clamp(140px, 40vw, 180px)', height: 'clamp(140px, 40vw, 180px)', animation: animateWater ? 'pulse 0.5s' : 'none' }}>
                <svg viewBox="0 0 200 200" style={{ width: '100%', height: '100%' }}>
                  <defs>
                    <linearGradient id="wg" x1="0%" y1="100%" x2="0%" y2="0%">
                      <stop offset="0%" stopColor="#0891b2" />
                      <stop offset="100%" stopColor="#22d3ee" />
                    </linearGradient>
                    <clipPath id="cc"><circle cx="100" cy="100" r="88" /></clipPath>
                  </defs>
                  <circle cx="100" cy="100" r="92" fill="none" stroke={darkMode ? '#334155' : '#e0f2fe'} strokeWidth="6" />
                  <g clipPath="url(#cc)">
                    <rect x="8" y={188 - (waterPercentage * 1.76)} width="184" height="184" fill="url(#wg)" style={{ transition: 'y 0.5s cubic-bezier(0.34, 1.56, 0.64, 1)' }} />
                  </g>
                </svg>
                <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', textAlign: 'center' }}>
                  <span style={{ fontFamily: "'Playfair Display', serif", fontSize: 'clamp(28px, 8vw, 38px)', fontWeight: '600', color: '#0e7490' }}>{todayData.water}</span>
                  <span style={{ fontSize: '12px', color: theme.textSecondary, display: 'block' }}>/ {goals.water} ml</span>
                </div>
              </div>
              <p style={{ fontSize: '13px', color: theme.textSecondary, marginTop: '10px' }}>{Math.round(waterPercentage)}% completado</p>
            </div>

            <div style={{ display: 'flex', gap: '8px', justifyContent: 'center', flexWrap: 'wrap' }}>
              {[150, 250, 350, 500].map(amt => (
                <button key={amt} className="btn" onClick={() => addWater(amt)} style={{ background: 'linear-gradient(135deg, #22d3ee, #06b6d4)', border: 'none', borderRadius: '14px', padding: '12px 10px', minWidth: '70px', cursor: 'pointer', boxShadow: '0 4px 12px rgba(6,182,212,0.3)' }}>
                  <span style={{ display: 'block', fontSize: '18px' }}>💧</span>
                  <span style={{ display: 'block', fontSize: '15px', fontWeight: '700', color: '#fff' }}>+{amt}</span>
                  <span style={{ fontSize: '10px', color: 'rgba(255,255,255,0.9)' }}>ml</span>
                </button>
              ))}
            </div>

            <div style={{ display: 'flex', gap: '10px', justifyContent: 'center' }}>
              <button className="btn" onClick={() => addWater(-100)} style={{ padding: '10px 14px', border: `1px solid ${theme.border}`, borderRadius: '8px', background: theme.card, color: theme.accent, fontSize: '12px', cursor: 'pointer' }}>−100ml</button>
              <button className="btn" onClick={() => { const d = {...todayData, water: 0}; setTodayData(d); saveTodayData(d); }} style={{ padding: '10px 14px', border: 'none', borderRadius: '8px', background: darkMode ? '#7f1d1d' : '#fee2e2', color: '#dc2626', fontSize: '12px', cursor: 'pointer' }}>Reiniciar</button>
              <button className="btn" onClick={() => addWater(100)} style={{ padding: '10px 14px', border: `1px solid ${theme.border}`, borderRadius: '8px', background: theme.card, color: theme.accent, fontSize: '12px', cursor: 'pointer' }}>+100ml</button>
            </div>
          </div>
        )}

        {/* NUTRITION TAB */}
        {activeTab === 'nutrition' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {/* Summary Card */}
            <div style={{ background: theme.card, borderRadius: '20px', padding: '16px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '10px' }}>
                <div>
                  <span style={{ fontFamily: "'Playfair Display', serif", fontSize: '28px', fontWeight: '600', color: '#f59e0b' }}>{totals.calories}</span>
                  <span style={{ fontSize: '14px', color: theme.textSecondary }}> / {goals.calories} kcal</span>
                </div>
                <span style={{ fontWeight: '600', color: goals.calories - totals.calories >= 0 ? '#22c55e' : '#ef4444' }}>
                  {goals.calories - totals.calories} restantes
                </span>
              </div>
              <div style={{ height: '6px', background: darkMode ? '#334155' : '#fef3c7', borderRadius: '3px', marginBottom: '16px' }}>
                <div style={{ height: '100%', width: Math.min((totals.calories / goals.calories) * 100, 100) + '%', background: 'linear-gradient(90deg, #f59e0b, #fbbf24)', borderRadius: '3px', transition: 'width 0.4s' }} />
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-around' }}>
                <MacroRing value={totals.protein} max={goals.protein} color="#8b5cf6" label="Prot" />
                <MacroRing value={totals.carbs} max={goals.carbs} color="#f59e0b" label="Carbs" />
                <MacroRing value={totals.fat} max={goals.fat} color="#ef4444" label="Grasas" />
              </div>
            </div>

            {/* Quick Actions */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
              <button className="btn" onClick={() => setActiveModal('search')} style={{ padding: '12px 8px', border: 'none', borderRadius: '12px', background: 'linear-gradient(135deg, #f59e0b, #fbbf24)', color: '#fff', fontWeight: '600', fontSize: '12px', cursor: 'pointer' }}>🔍 Buscar</button>
              <button className="btn" onClick={() => setActiveModal('favorites')} style={{ padding: '12px 8px', border: `1px solid ${theme.border}`, borderRadius: '12px', background: theme.card, color: theme.text, fontWeight: '500', fontSize: '12px', cursor: 'pointer' }}>⭐ Favoritos</button>
              <button className="btn" onClick={() => setActiveModal('savedMeals')} style={{ padding: '12px 8px', border: `1px solid ${theme.border}`, borderRadius: '12px', background: theme.card, color: theme.text, fontWeight: '500', fontSize: '12px', cursor: 'pointer' }}>🍽️ Comidas</button>
            </div>

            {/* Copy Yesterday */}
            <button className="btn" onClick={() => {
              const success = copyYesterday();
              if (!success) alert('No hay datos de ayer para copiar');
            }} style={{ padding: '12px', border: `1px dashed ${theme.border}`, borderRadius: '12px', background: 'transparent', color: theme.textSecondary, fontSize: '13px', cursor: 'pointer', width: '100%' }}>
              📋 Copiar comidas de ayer
            </button>

            {/* Meal Sections */}
            {['breakfast', 'lunch', 'dinner', 'snacks'].map(meal => (
              <MealSection key={meal} meal={meal} foods={todayData.foods} />
            ))}
          </div>
        )}

        {/* BODY TAB */}
        {activeTab === 'body' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {/* Current Stats */}
            <div style={{ background: theme.card, borderRadius: '20px', padding: '20px' }}>
              <h3 style={{ fontSize: '15px', fontWeight: '600', marginBottom: '16px' }}>📊 Tu estado actual</h3>
              
              {weightEntries.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '20px' }}>
                  <span style={{ fontSize: '40px' }}>⚖️</span>
                  <p style={{ color: theme.textSecondary, marginTop: '8px' }}>Registrá tu peso para comenzar</p>
                </div>
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '12px' }}>
                  <div style={{ background: theme.cardAlt, borderRadius: '12px', padding: '14px', textAlign: 'center' }}>
                    <span style={{ fontSize: '24px', fontWeight: '700', color: theme.accent }}>{weightEntries[0].weight}</span>
                    <span style={{ color: theme.textSecondary, fontSize: '14px' }}> kg</span>
                    <p style={{ fontSize: '11px', color: theme.textSecondary, marginTop: '4px' }}>Peso actual</p>
                  </div>
                  {bmi && (
                    <div style={{ background: theme.cardAlt, borderRadius: '12px', padding: '14px', textAlign: 'center' }}>
                      <span style={{ fontSize: '24px', fontWeight: '700', color: getBMICategory(bmi).color }}>{bmi}</span>
                      <p style={{ fontSize: '11px', color: getBMICategory(bmi).color, marginTop: '4px' }}>{getBMICategory(bmi).label}</p>
                    </div>
                  )}
                </div>
              )}

              {weightEntries.length >= 2 && (
                <div style={{ marginTop: '16px' }}>
                  <p style={{ fontSize: '12px', color: theme.textSecondary, marginBottom: '8px' }}>Evolución últimos registros</p>
                  <div style={{ display: 'flex', gap: '4px', alignItems: 'flex-end', height: '60px' }}>
                    {weightEntries.slice(0, 10).reverse().map((e, i) => {
                      const min = Math.min(...weightEntries.slice(0, 10).map(x => x.weight));
                      const max = Math.max(...weightEntries.slice(0, 10).map(x => x.weight));
                      const range = max - min || 1;
                      const h = ((e.weight - min) / range) * 40 + 20;
                      return (
                        <div key={i} style={{ flex: 1, background: theme.accent, borderRadius: '4px', height: h + 'px', transition: 'height 0.3s' }} title={`${e.weight}kg - ${e.date}`} />
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Add Weight */}
            <div style={{ background: theme.card, borderRadius: '20px', padding: '20px' }}>
              <h3 style={{ fontSize: '15px', fontWeight: '600', marginBottom: '12px' }}>⚖️ Registrar peso</h3>
              <div style={{ display: 'flex', gap: '10px' }}>
                <input type="number" step="0.1" placeholder="Peso (kg)" value={newWeight} onChange={e => setNewWeight(e.target.value)}
                  style={{ flex: 1, padding: '12px', border: `1px solid ${theme.border}`, borderRadius: '10px', background: theme.inputBg, color: theme.text, fontSize: '14px' }} />
                <button className="btn" onClick={addWeightEntry} style={{ padding: '12px 20px', border: 'none', borderRadius: '10px', background: theme.accent, color: '#fff', fontWeight: '600', cursor: 'pointer' }}>Guardar</button>
              </div>
            </div>

            {/* TDEE Calculator */}
            <div style={{ background: theme.card, borderRadius: '20px', padding: '20px' }}>
              <h3 style={{ fontSize: '15px', fontWeight: '600', marginBottom: '12px' }}>🔥 Calculadora TDEE</h3>
              <p style={{ fontSize: '12px', color: theme.textSecondary, marginBottom: '16px' }}>Calculá tus calorías ideales según tu cuerpo y actividad</p>
              
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '12px' }}>
                <input type="number" placeholder="Edad" value={profile.age} onChange={e => setProfile({...profile, age: e.target.value})}
                  style={{ padding: '10px', border: `1px solid ${theme.border}`, borderRadius: '8px', background: theme.inputBg, color: theme.text, fontSize: '13px' }} />
                <input type="number" placeholder="Altura (cm)" value={profile.height} onChange={e => setProfile({...profile, height: e.target.value})}
                  style={{ padding: '10px', border: `1px solid ${theme.border}`, borderRadius: '8px', background: theme.inputBg, color: theme.text, fontSize: '13px' }} />
              </div>
              
              <div style={{ display: 'flex', gap: '8px', marginBottom: '12px' }}>
                {['male', 'female'].map(g => (
                  <button key={g} onClick={() => setProfile({...profile, gender: g})} style={{
                    flex: 1, padding: '10px', border: `1px solid ${profile.gender === g ? theme.accent : theme.border}`,
                    borderRadius: '8px', background: profile.gender === g ? (darkMode ? '#164e63' : '#ecfeff') : 'transparent',
                    color: profile.gender === g ? theme.accent : theme.textSecondary, fontSize: '13px', cursor: 'pointer'
                  }}>{g === 'male' ? '♂️ Masculino' : '♀️ Femenino'}</button>
                ))}
              </div>

              <select value={profile.activityLevel} onChange={e => setProfile({...profile, activityLevel: e.target.value})}
                style={{ width: '100%', padding: '10px', border: `1px solid ${theme.border}`, borderRadius: '8px', background: theme.inputBg, color: theme.text, fontSize: '13px', marginBottom: '10px' }}>
                <option value="sedentary">Sedentario (poco ejercicio)</option>
                <option value="light">Ligero (1-3 días/semana)</option>
                <option value="moderate">Moderado (3-5 días/semana)</option>
                <option value="active">Activo (6-7 días/semana)</option>
                <option value="veryActive">Muy activo (atleta)</option>
              </select>

              <select value={profile.goalType} onChange={e => setProfile({...profile, goalType: e.target.value})}
                style={{ width: '100%', padding: '10px', border: `1px solid ${theme.border}`, borderRadius: '8px', background: theme.inputBg, color: theme.text, fontSize: '13px', marginBottom: '16px' }}>
                <option value="lose">Perder peso (-500 kcal)</option>
                <option value="maintain">Mantener peso</option>
                <option value="gain">Ganar masa (+300 kcal)</option>
              </select>

              {tdeeData && (
                <div style={{ background: theme.cardAlt, borderRadius: '12px', padding: '14px', marginBottom: '12px' }}>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '10px', textAlign: 'center' }}>
                    <div>
                      <span style={{ fontSize: '18px', fontWeight: '700', color: theme.accent }}>{tdeeData.targetCalories}</span>
                      <p style={{ fontSize: '11px', color: theme.textSecondary }}>Calorías/día</p>
                    </div>
                    <div>
                      <span style={{ fontSize: '18px', fontWeight: '700', color: '#8b5cf6' }}>{tdeeData.protein}g</span>
                      <p style={{ fontSize: '11px', color: theme.textSecondary }}>Proteína</p>
                    </div>
                    <div>
                      <span style={{ fontSize: '18px', fontWeight: '700', color: '#f59e0b' }}>{tdeeData.carbs}g</span>
                      <p style={{ fontSize: '11px', color: theme.textSecondary }}>Carbohidratos</p>
                    </div>
                    <div>
                      <span style={{ fontSize: '18px', fontWeight: '700', color: '#ef4444' }}>{tdeeData.fat}g</span>
                      <p style={{ fontSize: '11px', color: theme.textSecondary }}>Grasas</p>
                    </div>
                  </div>
                </div>
              )}

              <button className="btn" onClick={() => { saveProfile(profile); applyTDEEToGoals(); }} disabled={!tdeeData}
                style={{ width: '100%', padding: '12px', border: 'none', borderRadius: '10px', background: tdeeData ? theme.accent : theme.border, color: '#fff', fontWeight: '600', cursor: tdeeData ? 'pointer' : 'not-allowed', opacity: tdeeData ? 1 : 0.5 }}>
                Aplicar a mis metas
              </button>
            </div>

            {/* Export */}
            <button className="btn" onClick={() => setActiveModal('export')} style={{ padding: '14px', border: `1px dashed ${theme.border}`, borderRadius: '12px', background: 'transparent', color: theme.textSecondary, fontSize: '13px', cursor: 'pointer' }}>
              📥 Exportar datos
            </button>
          </div>
        )}
      </main>

      {/* MODALS */}
      {activeModal && (
        <div className="modal" style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.6)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px', zIndex: 1000 }} onClick={() => setActiveModal(null)}>
          <div className="modal-content" style={{ background: theme.card, borderRadius: '20px', padding: '20px', width: '100%', maxWidth: '400px', maxHeight: '85vh', overflowY: 'auto' }} onClick={e => e.stopPropagation()}>
            
            {/* SEARCH MODAL */}
            {activeModal === 'search' && (
              <>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                  <h3 style={{ fontSize: '17px', fontWeight: '600' }}>🔍 Buscar alimento</h3>
                  <button onClick={() => setActiveModal(null)} style={{ background: 'none', border: 'none', fontSize: '20px', cursor: 'pointer', color: theme.textSecondary }}>✕</button>
                </div>
                <input type="text" placeholder="Buscar..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} autoFocus
                  style={{ width: '100%', padding: '12px', border: `1px solid ${theme.border}`, borderRadius: '10px', background: theme.inputBg, color: theme.text, marginBottom: '12px' }} />
                
                {recentFoods.length > 0 && searchQuery === '' && (
                  <div style={{ marginBottom: '16px' }}>
                    <h4 style={{ fontSize: '12px', color: theme.textSecondary, marginBottom: '8px' }}>🕐 Recientes</h4>
                    {recentFoods.slice(0, 5).map((food, i) => (
                      <button key={i} onClick={() => { addFood(food); setActiveModal(null); }}
                        style={{ width: '100%', padding: '10px', border: 'none', borderRadius: '8px', background: 'transparent', textAlign: 'left', cursor: 'pointer', marginBottom: '4px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                          <span style={{ color: theme.text, fontSize: '13px' }}>{food.name}</span>
                          <span style={{ color: '#f59e0b', fontSize: '13px', fontWeight: '500' }}>{food.calories} kcal</span>
                        </div>
                      </button>
                    ))}
                  </div>
                )}

                {Object.entries(groupedFoods).map(([cat, foods]) => (
                  <div key={cat} style={{ marginBottom: '12px' }}>
                    <h4 style={{ fontSize: '12px', color: theme.textSecondary, marginBottom: '6px' }}>{categoryLabels[cat]}</h4>
                    {foods.map(food => (
                      <button key={food.name} onClick={() => { addFood(food); setActiveModal(null); setSearchQuery(''); }}
                        style={{ width: '100%', padding: '10px', border: 'none', borderRadius: '8px', background: 'transparent', textAlign: 'left', cursor: 'pointer', marginBottom: '2px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div>
                          <span style={{ color: theme.text, fontSize: '13px' }}>{food.name}</span>
                          <span style={{ color: theme.textSecondary, fontSize: '11px', display: 'block' }}>P:{food.protein}g C:{food.carbs}g G:{food.fat}g</span>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <span style={{ color: '#f59e0b', fontWeight: '600', fontSize: '13px' }}>{food.calories}</span>
                          <button onClick={(e) => { e.stopPropagation(); toggleFavorite(food); }} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '16px' }}>
                            {isFavorite(food.name) ? '⭐' : '☆'}
                          </button>
                        </div>
                      </button>
                    ))}
                  </div>
                ))}
              </>
            )}

            {/* ADD FOOD MODAL */}
            {activeModal === 'addFood' && (
              <>
                <h3 style={{ fontSize: '17px', fontWeight: '600', marginBottom: '16px' }}>➕ Agregar alimento</h3>
                <input placeholder="Nombre" value={newFood.name} onChange={e => setNewFood({...newFood, name: e.target.value})}
                  style={{ width: '100%', padding: '12px', border: `1px solid ${theme.border}`, borderRadius: '10px', background: theme.inputBg, color: theme.text, marginBottom: '10px' }} />
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '10px' }}>
                  <input type="number" placeholder="Calorías" value={newFood.calories} onChange={e => setNewFood({...newFood, calories: e.target.value})}
                    style={{ padding: '12px', border: `1px solid ${theme.border}`, borderRadius: '10px', background: theme.inputBg, color: theme.text }} />
                  <input placeholder="Porción" value={newFood.portion} onChange={e => setNewFood({...newFood, portion: e.target.value})}
                    style={{ padding: '12px', border: `1px solid ${theme.border}`, borderRadius: '10px', background: theme.inputBg, color: theme.text }} />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '10px', marginBottom: '10px' }}>
                  <input type="number" placeholder="Prot (g)" value={newFood.protein} onChange={e => setNewFood({...newFood, protein: e.target.value})}
                    style={{ padding: '12px', border: `1px solid ${theme.border}`, borderRadius: '10px', background: theme.inputBg, color: theme.text }} />
                  <input type="number" placeholder="Carbs (g)" value={newFood.carbs} onChange={e => setNewFood({...newFood, carbs: e.target.value})}
                    style={{ padding: '12px', border: `1px solid ${theme.border}`, borderRadius: '10px', background: theme.inputBg, color: theme.text }} />
                  <input type="number" placeholder="Grasas (g)" value={newFood.fat} onChange={e => setNewFood({...newFood, fat: e.target.value})}
                    style={{ padding: '12px', border: `1px solid ${theme.border}`, borderRadius: '10px', background: theme.inputBg, color: theme.text }} />
                </div>
                <select value={newFood.meal} onChange={e => setNewFood({...newFood, meal: e.target.value})}
                  style={{ width: '100%', padding: '12px', border: `1px solid ${theme.border}`, borderRadius: '10px', background: theme.inputBg, color: theme.text, marginBottom: '16px' }}>
                  {Object.entries(mealLabels).map(([k, v]) => <option key={k} value={k}>{v.icon} {v.label}</option>)}
                </select>
                <div style={{ display: 'flex', gap: '10px' }}>
                  <button onClick={() => setActiveModal(null)} style={{ flex: 1, padding: '12px', border: `1px solid ${theme.border}`, borderRadius: '10px', background: theme.card, color: theme.textSecondary, cursor: 'pointer' }}>Cancelar</button>
                  <button onClick={addCustomFood} style={{ flex: 1, padding: '12px', border: 'none', borderRadius: '10px', background: theme.accent, color: '#fff', fontWeight: '600', cursor: 'pointer' }}>Agregar</button>
                </div>
              </>
            )}

            {/* FAVORITES MODAL */}
            {activeModal === 'favorites' && (
              <>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                  <h3 style={{ fontSize: '17px', fontWeight: '600' }}>⭐ Favoritos</h3>
                  <button onClick={() => setActiveModal(null)} style={{ background: 'none', border: 'none', fontSize: '20px', cursor: 'pointer', color: theme.textSecondary }}>✕</button>
                </div>
                {favorites.length === 0 ? (
                  <p style={{ textAlign: 'center', color: theme.textSecondary, padding: '30px' }}>Agregá alimentos a favoritos desde la búsqueda</p>
                ) : favorites.map(food => (
                  <button key={food.name} onClick={() => { addFood(food); setActiveModal(null); }}
                    style={{ width: '100%', padding: '12px', border: 'none', borderRadius: '10px', background: 'transparent', textAlign: 'left', cursor: 'pointer', marginBottom: '6px', display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: theme.text }}>{food.name}</span>
                    <span style={{ color: '#f59e0b', fontWeight: '600' }}>{food.calories} kcal</span>
                  </button>
                ))}
              </>
            )}

            {/* SAVED MEALS MODAL */}
            {activeModal === 'savedMeals' && (
              <>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                  <h3 style={{ fontSize: '17px', fontWeight: '600' }}>🍽️ Comidas guardadas</h3>
                  <button onClick={() => setActiveModal(null)} style={{ background: 'none', border: 'none', fontSize: '20px', cursor: 'pointer', color: theme.textSecondary }}>✕</button>
                </div>
                
                <button onClick={() => setActiveModal('createMeal')} style={{ width: '100%', padding: '12px', border: `1px dashed ${theme.border}`, borderRadius: '10px', background: 'transparent', color: theme.textSecondary, cursor: 'pointer', marginBottom: '16px' }}>
                  + Crear nueva comida
                </button>

                {savedMeals.length === 0 ? (
                  <p style={{ textAlign: 'center', color: theme.textSecondary, padding: '20px' }}>Guardá combinaciones de alimentos que comés seguido</p>
                ) : savedMeals.map(meal => (
                  <div key={meal.id} style={{ background: theme.cardAlt, borderRadius: '12px', padding: '12px', marginBottom: '10px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                      <span style={{ fontWeight: '600', color: theme.text }}>{meal.name}</span>
                      <span style={{ color: '#f59e0b', fontWeight: '600' }}>{meal.totalCalories} kcal</span>
                    </div>
                    <p style={{ fontSize: '11px', color: theme.textSecondary, marginBottom: '8px' }}>{meal.foods.map(f => f.name).join(', ')}</p>
                    <div style={{ display: 'flex', gap: '6px' }}>
                      {Object.entries(mealLabels).map(([k, v]) => (
                        <button key={k} onClick={() => { addSavedMeal(meal, k); setActiveModal(null); }}
                          style={{ flex: 1, padding: '6px', border: 'none', borderRadius: '6px', background: v.color, color: '#fff', fontSize: '10px', cursor: 'pointer' }}>
                          {v.icon}
                        </button>
                      ))}
                      <button onClick={() => deleteSavedMeal(meal.id)} style={{ padding: '6px 10px', border: 'none', borderRadius: '6px', background: '#ef4444', color: '#fff', fontSize: '10px', cursor: 'pointer' }}>🗑️</button>
                    </div>
                  </div>
                ))}
              </>
            )}

            {/* CREATE MEAL MODAL */}
            {activeModal === 'createMeal' && (
              <>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                  <h3 style={{ fontSize: '17px', fontWeight: '600' }}>➕ Nueva comida</h3>
                  <button onClick={() => setActiveModal('savedMeals')} style={{ background: 'none', border: 'none', fontSize: '20px', cursor: 'pointer', color: theme.textSecondary }}>✕</button>
                </div>
                <input placeholder="Nombre de la comida" value={newMealName} onChange={e => setNewMealName(e.target.value)}
                  style={{ width: '100%', padding: '12px', border: `1px solid ${theme.border}`, borderRadius: '10px', background: theme.inputBg, color: theme.text, marginBottom: '12px' }} />
                
                <p style={{ fontSize: '12px', color: theme.textSecondary, marginBottom: '8px' }}>Seleccioná alimentos:</p>
                <div style={{ maxHeight: '200px', overflowY: 'auto', marginBottom: '12px' }}>
                  {foodDatabase.slice(0, 20).map(food => (
                    <button key={food.name} onClick={() => {
                      const exists = selectedFoodsForMeal.find(f => f.name === food.name);
                      if (exists) setSelectedFoodsForMeal(selectedFoodsForMeal.filter(f => f.name !== food.name));
                      else setSelectedFoodsForMeal([...selectedFoodsForMeal, food]);
                    }} style={{
                      width: '100%', padding: '8px 12px', border: `1px solid ${selectedFoodsForMeal.find(f => f.name === food.name) ? theme.accent : theme.border}`,
                      borderRadius: '8px', background: selectedFoodsForMeal.find(f => f.name === food.name) ? (darkMode ? '#164e63' : '#ecfeff') : 'transparent',
                      textAlign: 'left', cursor: 'pointer', marginBottom: '4px', display: 'flex', justifyContent: 'space-between'
                    }}>
                      <span style={{ color: theme.text, fontSize: '13px' }}>{food.name}</span>
                      <span style={{ color: '#f59e0b', fontSize: '12px' }}>{food.calories} kcal</span>
                    </button>
                  ))}
                </div>

                {selectedFoodsForMeal.length > 0 && (
                  <div style={{ background: theme.cardAlt, borderRadius: '10px', padding: '10px', marginBottom: '12px' }}>
                    <p style={{ fontSize: '12px', color: theme.textSecondary }}>
                      {selectedFoodsForMeal.length} alimentos | {selectedFoodsForMeal.reduce((a,f) => a + f.calories, 0)} kcal total
                    </p>
                  </div>
                )}

                <button onClick={saveMeal} disabled={!newMealName || selectedFoodsForMeal.length === 0}
                  style={{ width: '100%', padding: '12px', border: 'none', borderRadius: '10px', background: (newMealName && selectedFoodsForMeal.length > 0) ? theme.accent : theme.border, color: '#fff', fontWeight: '600', cursor: (newMealName && selectedFoodsForMeal.length > 0) ? 'pointer' : 'not-allowed' }}>
                  Guardar comida
                </button>
              </>
            )}

            {/* SETTINGS MODAL */}
            {activeModal === 'settings' && (
              <>
                <h3 style={{ fontSize: '17px', fontWeight: '600', marginBottom: '16px' }}>⚙️ Configuración</h3>
                {[
                  { key: 'water', label: 'Meta de agua (ml)', icon: '💧' },
                  { key: 'calories', label: 'Calorías diarias', icon: '🔥' },
                  { key: 'protein', label: 'Proteína (g)', icon: '🥩' },
                  { key: 'carbs', label: 'Carbohidratos (g)', icon: '🍚' },
                  { key: 'fat', label: 'Grasas (g)', icon: '🥑' },
                ].map(item => (
                  <div key={item.key} style={{ marginBottom: '10px' }}>
                    <label style={{ fontSize: '12px', color: theme.textSecondary }}>{item.icon} {item.label}</label>
                    <input type="number" value={goals[item.key]} onChange={e => setGoals({...goals, [item.key]: parseInt(e.target.value) || 0})}
                      style={{ width: '100%', padding: '10px', border: `1px solid ${theme.border}`, borderRadius: '8px', background: theme.inputBg, color: theme.text, marginTop: '4px' }} />
                  </div>
                ))}
                
                <h4 style={{ fontSize: '13px', fontWeight: '600', marginTop: '16px', marginBottom: '10px' }}>🍽️ Distribución por comida (%)</h4>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                  {Object.entries(mealLabels).map(([k, v]) => (
                    <div key={k}>
                      <label style={{ fontSize: '11px', color: theme.textSecondary }}>{v.icon} {v.label}</label>
                      <input type="number" value={goals.mealDistribution[k]} onChange={e => setGoals({...goals, mealDistribution: {...goals.mealDistribution, [k]: parseInt(e.target.value) || 0}})}
                        style={{ width: '100%', padding: '8px', border: `1px solid ${theme.border}`, borderRadius: '6px', background: theme.inputBg, color: theme.text, marginTop: '2px' }} />
                    </div>
                  ))}
                </div>

                <button onClick={() => { saveGoals(goals); setActiveModal(null); }}
                  style={{ width: '100%', padding: '12px', border: 'none', borderRadius: '10px', background: theme.accent, color: '#fff', fontWeight: '600', cursor: 'pointer', marginTop: '16px' }}>
                  Guardar
                </button>
              </>
            )}

            {/* HISTORY MODAL */}
            {activeModal === 'history' && (
              <>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                  <h3 style={{ fontSize: '17px', fontWeight: '600' }}>📊 Historial</h3>
                  <button onClick={() => setActiveModal(null)} style={{ background: 'none', border: 'none', fontSize: '20px', cursor: 'pointer', color: theme.textSecondary }}>✕</button>
                </div>
                {history.length === 0 ? (
                  <p style={{ textAlign: 'center', color: theme.textSecondary, padding: '30px' }}>Empezá a registrar para ver tu historial</p>
                ) : (
                  <>
                    <div style={{ display: 'flex', gap: '10px', marginBottom: '16px' }}>
                      <div style={{ flex: 1, background: theme.cardAlt, borderRadius: '10px', padding: '12px', textAlign: 'center' }}>
                        <span style={{ fontSize: '16px', fontWeight: '700', color: theme.text }}>{Math.round(history.reduce((a,b) => a + b.water, 0) / history.length)} ml</span>
                        <p style={{ fontSize: '10px', color: theme.textSecondary }}>Prom. agua</p>
                      </div>
                      <div style={{ flex: 1, background: theme.cardAlt, borderRadius: '10px', padding: '12px', textAlign: 'center' }}>
                        <span style={{ fontSize: '16px', fontWeight: '700', color: theme.text }}>{Math.round(history.reduce((a,b) => a + b.calories, 0) / history.length)} kcal</span>
                        <p style={{ fontSize: '10px', color: theme.textSecondary }}>Prom. calorías</p>
                      </div>
                    </div>
                    <div style={{ maxHeight: '300px', overflowY: 'auto' }}>
                      {history.slice(0, 14).map(day => (
                        <div key={day.date} style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0', borderBottom: `1px solid ${theme.border}` }}>
                          <span style={{ color: theme.textSecondary, fontSize: '13px' }}>{new Date(day.date).toLocaleDateString('es-AR', { weekday: 'short', day: 'numeric', month: 'short' })}</span>
                          <div style={{ display: 'flex', gap: '16px' }}>
                            <span style={{ color: '#06b6d4', fontSize: '13px' }}>💧 {day.water}ml</span>
                            <span style={{ color: '#f59e0b', fontSize: '13px' }}>🔥 {day.calories}kcal</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </>
            )}

            {/* WEIGHT MODAL */}
            {activeModal === 'weight' && (
              <>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                  <h3 style={{ fontSize: '17px', fontWeight: '600' }}>⚖️ Registro de peso</h3>
                  <button onClick={() => setActiveModal(null)} style={{ background: 'none', border: 'none', fontSize: '20px', cursor: 'pointer', color: theme.textSecondary }}>✕</button>
                </div>
                {weightEntries.length === 0 ? (
                  <p style={{ textAlign: 'center', color: theme.textSecondary, padding: '30px' }}>No hay registros de peso aún</p>
                ) : (
                  <div style={{ maxHeight: '300px', overflowY: 'auto' }}>
                    {weightEntries.slice(0, 20).map(entry => (
                      <div key={entry.date} style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0', borderBottom: `1px solid ${theme.border}` }}>
                        <span style={{ color: theme.textSecondary, fontSize: '13px' }}>{new Date(entry.date).toLocaleDateString('es-AR')}</span>
                        <span style={{ color: theme.accent, fontWeight: '600', fontSize: '14px' }}>{entry.weight} kg</span>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}

            {/* EXPORT MODAL */}
            {activeModal === 'export' && (
              <>
                <h3 style={{ fontSize: '17px', fontWeight: '600', marginBottom: '16px' }}>📥 Exportar datos</h3>
                {[
                  { format: 'csv', icon: '📊', label: 'Historial CSV', desc: 'Para Excel o Google Sheets' },
                  { format: 'json', icon: '💾', label: 'Backup JSON', desc: 'Todos tus datos' },
                ].map(opt => (
                  <button key={opt.format} onClick={() => exportData(opt.format)}
                    style={{ width: '100%', padding: '14px', border: `1px solid ${theme.border}`, borderRadius: '10px', background: theme.card, textAlign: 'left', cursor: 'pointer', marginBottom: '8px' }}>
                    <span style={{ fontSize: '18px', marginRight: '10px' }}>{opt.icon}</span>
                    <span style={{ fontWeight: '500', color: theme.text }}>{opt.label}</span>
                    <p style={{ fontSize: '11px', color: theme.textSecondary, marginLeft: '28px' }}>{opt.desc}</p>
                  </button>
                ))}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default VitalityApp;
