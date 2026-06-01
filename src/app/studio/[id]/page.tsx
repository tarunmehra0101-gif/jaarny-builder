'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { 
  Sparkles, 
  ArrowLeft, 
  Eye, 
  Download, 
  Copy, 
  Plus, 
  Trash2, 
  Save, 
  Layout, 
  Calendar, 
  Clock, 
  MapPin, 
  DollarSign, 
  FileText, 
  ChevronRight, 
  ChevronLeft,
  ChevronDown,
  Building2,
  Compass,
  Plane,
  Utensils,
  ArrowUpDown,
  Library,
  Layers,
  Coins,
  Send,
  HelpCircle,
  FolderHeart,
  Check
} from 'lucide-react';
import { 
  db, 
  UserProfile, 
  Itinerary, 
  ItineraryDay, 
  ItineraryItem, 
  CatalogItem,
  ItemType
} from '../../../utils/db';
import { JaarnyAiCoPilot } from '../../../utils/mockAi';

function ItineraryStudioContent() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const itineraryId = params.id as string;
  const newBrief = searchParams.get('new_brief');

  // Core Data States
  const [agent, setAgent] = useState<UserProfile | null>(null);
  const [itinerary, setItinerary] = useState<Itinerary | null>(null);
  const [days, setDays] = useState<ItineraryDay[]>([]);
  const [itemsByDay, setItemsByDay] = useState<Record<string, ItineraryItem[]>>({});
  const [activeDayId, setActiveDayId] = useState<string>('');

  // Right Panel Tabs
  const [rightTab, setRightTab] = useState<'ai' | 'catalog' | 'pricing'>('ai');

  // AI Loading & Toast Overlay
  const [aiWorking, setAiWorking] = useState(false);
  const [aiStatusText, setAiStatusText] = useState('');
  const [showAiToast, setShowAiToast] = useState(false);

  // Catalog States
  const [catalogItems, setCatalogItems] = useState<CatalogItem[]>([]);
  const [catalogType, setCatalogType] = useState<'all' | 'hotel' | 'poi' | 'activity'>('all');
  
  // Custom Library States
  const [libraryAssets, setLibraryAssets] = useState<any[]>([]);

  // Editing modals & States
  const [editingItem, setEditingItem] = useState<ItineraryItem | null>(null);
  const [aiPolishLoading, setAiPolishLoading] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [coPilotPrompt, setCoPilotPrompt] = useState('');

  // -------------------------------------------------------------
  // INITIALIZATION AND BRIEF INTERCEPT
  // -------------------------------------------------------------
  useEffect(() => {
    async function loadData() {
      // 1. Load active agent
      const activeAgent = await db.getCurrentAgent();
      setAgent(activeAgent);

      // 2. Load Itinerary
      const it = await db.getItineraryById(itineraryId);
      if (!it) {
        alert('Itinerary not found');
        router.push('/dashboard');
        return;
      }
      setItinerary(it);

      // 3. Load Days
      const itineraryDays = await db.getDaysByItinerary(itineraryId);
      setDays(itineraryDays);
      if (itineraryDays.length > 0) {
        setActiveDayId(itineraryDays[0].id);
      }

      // 4. Load Items
      const dayItems = await db.getItemsByItinerary(itineraryId);
      setItemsByDay(dayItems);

      // 5. Load Catalog filtered by destination
      const cat = await db.getCatalogItems(it.destination);
      setCatalogItems(cat);

      // 6. Load saved library
      const lib = await db.getAgentAssets(activeAgent.id);
      setLibraryAssets(lib);

      // 7. Check if there\'s a fresh brief to parse using simulated AI (The Core Wow!)
      if (newBrief && newBrief.trim() !== '') {
        setAiWorking(true);
        setAiStatusText('AI Co-Pilot is analyzing your supplier notes...');
        
        try {
          // Trigger AI parser simulation
          const aiDays = await JaarnyAiCoPilot.generateFullItinerary(
            it.destination,
            itineraryDays.length,
            newBrief,
            'Couple'
          );

          setAiStatusText('Populating structured day segments & photos...');
          
          // Populate structured records
          const daysList = [...itineraryDays];
          const newItemsMap: Record<string, ItineraryItem[]> = {};

          for (let i = 0; i < daysList.length; i++) {
            const currentDay = daysList[i];
            const generatedDay = aiDays[i] || aiDays[aiDays.length - 1];
            
            // Update Day details
            await db.updateDay(currentDay.id, generatedDay.notes, generatedDay.title);
            currentDay.title = generatedDay.title;
            currentDay.notes = generatedDay.notes;

            // Clear any blank initial items and populate generated ones
            const existingItems = dayItems[currentDay.id] || [];
            for (const item of existingItems) {
              await db.deleteItem(item.id);
            }

            const createdItems: ItineraryItem[] = [];
            for (const item of generatedDay.items) {
              const created = await db.createItem(currentDay.id, {
                type: item.type,
                title: item.title,
                description: item.description,
                locationName: item.locationName,
                startTime: item.startTime,
                endTime: item.endTime,
                priceAmount: item.priceAmount,
                priceCurrency: activeAgent.currency,
                priceType: item.priceType,
                priceLabel: item.priceLabel,
                imageUrl: item.imageUrl
              });
              createdItems.push(created);
            }
            newItemsMap[currentDay.id] = createdItems;
          }

          // Reload state
          const updatedDays = await db.getDaysByItinerary(itineraryId);
          setDays(updatedDays);
          setItemsByDay(newItemsMap);
          setShowAiToast(true);
          setTimeout(() => setShowAiToast(false), 5000);
        } catch (e) {
          console.error(e);
        } finally {
          setAiWorking(false);
          // Clear URL parameter so it doesn\'t re-trigger on refresh
          router.replace(`/studio/${itineraryId}`);
        }
      }
    }
    loadData();
  }, [itineraryId, newBrief]);

  // -------------------------------------------------------------
  // STUDIO CRUD HANDLERS
  // -------------------------------------------------------------
  
  // Save global settings
  const handleUpdateItinerarySettings = async (updates: Partial<Itinerary>) => {
    if (!itinerary) return;
    const updated = await db.updateItinerary(itineraryId, updates);
    setItinerary(updated);
  };

  // Day Rename Notes Save
  const handleSaveDayNotes = async (dayId: string, notes: string, title?: string) => {
    const updated = await db.updateDay(dayId, notes, title);
    setDays(days.map(d => d.id === dayId ? updated : d));
  };

  // Create Custom Item Card
  const handleAddBlankItem = async (type: ItemType) => {
    if (!activeDayId || !itinerary) return;
    const created = await db.createItem(activeDayId, {
      type,
      title: type === 'flight' ? 'Flight SQ 938: Singapore Airlines Business Class' : `New ${type.toUpperCase()}`,
      description: type === 'flight' ? 'Fly in premium comfort with luxury amenities, dedicated catering, and high-speed connections.' : `Enter custom description for this ${type}.`,
      locationName: type === 'flight' ? 'SIN ➔ DPS' : itinerary.destination,
      priceCurrency: agent?.currency || 'USD',
      priceType: 'per_person',
      priceLabel: 'Included',
      imageUrl: type === 'flight' ? 'https://images.unsplash.com/photo-1436491865332-7a61a109cc05?q=80&w=400' : 'https://images.unsplash.com/photo-1488646953014-85cb44e25828?q=80&w=400',
      startTime: type === 'flight' ? '08:20' : undefined,
      endTime: type === 'flight' ? '11:00' : undefined,
      // Flight pre-fills
      flightNumber: type === 'flight' ? 'SQ 938' : undefined,
      airline: type === 'flight' ? 'Singapore Airlines' : undefined,
      departureAirport: type === 'flight' ? 'SIN' : undefined,
      arrivalAirport: type === 'flight' ? 'DPS' : undefined,
      cabinClass: type === 'flight' ? 'Business Class' : undefined
    });

    const list = itemsByDay[activeDayId] || [];
    setItemsByDay({
      ...itemsByDay,
      [activeDayId]: [...list, created]
    });

    setEditingItem(created);
  };

  // Save Card Details
  const handleSaveItemEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem) return;

    const updated = await db.updateItem(editingItem.id, editingItem);
    const list = itemsByDay[editingItem.dayId] || [];
    setItemsByDay({
      ...itemsByDay,
      [editingItem.dayId]: list.map(it => it.id === editingItem.id ? updated : it)
    });
    setEditingItem(null);
  };

  // Delete Card
  const handleDeleteItem = async (itemId: string, dayId: string) => {
    if (confirm('Delete this card from this day?')) {
      await db.deleteItem(itemId);
      const list = itemsByDay[dayId] || [];
      setItemsByDay({
        ...itemsByDay,
        [dayId]: list.filter(it => it.id !== itemId)
      });
      if (editingItem?.id === itemId) setEditingItem(null);
    }
  };

  // Save Card to Custom Agency Library
  const handleSaveToLibrary = async (item: ItineraryItem) => {
    await db.saveAssetToLibrary({
      type: item.type === 'hotel' ? 'hotel' : 'activity',
      title: item.title,
      description: item.description,
      locationName: item.locationName,
      imageUrl: item.imageUrl || 'https://images.unsplash.com/photo-1488646953014-85cb44e25828?q=80&w=400',
      priceAmount: item.priceAmount,
      priceType: item.priceType
    });
    
    // Refresh library states
    const lib = await db.getAgentAssets(agent!.id);
    setLibraryAssets(lib);
    alert(`Successfully cloned &quot;${item.title}&quot; into your global reusable library!`);
  };

  // Add Item From Destination Catalog
  const handleAddFromCatalog = async (cat: CatalogItem) => {
    if (!activeDayId || !agent) return;
    const created = await db.createItem(activeDayId, {
      type: cat.type === 'hotel' ? 'hotel' : 'activity',
      title: cat.name,
      description: cat.description,
      locationName: cat.locationName,
      priceCurrency: agent.currency,
      priceType: 'per_person',
      priceLabel: 'Included',
      imageUrl: cat.imageUrl,
      priceAmount: cat.priceEstimate
    });

    const list = itemsByDay[activeDayId] || [];
    setItemsByDay({
      ...itemsByDay,
      [activeDayId]: [...list, created]
    });
  };

  // Add Item From Reusable Library
  const handleAddFromLibrary = async (asset: any) => {
    if (!activeDayId || !agent) return;
    const created = await db.createItem(activeDayId, {
      type: asset.type === 'hotel' ? 'hotel' : 'activity',
      title: asset.title,
      description: asset.description,
      locationName: asset.locationName,
      priceCurrency: agent.currency,
      priceType: asset.priceType || 'per_person',
      priceLabel: 'Included',
      imageUrl: asset.imageUrl,
      priceAmount: asset.priceAmount
    });

    const list = itemsByDay[activeDayId] || [];
    setItemsByDay({
      ...itemsByDay,
      [activeDayId]: [...list, created]
    });
  };

  // Copy Link
  const handleCopyLink = () => {
    if (typeof window === 'undefined' || !itinerary) return;
    const url = `${window.location.origin}/t/${itinerary.slug}`;
    navigator.clipboard.writeText(url);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  // -------------------------------------------------------------
  // AI MICRO-ASSIST TRIGGERS
  // -------------------------------------------------------------
  const handleAiPolish = async (tone: 'luxury' | 'romantic' | 'adventure' | 'shorten') => {
    if (!editingItem) return;
    setAiPolishLoading(tone);
    try {
      const rewritten = await JaarnyAiCoPilot.changeTone(editingItem.description, tone);
      setEditingItem({
        ...editingItem,
        description: rewritten
      });
    } catch (e) {
      console.error(e);
    } finally {
      setAiPolishLoading(null);
    }
  };

  // AI Co-Pilot Suggest add item
  const handleCoPilotPromptSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!coPilotPrompt.trim() || !itinerary || !activeDayId) return;

    setAiWorking(true);
    setAiStatusText('AI Co-Pilot is searching resources & drafting addition...');
    
    try {
      const suggested = await JaarnyAiCoPilot.suggestNextActivity(itinerary.destination, coPilotPrompt);
      const created = await db.createItem(activeDayId, {
        type: suggested.type,
        title: suggested.title,
        description: suggested.description,
        locationName: suggested.locationName,
        priceCurrency: agent?.currency || 'USD',
        priceAmount: suggested.priceAmount,
        priceType: 'per_person',
        priceLabel: suggested.priceLabel,
        imageUrl: suggested.imageUrl
      });

      const list = itemsByDay[activeDayId] || [];
      setItemsByDay({
        ...itemsByDay,
        [activeDayId]: [...list, created]
      });

      setCoPilotPrompt('');
      alert(`AI has generated and added a custom &quot;${suggested.type}&quot; card to your active day!`);
    } catch (e) {
      console.error(e);
    } finally {
      setAiWorking(false);
    }
  };

  // Reordering Card Items Within A Day
  const handleMoveItem = async (itemId: string, direction: 'up' | 'down') => {
    const list = [...(itemsByDay[activeDayId] || [])];
    const index = list.findIndex(it => it.id === itemId);
    if (index === -1) return;

    const newIndex = direction === 'up' ? index - 1 : index + 1;
    if (newIndex < 0 || newIndex >= list.length) return;

    // Swap order
    const temp = list[index];
    list[index] = list[newIndex];
    list[newIndex] = temp;

    const ids = list.map(it => it.id);
    const updated = await db.reorderItems(activeDayId, ids);
    setItemsByDay({
      ...itemsByDay,
      [activeDayId]: updated
    });
  };

  // Add a Day manually
  const handleAddDay = async () => {
    if (!itinerary) return;
    const start = new Date(itinerary.startDate);
    const currentDaysCount = days.length;
    const nextDayDate = new Date(start.getTime() + currentDaysCount * 24 * 60 * 60 * 1000);
    
    const created = await db.createDay(itineraryId, {
      date: nextDayDate.toISOString().split('T')[0],
      title: `Day ${currentDaysCount + 1}: Discover ${itinerary.destination}`
    });

    setDays([...days, created]);
    setActiveDayId(created.id);
  };

  // Delete a Day
  const handleDeleteDay = async (dayId: string) => {
    if (days.length <= 1) {
      alert('Your itinerary must contain at least 1 day.');
      return;
    }
    if (confirm('Permanently delete this day and all associated activities?')) {
      await db.deleteDay(dayId);
      const updatedDays = await db.getDaysByItinerary(itineraryId);
      setDays(updatedDays);
      
      // Select another active day
      const nextActive = updatedDays.find(d => d.id !== dayId) || updatedDays[0];
      if (nextActive) setActiveDayId(nextActive.id);
      
      // Refresh items
      const dayItems = await db.getItemsByItinerary(itineraryId);
      setItemsByDay(dayItems);
    }
  };

  // Calculations
  const calculateTotalCost = () => {
    let sum = 0;
    Object.keys(itemsByDay).forEach(dId => {
      const itemsList = itemsByDay[dId] || [];
      itemsList.forEach(it => {
        if (it.priceAmount) sum += it.priceAmount;
      });
    });
    return sum;
  };

  if (!agent || !itinerary) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-violet-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const activeDay = days.find(d => d.id === activeDayId);
  const activeDayItems = itemsByDay[activeDayId] || [];

  return (
    <div className={`min-h-screen bg-slate-50 flex flex-col font-preset-modern ${agent.fontPreset === 'elegant' ? 'font-preset-elegant' : agent.fontPreset === 'geometric' ? 'font-preset-geometric' : ''}`}>
      
      {/* AI Parsing Overlay Banner (Full-Screen Blocking for Wow factor) */}
      {aiWorking && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md z-50 flex flex-col items-center justify-center gap-4 text-white">
          <Sparkles className="w-16 h-16 text-violet-500 animate-spin" />
          <h2 className="text-2xl font-black tracking-tight animate-pulse uppercase tracking-widest">{aiStatusText}</h2>
          <p className="text-xs text-slate-400">Jaarny AI works offline at maximum speeds.</p>
        </div>
      )}

      {/* AI Completion Shimmering Toast */}
      {showAiToast && (
        <div className="fixed top-6 right-6 z-50 bg-slate-900 border border-slate-800 text-white rounded-2xl p-4 shadow-2xl flex items-center gap-3 animate-bounce">
          <div className="w-8 h-8 rounded-full bg-violet-600/30 flex items-center justify-center border border-violet-500/20 text-violet-400">
            <Sparkles className="w-4 h-4 animate-pulse" />
          </div>
          <div>
            <h5 className="text-xs font-bold">AI Draft Scaffolding Successful</h5>
            <p className="text-[10px] text-slate-400 mt-0.5">Supplier brief parsed. Timelines populated.</p>
          </div>
        </div>
      )}

      {/* =========================================================
          1. HEADER CONSOLE
          ========================================================= */}
      <header className="sticky top-0 bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between z-30">
        
        {/* Back and Title */}
        <div className="flex items-center gap-4">
          <Link href="/dashboard" className="text-slate-500 hover:text-slate-900 hover:bg-slate-50 rounded-xl p-2 transition-colors">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          
          <div>
            <div className="flex items-center gap-2">
              <input 
                type="text" 
                value={itinerary.title}
                onChange={(e) => handleUpdateItinerarySettings({ title: e.target.value })}
                className="text-base font-black text-slate-900 bg-transparent border-b border-transparent hover:border-slate-300 focus:border-violet-600 focus:outline-none py-0.5"
              />
              <span className="text-[9px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-slate-100 text-slate-500 border">
                {itinerary.destination}
              </span>
            </div>
            
            <p className="text-[10px] text-slate-400 font-semibold uppercase mt-0.5 leading-none">
              Client: {itinerary.clientName || 'Unassigned'} • Dates: {itinerary.startDate} to {itinerary.endDate}
            </p>
          </div>
        </div>

        {/* Buttons / Actions */}
        <div className="flex items-center gap-2">
          {/* Status Select */}
          <select
            value={itinerary.status}
            onChange={(e) => handleUpdateItinerarySettings({ status: e.target.value as any })}
            className="px-3 py-2 border border-slate-200 rounded-xl text-[10px] font-black uppercase bg-white cursor-pointer"
          >
            <option value="draft">● Draft</option>
            <option value="sent">● Sent</option>
            <option value="accepted">✔ Accepted</option>
          </select>

          {/* Copy Link */}
          <button
            onClick={handleCopyLink}
            className="p-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-slate-600 hover:text-slate-900 transition-all flex items-center gap-1.5 text-xs font-semibold"
          >
            {copiedLink ? (
              <>
                <Check className="w-4 h-4 text-emerald-500" />
                <span className="text-[10px] uppercase font-bold text-emerald-600">Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4" />
                <span className="hidden sm:inline">Share Link</span>
              </>
            )}
          </button>

          {/* Preview Direct */}
          <Link
            href={`/t/${itinerary.slug}`}
            target="_blank"
            className="p-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-slate-600 hover:text-slate-900 transition-colors flex items-center gap-1 text-xs font-semibold"
          >
            <Eye className="w-4 h-4" />
            <span className="hidden sm:inline">Preview</span>
          </Link>
        </div>

      </header>

      {/* =========================================================
          2. EDITOR WORKSPACE SPLIT PANES
          ========================================================= */}
      <div className="flex-grow flex flex-col md:flex-row overflow-hidden max-h-[calc(100vh-73px)]">
        
        {/* pane A: LEFT COLUMN - DAYS LIST TIMELINE */}
        <nav className="w-full md:w-64 bg-white border-r border-slate-200 p-4 flex flex-col justify-between shrink-0 overflow-y-auto">
          <div className="flex flex-col gap-2">
            <span className="text-[9px] text-slate-400 font-extrabold uppercase tracking-widest block mb-2 px-1">Days Timeline</span>
            
            {days.map((d) => (
              <div
                key={d.id}
                onClick={() => setActiveDayId(d.id)}
                className={`w-full text-left px-3.5 py-3 rounded-xl flex flex-col gap-0.5 border cursor-pointer transition-all ${activeDayId === d.id ? 'bg-slate-900 border-slate-950 text-white shadow' : 'bg-slate-50 border-slate-100 text-slate-700 hover:bg-slate-100/70'}`}
              >
                <div className="flex items-center justify-between w-full">
                  <span className="text-[8px] uppercase tracking-wider font-extrabold opacity-70">
                    Day {d.order} • {d.date.split('-')[1]}/{d.date.split('-')[2]}
                  </span>
                  {activeDayId === d.id && days.length > 1 && (
                    <button 
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteDay(d.id);
                      }}
                      className="text-rose-400 hover:text-rose-300 font-bold text-[10px]"
                    >
                      Delete
                    </button>
                  )}
                </div>
                <h5 className="text-xs font-extrabold line-clamp-1">{d.title.replace(`Day ${d.order}: `, '')}</h5>
              </div>
            ))}
          </div>

          <button 
            onClick={handleAddDay}
            className="w-full mt-6 py-2.5 border-2 border-dashed border-slate-200 hover:border-slate-400 text-slate-500 hover:text-slate-800 rounded-xl text-xs font-bold uppercase transition-all flex items-center justify-center gap-1 shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Add day</span>
          </button>
        </nav>

        {/* pane B: CENTER COLUMN - WORKSPACE CANVAS */}
        <section className="flex-grow p-6 overflow-y-auto flex flex-col gap-6">
          
          {activeDay ? (
            <div className="flex flex-col gap-6 max-w-2xl w-full mx-auto pb-12">
              
              {/* Day Header Editor */}
              <div className="bg-white border border-slate-200/80 p-5 rounded-2xl shadow-sm flex flex-col gap-4">
                <div className="flex flex-col gap-1">
                  <span className="text-[8px] uppercase tracking-wider font-extrabold text-slate-400">Day Segment Settings</span>
                  <input 
                    type="text" 
                    value={activeDay.title}
                    onChange={(e) => handleSaveDayNotes(activeDay.id, activeDay.notes || '', e.target.value)}
                    className="text-base font-black text-slate-900 bg-transparent border-b border-transparent hover:border-slate-200 focus:border-violet-600 focus:outline-none pb-0.5"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <span className="text-[8px] uppercase tracking-wider font-extrabold text-slate-400">Summary notes / Tips for clients</span>
                  <textarea 
                    rows={2}
                    value={activeDay.notes || ''}
                    onChange={(e) => handleSaveDayNotes(activeDay.id, e.target.value, activeDay.title)}
                    placeholder="Enter key guidelines for this day, clothing suggestions, packing reminders..."
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-violet-500/10 font-sans leading-normal bg-slate-50/20"
                  />
                </div>
              </div>

              {/* Items Card List Stack */}
              <div className="flex flex-col gap-4">
                <span className="text-[9px] text-slate-400 font-extrabold uppercase tracking-widest leading-none px-1">Day activity Cards</span>
                
                {activeDayItems.length > 0 ? (
                  activeDayItems.map((item) => {
                    const iconMap: Record<string, any> = {
                      hotel: Building2,
                      activity: Compass,
                      transfer: Plane,
                      flight: Plane,
                      meal: Utensils
                    };
                    const Icon = iconMap[item.type] || FileText;

                    if (item.type === 'flight') {
                      return (
                        <div key={item.id} className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-sm flex flex-col gap-4 hover:shadow-md transition-shadow relative group text-left">
                          
                          {/* Drag/Move controls on hover */}
                          <div className="absolute right-4 top-4 opacity-0 group-hover:opacity-100 transition-opacity flex gap-1 z-10">
                            <button 
                              onClick={() => handleMoveItem(item.id, 'up')}
                              title="Move Up"
                              className="p-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-500 text-[10px]"
                            >
                              ▲
                            </button>
                            <button 
                              onClick={() => handleMoveItem(item.id, 'down')}
                              title="Move Down"
                              className="p-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-500 text-[10px]"
                            >
                              ▼
                            </button>
                          </div>

                          {/* Flight Main Header Block: SIN -> DPS boarding-pass style */}
                          <div className="flex items-center justify-between border-b border-dashed border-slate-200 pb-3">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-full bg-violet-50 border border-violet-100 flex items-center justify-center text-violet-600">
                                <Plane className="w-5 h-5 stroke-[2] -rotate-45" />
                              </div>
                              <div>
                                <span className="text-[9px] font-black uppercase text-violet-600 tracking-wider">Flight Option</span>
                                <h4 className="font-extrabold text-slate-900 text-sm leading-tight mt-0.5">{item.airline || 'Commercial Airline'} • {item.flightNumber || 'Scheduled Flight'}</h4>
                              </div>
                            </div>

                            {/* Cabin badge */}
                            {item.cabinClass && (
                              <span className="bg-slate-100 text-slate-700 text-[9px] font-bold px-2 py-0.5 rounded-full border border-slate-200 uppercase tracking-wide">
                                {item.cabinClass}
                              </span>
                            )}
                          </div>

                          {/* Flight Route visual row */}
                          <div className="flex items-center justify-between px-3 py-2 bg-slate-50/50 rounded-xl border border-slate-100">
                            <div className="text-left">
                              <span className="text-[9px] font-extrabold text-slate-400 uppercase tracking-wider block">Departure</span>
                              <span className="text-sm font-black text-slate-900 font-mono tracking-wider">{item.departureAirport || 'DEP'}</span>
                              <span className="text-[10px] text-slate-400 font-bold block mt-0.5">🕒 {item.startTime || 'TBD'}</span>
                            </div>

                            {/* Center Animated Path */}
                            <div className="flex-grow mx-4 flex flex-col items-center justify-center relative">
                              <svg className="w-full h-8 text-violet-300 animate-pulse" viewBox="0 0 100 20">
                                <path d="M 5 10 Q 50 2 95 10" fill="none" stroke="currentColor" strokeWidth="1.5" strokeDasharray="3,3" />
                                <circle cx="5" cy="10" r="3" fill="#8b5cf6" />
                                <circle cx="95" cy="10" r="3" fill="#8b5cf6" />
                              </svg>
                              <div className="absolute top-1/2 -translate-y-1/2 text-violet-600 bg-white p-1 rounded-full border border-violet-100 shadow-sm">
                                <Plane className="w-3.5 h-3.5 rotate-45" />
                              </div>
                            </div>

                            <div className="text-right">
                              <span className="text-[9px] font-extrabold text-slate-400 uppercase tracking-wider block">Arrival</span>
                              <span className="text-sm font-black text-slate-900 font-mono tracking-wider">{item.arrivalAirport || 'ARR'}</span>
                              <span className="text-[10px] text-slate-400 font-bold block mt-0.5">🕒 {item.endTime || 'TBD'}</span>
                            </div>
                          </div>

                          {/* Flight Description details & pricing */}
                          <div className="flex flex-col gap-2">
                            <h5 className="text-xs font-bold text-slate-800">{item.title}</h5>
                            <p className="text-[11px] text-slate-500 leading-relaxed font-light">{item.description}</p>
                            
                            <div className="flex flex-wrap items-center justify-between border-t border-slate-100 pt-3 text-[10px] text-slate-400 font-semibold mt-1">
                              <div className="flex gap-4">
                                <span>📍 {item.locationName}</span>
                                {item.confirmationNumber && <span className="font-mono text-[9px] bg-slate-100 border border-slate-200 px-1.5 py-0.5 rounded text-slate-700">PNR: {item.confirmationNumber}</span>}
                              </div>
                              {item.priceAmount && (
                                <span className="text-emerald-600 font-extrabold text-xs">
                                  {item.priceCurrency === 'USD' ? '$' : item.priceCurrency === 'EUR' ? '€' : item.priceCurrency === 'GBP' ? '£' : ''}
                                  {item.priceAmount} ({item.priceType.replace('_', ' ')})
                                </span>
                              )}
                            </div>
                          </div>

                          {/* Control buttons */}
                          <div className="flex justify-end gap-2 border-t border-slate-100 pt-3 mt-1">
                            <button 
                              onClick={() => setEditingItem(item)}
                              className="text-[9.5px] uppercase font-bold text-slate-500 hover:text-slate-800 bg-slate-50 border border-slate-200 px-2.5 py-1 rounded"
                            >
                              Edit Details
                            </button>
                            <button 
                              onClick={() => handleSaveToLibrary(item)}
                              className="text-[9.5px] uppercase font-bold text-slate-500 hover:text-violet-600 bg-slate-50 border border-slate-200 px-2.5 py-1 rounded flex items-center gap-0.5"
                            >
                              <Library className="w-2.5 h-2.5" />
                              <span>Save</span>
                            </button>
                            <button 
                              onClick={() => handleDeleteItem(item.id, item.dayId)}
                              className="text-[9.5px] uppercase font-bold text-rose-500 hover:bg-rose-50 bg-slate-50 border border-slate-200 px-2.5 py-1 rounded"
                            >
                              Delete
                            </button>
                          </div>

                        </div>
                      );
                    }

                    return (
                      <div key={item.id} className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-sm flex gap-4 items-start hover:shadow-md transition-shadow relative group text-left">
                        
                        {/* Drag/Move controls on hover */}
                        <div className="absolute right-4 top-4 opacity-0 group-hover:opacity-100 transition-opacity flex gap-1">
                          <button 
                            onClick={() => handleMoveItem(item.id, 'up')}
                            title="Move Up"
                            className="p-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-500"
                          >
                            ▲
                          </button>
                          <button 
                            onClick={() => handleMoveItem(item.id, 'down')}
                            title="Move Down"
                            className="p-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-500"
                          >
                            ▼
                          </button>
                        </div>

                        {/* Image */}
                        {item.imageUrl && (
                          <div className="w-24 h-24 rounded-xl bg-cover bg-center shrink-0 border border-slate-200 shadow-inner" style={{ backgroundImage: `url('${item.imageUrl}')` }} />
                        )}

                        {/* Details */}
                        <div className="flex-grow flex flex-col gap-1.5 pr-8">
                          <div className="flex items-center gap-2">
                            <span className="bg-violet-50 border border-violet-100 text-violet-600 text-[8px] font-black uppercase px-2 py-0.5 rounded flex items-center gap-1">
                              <Icon className="w-3 h-3 stroke-[2.5]" />
                              <span>{item.type}</span>
                            </span>
                            <span className="text-[9px] font-bold text-slate-400">🕒 {item.startTime || 'All Day'}</span>
                          </div>

                          <h4 className="font-extrabold text-slate-900 text-sm leading-tight">{item.title}</h4>
                          <p className="text-[11px] text-slate-500 leading-relaxed font-light">{item.description}</p>

                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[10px] text-slate-400 mt-1 font-semibold">
                            <span>📍 {item.locationName}</span>
                            {item.priceAmount && (
                              <span className="text-emerald-600 font-bold">
                                {item.priceCurrency === 'USD' ? '$' : item.priceCurrency === 'EUR' ? '€' : item.priceCurrency === 'GBP' ? '£' : ''}
                                {item.priceAmount} ({item.priceType.replace('_', ' ')})
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Dropdown controls */}
                        <div className="shrink-0 flex flex-col gap-2 mt-8">
                          <button 
                            onClick={() => setEditingItem(item)}
                            className="text-[9px] uppercase font-bold text-slate-500 hover:text-slate-800 bg-slate-50 border border-slate-200/80 px-2 py-1 rounded"
                          >
                            Edit
                          </button>
                          
                          <button 
                            onClick={() => handleSaveToLibrary(item)}
                            className="text-[9px] uppercase font-bold text-slate-500 hover:text-violet-600 bg-slate-50 border border-slate-200/80 px-2 py-1 rounded flex items-center gap-0.5"
                          >
                            <Library className="w-2.5 h-2.5" />
                            <span>Save</span>
                          </button>
                          
                          <button 
                            onClick={() => handleDeleteItem(item.id, item.dayId)}
                            className="text-[9px] uppercase font-bold text-rose-500 hover:bg-rose-50 bg-slate-50 border border-slate-200/80 px-2 py-1 rounded"
                          >
                            Delete
                          </button>
                        </div>

                      </div>
                    );
                  })
                ) : (
                  <div className="text-center py-16 border-2 border-dashed border-slate-200 bg-white rounded-2xl flex flex-col items-center gap-3">
                    <Compass className="w-10 h-10 text-slate-300" />
                    <p className="text-xs text-slate-500 italic">No activity cards created for this day yet.</p>
                    <p className="text-[10px] text-slate-400 max-w-xs">Use the creator controls below, double-click the catalog panel on the right, or run the AI Co-pilot to populate items.</p>
                  </div>
                )}
              </div>

              {/* Central Creator Controls bar */}
              <div className="bg-slate-900 border border-slate-950 p-4 rounded-2xl shadow-lg flex items-center justify-between text-white mt-4 shrink-0">
                <span className="text-[10px] text-slate-400 font-extrabold uppercase tracking-widest leading-none">Add Item Card:</span>
                
                <div className="flex gap-1.5 flex-wrap">
                  {(['hotel', 'flight', 'activity', 'meal', 'transfer'] as ItemType[]).map((type) => (
                    <button 
                      key={type}
                      onClick={() => handleAddBlankItem(type)}
                      className="bg-slate-800 hover:bg-slate-700 text-white font-bold text-[10px] px-3 py-1.5 rounded-lg uppercase tracking-wide border border-slate-700 transition-all active:scale-[0.98]"
                    >
                      + {type}
                    </button>
                  ))}
                </div>
              </div>

            </div>
          ) : (
            <div className="flex items-center justify-center min-h-[400px] text-slate-400 italic">
              Please select or create a day segment from the timeline on the left.
            </div>
          )}

        </section>

        {/* pane C: RIGHT COLUMN - SLIDE-OUT PANEL */}
        <aside className="w-full md:w-80 bg-white border-l border-slate-200 flex flex-col shrink-0 overflow-y-auto">
          
          {/* Tabs */}
          <div className="flex border-b border-slate-200 font-bold text-[10px] text-slate-400 uppercase shrink-0">
            <button 
              onClick={() => setRightTab('ai')}
              className={`flex-grow py-4 text-center border-b-2 transition-colors ${rightTab === 'ai' ? 'text-violet-600 border-violet-500 bg-slate-50/30' : 'border-transparent hover:text-slate-700'}`}
            >
              ✨ AI Co-pilot
            </button>
            <button 
              onClick={() => setRightTab('catalog')}
              className={`flex-grow py-4 text-center border-b-2 transition-colors ${rightTab === 'catalog' ? 'text-violet-600 border-violet-500 bg-slate-50/30' : 'border-transparent hover:text-slate-700'}`}
            >
              📚 Catalog
            </button>
            <button 
              onClick={() => setRightTab('pricing')}
              className={`flex-grow py-4 text-center border-b-2 transition-colors ${rightTab === 'pricing' ? 'text-violet-600 border-violet-500 bg-slate-50/30' : 'border-transparent hover:text-slate-700'}`}
            >
              💵 Pricing
            </button>
          </div>

          <div className="p-4 flex-grow flex flex-col gap-6">

            {/* =========================================================
                RIGHT TAB A: AI CO-PILOT SLIDE-OUT
                ========================================================= */}
            {rightTab === 'ai' && (
              <div className="flex flex-col gap-6">
                <div>
                  <h4 className="text-xs font-extrabold text-slate-900">AI micro-Assist commands</h4>
                  <p className="text-[10px] text-slate-400 leading-normal mt-0.5">Prompt the co-pilot to suggest targeted additions to your active day.</p>
                </div>

                <form onSubmit={handleCoPilotPromptSubmit} className="flex flex-col gap-3">
                  <textarea 
                    rows={4}
                    placeholder="e.g. Suggest a lunch spot near Kinkaku-ji... OR suggest a 3-hour afternoon walk near Uluwatu..."
                    value={coPilotPrompt}
                    onChange={(e) => setCoPilotPrompt(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-violet-500/10 font-sans leading-normal"
                  />
                  
                  <button 
                    type="submit"
                    disabled={!coPilotPrompt.trim()}
                    className="w-full bg-slate-900 disabled:opacity-50 hover:bg-slate-800 text-white font-bold text-xs py-3 px-4 rounded-xl uppercase tracking-wider flex items-center justify-center gap-1.5 shadow"
                  >
                    <span>Request AI Addition</span>
                    <Sparkles className="w-4 h-4 text-violet-400 animate-pulse" />
                  </button>
                </form>

                <div className="border-t border-slate-100 pt-4 flex flex-col gap-3">
                  <span className="text-[9px] uppercase font-extrabold text-slate-400 tracking-wider">Quick Prompts Suggestions</span>
                  
                  <button 
                    type="button"
                    onClick={() => setCoPilotPrompt('Suggest an organic beachside couple\'s lunch')}
                    className="w-full text-left px-3 py-2 rounded-lg bg-slate-50 border hover:bg-slate-100 text-[10.5px] text-slate-600 font-semibold"
                  >
                    🍴 Suggest an organic beachfront lunch
                  </button>

                  <button 
                    type="button"
                    onClick={() => setCoPilotPrompt('Add a scenic late afternoon sunset viewpoint walk')}
                    className="w-full text-left px-3 py-2 rounded-lg bg-slate-50 border hover:bg-slate-100 text-[10.5px] text-slate-600 font-semibold"
                  >
                    🌅 Suggest scenic sunset viewpoint walk
                  </button>
                </div>
              </div>
            )}

            {/* =========================================================
                RIGHT TAB B: DYNAMIC CATALOG & REUSABLE LIBRARY
                ========================================================= */}
            {rightTab === 'catalog' && (
              <div className="flex flex-col gap-6">
                <div>
                  <h4 className="text-xs font-extrabold text-slate-900">Destination catalogs ({itinerary.destination})</h4>
                  <p className="text-[10px] text-slate-400 leading-normal mt-0.5">Click any pre-curated template element to drop it instantly into your day.</p>
                </div>

                {/* Sub-Filters */}
                <div className="flex gap-1 border-b pb-2 text-[9px] font-bold text-slate-400 uppercase">
                  {['all', 'hotel', 'poi', 'activity'].map(cType => (
                    <button 
                      key={cType}
                      onClick={() => setCatalogType(cType as any)}
                      className={`px-2 py-0.5 rounded transition-all ${catalogType === cType ? 'bg-slate-100 text-slate-900' : 'hover:text-slate-800'}`}
                    >
                      {cType}
                    </button>
                  ))}
                </div>

                <div className="flex flex-col gap-3 max-h-[350px] overflow-y-auto">
                  {catalogItems.filter(item => catalogType === 'all' || item.type === catalogType).map((cat) => (
                    <div 
                      key={cat.id} 
                      onClick={() => handleAddFromCatalog(cat)}
                      className="border border-slate-150 rounded-xl overflow-hidden cursor-pointer hover:border-violet-400 hover:shadow-sm transition-all flex flex-col bg-slate-50/30 group"
                    >
                      <div className="w-full h-16 bg-cover bg-center" style={{ backgroundImage: `url('${cat.imageUrl}')` }} />
                      <div className="p-2.5 flex flex-col gap-1">
                        <div className="flex items-center justify-between">
                          <span className="text-[8px] font-black uppercase text-violet-600 leading-none">{cat.type}</span>
                          {cat.priceEstimate && <span className="text-emerald-600 text-[9px] font-black">${cat.priceEstimate}</span>}
                        </div>
                        <h5 className="font-extrabold text-[10.5px] text-slate-900 group-hover:text-violet-600 transition-colors leading-tight">{cat.name}</h5>
                        <p className="text-[9px] text-slate-400 line-clamp-1">{cat.description}</p>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Saved Library Section */}
                <div className="border-t border-slate-100 pt-4 flex flex-col gap-3">
                  <span className="text-[9px] uppercase font-extrabold text-slate-400 tracking-wider">My Saved Library Templates</span>
                  
                  {libraryAssets.length > 0 ? (
                    <div className="flex flex-col gap-2.5">
                      {libraryAssets.map((asset) => (
                        <div 
                          key={asset.id}
                          onClick={() => handleAddFromLibrary(asset)}
                          className="p-2 border border-slate-100 rounded-lg cursor-pointer hover:border-violet-500 bg-slate-50/50 flex gap-2 items-center"
                        >
                          <div className="w-8 h-8 rounded bg-cover bg-center shrink-0 border" style={{ backgroundImage: `url('${asset.imageUrl}')` }} />
                          <div className="flex-grow min-w-0">
                            <h5 className="text-[10px] font-extrabold text-slate-950 truncate leading-none">{asset.title}</h5>
                            <span className="text-[8px] text-slate-400 truncate block mt-0.5">📍 {asset.locationName}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-[9px] text-slate-400 italic">No assets cloned into library yet.</p>
                  )}
                </div>
              </div>
            )}

            {/* =========================================================
                RIGHT TAB C: PRICING CONSOLE
                ========================================================= */}
            {rightTab === 'pricing' && (
              <div className="flex flex-col gap-6">
                <div>
                  <h4 className="text-xs font-extrabold text-slate-900">Pricing and Package totals</h4>
                  <p className="text-[10px] text-slate-400 leading-normal mt-0.5">Manage pricing visibility models and package calculations.</p>
                </div>

                <div className="bg-slate-50 border p-4 rounded-xl flex flex-col gap-3">
                  <div className="flex justify-between items-baseline border-b border-slate-200 pb-2">
                    <span className="text-[10px] text-slate-400 font-bold uppercase">Auto Calculated Sum:</span>
                    <span className="text-base font-black text-slate-900">
                      {agent.currency === 'USD' ? '$' : agent.currency === 'EUR' ? '€' : agent.currency === 'GBP' ? '£' : ''}
                      {calculateTotalCost()}
                    </span>
                  </div>

                  <div className="flex flex-col gap-2 pt-1">
                    {/* Toggle Override */}
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] text-slate-600 font-bold">Use package price override</span>
                      <input 
                        type="checkbox"
                        checked={itinerary.priceOverrideEnabled}
                        onChange={(e) => handleUpdateItinerarySettings({ priceOverrideEnabled: e.target.checked })}
                        className="w-4 h-4 cursor-pointer"
                      />
                    </div>

                    {itinerary.priceOverrideEnabled && (
                      <div className="flex flex-col gap-1 mt-1.5">
                        <span className="text-[9px] text-slate-400 font-bold uppercase">Custom Package Price ({agent.currency})</span>
                        <input 
                          type="number"
                          value={itinerary.priceOverrideAmount || ''}
                          onChange={(e) => handleUpdateItinerarySettings({ priceOverrideAmount: parseFloat(e.target.value) })}
                          placeholder="e.g. 3950"
                          className="px-3 py-1.5 border rounded-lg text-xs bg-white focus:ring-2 focus:ring-violet-500/10 focus:outline-none"
                        />
                      </div>
                    )}
                  </div>
                </div>

                {/* Client Toggles */}
                <div className="border-t border-slate-100 pt-4 flex flex-col gap-4">
                  <span className="text-[9px] uppercase font-extrabold text-slate-400 tracking-wider">Client visibility toggles</span>
                  
                  {/* Show per-item */}
                  <div className="flex items-center justify-between text-xs">
                    <div>
                      <span className="font-bold text-slate-800">Show itemized prices to traveler</span>
                      <p className="text-[9px] text-slate-400">If disabled, individual card prices are hidden.</p>
                    </div>
                    <input 
                      type="checkbox"
                      checked={itinerary.showPerItemPrices}
                      onChange={(e) => handleUpdateItinerarySettings({ showPerItemPrices: e.target.checked })}
                      className="w-4 h-4 cursor-pointer"
                    />
                  </div>

                  {/* Show grand total only */}
                  <div className="flex items-center justify-between text-xs">
                    <div>
                      <span className="font-bold text-slate-800">Show grand total package price</span>
                      <p className="text-[9px] text-slate-400">Displays total price at bottom of client portal.</p>
                    </div>
                    <input 
                      type="checkbox"
                      checked={itinerary.showGrandTotalOnly}
                      onChange={(e) => handleUpdateItinerarySettings({ showGrandTotalOnly: e.target.checked })}
                      className="w-4 h-4 cursor-pointer"
                    />
                  </div>
                </div>
              </div>
            )}

          </div>

        </aside>

      </div>

      {/* =========================================================
          3. DIALOG: EDIT CARD MODAL (WITH MICRO-AI COMMANDS)
          ========================================================= */}
      {editingItem && (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm z-50 flex items-center justify-center p-6 no-print">
          <div className="bg-white border border-slate-200 rounded-3xl p-6 max-w-xl w-full shadow-2xl flex flex-col gap-5 overflow-y-auto max-h-[90vh]">
            
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <span className="bg-violet-50 text-violet-600 text-[8px] font-black uppercase px-2 py-0.5 rounded">
                Edit {editingItem.type} Details
              </span>
              <button 
                onClick={() => setEditingItem(null)}
                className="text-slate-400 hover:text-slate-700 font-bold text-sm px-2 py-1"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveItemEdit} className="flex flex-col gap-4">
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] text-slate-400 font-extrabold uppercase">Card Title</label>
                  <input 
                    type="text" 
                    required
                    value={editingItem.title}
                    onChange={(e) => setEditingItem({...editingItem, title: e.target.value})}
                    className="px-4 py-2 border border-slate-200 rounded-xl text-xs"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] text-slate-400 font-extrabold uppercase">Location Name / Route</label>
                  <input 
                    type="text" 
                    required
                    value={editingItem.locationName}
                    onChange={(e) => setEditingItem({...editingItem, locationName: e.target.value})}
                    className="px-4 py-2 border border-slate-200 rounded-xl text-xs"
                  />
                </div>
              </div>

              {/* Flight Specific Fields */}
              {editingItem.type === 'flight' && (
                <div className="bg-violet-50/50 border border-violet-100 p-4 rounded-2xl flex flex-col gap-3 text-left">
                  <span className="text-[9px] font-black uppercase text-violet-600 tracking-wider">Flight Option Details</span>
                  
                  <div className="grid grid-cols-2 gap-3">
                    <div className="flex flex-col gap-1.5">
                      <label className="text-[9px] text-slate-400 font-extrabold uppercase">Airline</label>
                      <input 
                        type="text" 
                        placeholder="e.g. Singapore Airlines"
                        value={editingItem.airline || ''}
                        onChange={(e) => setEditingItem({...editingItem, airline: e.target.value})}
                        className="px-3 py-2 border border-slate-200 rounded-xl text-xs bg-white focus:outline-none focus:ring-1 focus:ring-violet-500"
                      />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label className="text-[9px] text-slate-400 font-extrabold uppercase">Flight Number</label>
                      <input 
                        type="text" 
                        placeholder="e.g. SQ 938"
                        value={editingItem.flightNumber || ''}
                        onChange={(e) => setEditingItem({...editingItem, flightNumber: e.target.value})}
                        className="px-3 py-2 border border-slate-200 rounded-xl text-xs bg-white font-mono focus:outline-none focus:ring-1 focus:ring-violet-500"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-3">
                    <div className="flex flex-col gap-1.5">
                      <label className="text-[9px] text-slate-400 font-extrabold uppercase">DEP Airport Code</label>
                      <input 
                        type="text" 
                        placeholder="e.g. SIN"
                        value={editingItem.departureAirport || ''}
                        onChange={(e) => setEditingItem({...editingItem, departureAirport: e.target.value})}
                        className="px-3 py-2 border border-slate-200 rounded-xl text-xs bg-white font-mono uppercase focus:outline-none focus:ring-1 focus:ring-violet-500"
                      />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label className="text-[9px] text-slate-400 font-extrabold uppercase">ARR Airport Code</label>
                      <input 
                        type="text" 
                        placeholder="e.g. DPS"
                        value={editingItem.arrivalAirport || ''}
                        onChange={(e) => setEditingItem({...editingItem, arrivalAirport: e.target.value})}
                        className="px-3 py-2 border border-slate-200 rounded-xl text-xs bg-white font-mono uppercase focus:outline-none focus:ring-1 focus:ring-violet-500"
                      />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label className="text-[9px] text-slate-400 font-extrabold uppercase">Cabin Class</label>
                      <select
                        value={editingItem.cabinClass || ''}
                        onChange={(e) => setEditingItem({...editingItem, cabinClass: e.target.value})}
                        className="px-3 py-2 border border-slate-200 rounded-xl text-xs bg-white cursor-pointer focus:outline-none focus:ring-1 focus:ring-violet-500"
                      >
                        <option value="">Select...</option>
                        <option value="Economy Class">Economy</option>
                        <option value="Premium Economy">Premium Econ</option>
                        <option value="Business Class">Business</option>
                        <option value="First Class">First</option>
                      </select>
                    </div>
                  </div>
                </div>
              )}

              {/* Description & AI Micro-Assist Bar */}
              <div className="flex flex-col gap-1.5">
                <div className="flex justify-between items-center">
                  <label className="text-[10px] text-slate-400 font-extrabold uppercase">Card Description</label>
                  
                  {/* Micro-AI command bar */}
                  <div className="flex gap-1 items-center">
                    <span className="text-[8px] text-slate-400 font-bold uppercase flex items-center gap-0.5">
                      <Sparkles className="w-2.5 h-2.5 text-violet-500 animate-spin" />
                      <span>Tone Co-pilot:</span>
                    </span>
                    {(['luxury', 'romantic', 'adventure', 'shorten'] as any[]).map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => handleAiPolish(t)}
                        disabled={aiPolishLoading !== null}
                        className={`text-[8.5px] font-extrabold uppercase px-1.5 py-0.5 rounded border transition-all ${aiPolishLoading === t ? 'bg-violet-600 text-white animate-pulse' : 'bg-slate-50 text-slate-500 hover:bg-slate-100 hover:text-slate-800'}`}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </div>

                <textarea 
                  rows={4}
                  required
                  value={editingItem.description}
                  onChange={(e) => setEditingItem({...editingItem, description: e.target.value})}
                  className="px-4 py-2.5 border border-slate-200 rounded-xl text-xs font-sans leading-relaxed"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] text-slate-400 font-extrabold uppercase">Start Time</label>
                  <input 
                    type="text" 
                    placeholder="e.g. 15:00"
                    value={editingItem.startTime || ''}
                    onChange={(e) => setEditingItem({...editingItem, startTime: e.target.value})}
                    className="px-4 py-2 border border-slate-200 rounded-xl text-xs"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] text-slate-400 font-extrabold uppercase">End Time</label>
                  <input 
                    type="text" 
                    placeholder="e.g. 16:30"
                    value={editingItem.endTime || ''}
                    onChange={(e) => setEditingItem({...editingItem, endTime: e.target.value})}
                    className="px-4 py-2 border border-slate-200 rounded-xl text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] text-slate-400 font-extrabold uppercase">Price Amount ({agent.currency})</label>
                  <input 
                    type="number" 
                    placeholder="e.g. 150"
                    value={editingItem.priceAmount || ''}
                    onChange={(e) => setEditingItem({...editingItem, priceAmount: parseFloat(e.target.value) || undefined})}
                    className="px-4 py-2 border border-slate-200 rounded-xl text-xs"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] text-slate-400 font-extrabold uppercase">Price Type</label>
                  <select
                    value={editingItem.priceType}
                    onChange={(e) => setEditingItem({...editingItem, priceType: e.target.value as any})}
                    className="px-4 py-2 border border-slate-200 rounded-xl text-xs bg-white"
                  >
                    <option value="per_person">per person</option>
                    <option value="per_room">per room</option>
                    <option value="total">total price</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] text-slate-400 font-extrabold uppercase">Supplier / Contact Details</label>
                  <input 
                    type="text" 
                    placeholder="Kyoto Front Desk (+81...)"
                    value={editingItem.supplierContact || ''}
                    onChange={(e) => setEditingItem({...editingItem, supplierContact: e.target.value})}
                    className="px-4 py-2 border border-slate-200 rounded-xl text-xs"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] text-slate-400 font-extrabold uppercase">Confirmation Code</label>
                  <input 
                    type="text" 
                    placeholder="e.g. BP-889201"
                    value={editingItem.confirmationNumber || ''}
                    onChange={(e) => setEditingItem({...editingItem, confirmationNumber: e.target.value})}
                    className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-mono"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] text-slate-400 font-extrabold uppercase">Image URL</label>
                <input 
                  type="text" 
                  value={editingItem.imageUrl || ''}
                  onChange={(e) => setEditingItem({...editingItem, imageUrl: e.target.value})}
                  className="px-4 py-2 border border-slate-200 rounded-xl text-xs"
                />
              </div>

              <div className="flex justify-end gap-2 border-t border-slate-100 pt-4 mt-2">
                <button 
                  type="button"
                  onClick={() => setEditingItem(null)}
                  className="bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs py-3 px-6 rounded-xl uppercase tracking-wider"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs py-3 px-6 rounded-xl uppercase tracking-wider shadow"
                >
                  Save changes
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

    </div>
  );
}

export default function ItineraryStudio() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-violet-600 border-t-transparent rounded-full animate-spin" />
      </div>
    }>
      <ItineraryStudioContent />
    </Suspense>
  );
}
