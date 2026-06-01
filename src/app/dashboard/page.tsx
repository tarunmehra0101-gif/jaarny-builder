'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { 
  Plus, 
  Search, 
  SlidersHorizontal, 
  Briefcase, 
  Calendar, 
  User, 
  Eye, 
  Download, 
  Copy, 
  Trash2, 
  Settings, 
  Sparkles, 
  BarChart3, 
  FolderHeart, 
  TrendingUp, 
  Check, 
  ArrowRight,
  LogOut,
  Palette,
  Type,
  Coins,
  CheckCircle,
  HelpCircle,
  Users,
  CopyCheck,
  AlertTriangle,
  FolderOpen
} from 'lucide-react';
import { db, UserProfile, Itinerary } from '../../utils/db';

function AgentDashboardContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  
  // States
  const [activeTab, setActiveTab] = useState<'overview' | 'itineraries' | 'library' | 'branding'>('overview');
  const [currentAgent, setCurrentAgent] = useState<UserProfile | null>(null);
  const [allAgents, setAllAgents] = useState<UserProfile[]>([]);
  const [itineraries, setItineraries] = useState<Itinerary[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);
  
  // Creation modal states
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [wizardStep, setWizardStep] = useState(1);
  const [tripStyle, setTripStyle] = useState('luxury');
  const [trialLimitError, setTrialLimitError] = useState(false);
  const [newTrip, setNewTrip] = useState({
    title: '',
    clientName: '',
    clientEmail: '',
    destination: 'Rajasthan',
    startDate: '2026-09-10',
    endDate: '2026-09-15',
    brief: ''
  });

  // Onboarding wizard states
  const [isOnboardingOpen, setIsOnboardingOpen] = useState(false);
  const [onboardingStep, setOnboardingStep] = useState(1);
  const [onboardForm, setOnboardForm] = useState({
    name: '',
    agencyName: '',
    primaryColor: '#7c3aed',
    secondaryColor: '#f43f5e',
    fontPreset: 'modern' as 'modern' | 'elegant' | 'geometric',
    currency: 'USD',
    contactPhone: '',
    contactEmail: ''
  });

  // Brand Settings state
  const [brandForm, setBrandForm] = useState<any>(null);

  // Library sub-tabs
  const [libType, setLibType] = useState<'hotel' | 'activity' | 'snippet'>('hotel');
  const [libAssets, setLibAssets] = useState<any[]>([]);

  // Analytics states
  const [analytics, setAnalytics] = useState<any>(null);

  // Load all agents and active agent on mount
  useEffect(() => {
    async function init() {
      // 1. Fetch current agent
      const agent = await db.getCurrentAgent();
      setCurrentAgent(agent);
      setOnboardForm({
        name: agent.name || '',
        agencyName: agent.agencyName || '',
        primaryColor: agent.primaryColor || '#7c3aed',
        secondaryColor: agent.secondaryColor || '#f43f5e',
        fontPreset: agent.fontPreset || 'modern',
        currency: agent.currency || 'USD',
        contactPhone: agent.contactPhone || '',
        contactEmail: agent.contactEmail || ''
      });
      setBrandForm({
        name: agent.name,
        agencyName: agent.agencyName,
        primaryColor: agent.primaryColor,
        secondaryColor: agent.secondaryColor,
        fontPreset: agent.fontPreset,
        currency: agent.currency,
        contactPhone: agent.contactPhone || '',
        contactEmail: agent.contactEmail || '',
        footerText: agent.footerText || ''
      });

      // 2. Fetch all agents for simulation switching
      const agentsList = await db.getAllAgents();
      setAllAgents(agentsList);

      // 3. Load itineraries
      const its = await db.getItinerariesByAgent(agent.id);
      setItineraries(its);

      // 4. Load analytics
      const stats = await db.getAgentAnalytics(agent.id);
      setAnalytics(stats);

      // 5. Load Library Assets
      const assets = await db.getAgentAssets(agent.id);
      setLibAssets(assets);

      // Trigger Onboarding if requested via signup param
      const isSignup = searchParams.get('signup') === 'true';
      const signupEmail = searchParams.get('signup_email');
      if (isSignup || signupEmail) {
        if (signupEmail) {
          setOnboardForm(prev => ({ ...prev, contactEmail: signupEmail }));
        }
        setIsOnboardingOpen(true);
        setOnboardingStep(1);
      }
    }
    init();
  }, [searchParams]);

  // Switch agent sandbox simulation
  const handleSwitchAgent = async (agentId: string) => {
    const agent = await db.switchAgent(agentId);
    setCurrentAgent(agent);
    
    // Refresh all states for this agent
    const its = await db.getItinerariesByAgent(agent.id);
    setItineraries(its);

    const stats = await db.getAgentAnalytics(agent.id);
    setAnalytics(stats);

    const assets = await db.getAgentAssets(agent.id);
    setLibAssets(assets);

    setBrandForm({
      name: agent.name,
      agencyName: agent.agencyName,
      primaryColor: agent.primaryColor,
      secondaryColor: agent.secondaryColor,
      fontPreset: agent.fontPreset,
      currency: agent.currency,
      contactPhone: agent.contactPhone || '',
      contactEmail: agent.contactEmail || '',
      footerText: agent.footerText || ''
    });

    // Close any errors
    setTrialLimitError(false);
  };

  // Onboarding Wizard Submit
  const handleOnboardingSubmit = async () => {
    if (!currentAgent) return;
    try {
      const updated = await db.registerAgent(
        onboardForm.contactEmail || 'agent@example.com',
        onboardForm.name,
        onboardForm.agencyName
      );
      
      const customized = await db.updateAgentProfile({
        primaryColor: onboardForm.primaryColor,
        secondaryColor: onboardForm.secondaryColor,
        fontPreset: onboardForm.fontPreset,
        currency: onboardForm.currency,
        contactPhone: onboardForm.contactPhone,
        contactEmail: onboardForm.contactEmail
      });

      setCurrentAgent(customized);
      setBrandForm(customized);
      setIsOnboardingOpen(false);
      
      // Reload lists
      const its = await db.getItinerariesByAgent(customized.id);
      setItineraries(its);
      const stats = await db.getAgentAnalytics(customized.id);
      setAnalytics(stats);
    } catch (e) {
      console.error(e);
    }
  };

  // Update Settings/Branding
  const handleSaveBranding = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentAgent) return;
    try {
      const updated = await db.updateAgentProfile(brandForm);
      setCurrentAgent(updated);
      alert('Agency branding settings updated successfully!');
    } catch (e) {
      console.error(e);
    }
  };

  // Create Itinerary
  const handleCreateItinerary = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentAgent) return;

    try {
      const created = await db.createItinerary({
        title: newTrip.title,
        clientName: newTrip.clientName || undefined,
        clientEmail: newTrip.clientEmail || undefined,
        startDate: newTrip.startDate,
        endDate: newTrip.endDate,
        destination: newTrip.destination,
        status: 'draft',
        isPublic: true,
        priceOverrideEnabled: false,
        showPerItemPrices: true,
        showGrandTotalOnly: false
      });

      // Navigate to Studio Editor!
      router.push(`/studio/${created.id}?new_brief=${encodeURIComponent(newTrip.brief)}`);
    } catch (err: any) {
      if (err.message === 'TrialLimitReached') {
        setTrialLimitError(true);
      }
    }
  };

  // Delete Itinerary
  const handleDeleteItinerary = async (id: string) => {
    if (confirm('Are you sure you want to permanently delete this itinerary and all associated days/activities? This action cannot be undone.')) {
      await db.deleteItinerary(id);
      const its = await db.getItinerariesByAgent(currentAgent!.id);
      setItineraries(its);
      // Update stats
      const stats = await db.getAgentAnalytics(currentAgent!.id);
      setAnalytics(stats);
    }
  };

  // Duplicate Itinerary
  const handleDuplicateItinerary = async (id: string) => {
    try {
      await db.duplicateItinerary(id);
      const its = await db.getItinerariesByAgent(currentAgent!.id);
      setItineraries(its);
      // Update stats
      const stats = await db.getAgentAnalytics(currentAgent!.id);
      setAnalytics(stats);
      alert('Itinerary successfully duplicated!');
    } catch (err: any) {
      if (err.message === 'TrialLimitReached') {
        setTrialLimitError(true);
      }
    }
  };

  // Copy Client Link
  const handleCopyLink = (slug: string) => {
    if (typeof window === 'undefined') return;
    const origin = window.location.origin;
    const url = `${origin}/t/${slug}`;
    navigator.clipboard.writeText(url);
    setCopiedSlug(slug);
    setTimeout(() => setCopiedSlug(null), 2000);
  };

  // Filter Itineraries
  const filteredItineraries = itineraries.filter(it => {
    const matchesSearch = it.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          (it.clientName && it.clientName.toLowerCase().includes(searchQuery.toLowerCase())) ||
                          it.destination.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === 'all' || it.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  if (!currentAgent) {
    return (
      <div className="min-h-screen bg-warm-canvas flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-ember-orange border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className={`min-h-screen bg-warm-canvas flex flex-col font-inter ${currentAgent.fontPreset === 'elegant' ? 'font-preset-elegant' : currentAgent.fontPreset === 'geometric' ? 'font-preset-geometric' : ''}`}>
      
      {/* =========================================================
          0. SANDBOX MULTI-TENANT TEST BAR (SENIOR ARCHITECT DETAIL)
          ========================================================= */}
      <div className="bg-slate-900 border-b border-slate-800 text-slate-300 text-xs px-6 py-2.5 flex flex-wrap items-center justify-between gap-4 z-40 no-print">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <span className="font-bold text-white uppercase tracking-widest text-[10px]">Test Environment Sandbox:</span>
          <span className="text-slate-400">Switch user roles to simulate analytics & limits.</span>
        </div>

        <div className="flex items-center gap-2">
          {allAgents.map((ag) => (
            <button
              key={ag.id}
              onClick={() => handleSwitchAgent(ag.id)}
              className={`px-3 py-1 rounded font-bold text-[10px] uppercase border transition-all ${currentAgent.id === ag.id ? 'bg-violet-600 border-violet-500 text-white shadow' : 'bg-slate-800 border-slate-700 hover:bg-slate-750 text-slate-300'}`}
            >
              👤 {ag.name.split(' ')[0]} ({ag.plan === 'free' ? 'Trial' : 'Pro'})
            </button>
          ))}
          <span className="text-slate-700">|</span>
          <button 
            onClick={() => router.push('/founder')}
            className="px-3 py-1 rounded bg-amber-600 hover:bg-amber-700 border border-amber-500 text-white font-bold text-[10px] uppercase tracking-wide transition-all"
          >
            📊 Founder Dashboard
          </button>
        </div>
      </div>

      {/* =========================================================
          1. HEADER / DASHBOARD CONTROLS
          ========================================================= */}
      <header className="sticky top-0 bg-warm-canvas/90 backdrop-blur-md border-b border-stone-surface px-6 py-4 flex items-center justify-between z-30">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-charcoal-primary flex items-center justify-center shadow-subtle">
            <span className="text-white font-semibold text-lg tracking-tighter">J</span>
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-lg font-family font-semibold text-charcoal-primary tracking-[-0.25px]">Jaarny Studio</span>
              <span className="text-[9px] font-extrabold uppercase bg-parchment-card text-ember-orange px-1.5 py-0.5 rounded-full border border-stone-surface">
                {currentAgent.plan === 'free' ? 'Trial Free' : 'Pro Plan'}
              </span>
            </div>
            <p className="text-[10px] text-ash font-medium uppercase mt-0.5">{currentAgent.agencyName}</p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <button 
            onClick={() => setIsCreateModalOpen(true)}
            className="bg-midnight hover:bg-[#343433] text-white text-[14px] font-medium px-[14px] py-[8px] rounded-buttonspill flex items-center gap-1.5 transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Create Itinerary</span>
          </button>

          <Link href="/" className="text-graphite hover:text-charcoal-primary hover:bg-stone-surface rounded-full p-2.5 transition-colors">
            <LogOut className="w-4.5 h-4.5" />
          </Link>
        </div>
      </header>

      {/* =========================================================
          2. DASHBOARD BODY GRID
          ========================================================= */}
      <main className="flex-grow max-w-7xl w-full mx-auto p-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* Left Column: Navigation Sidebar */}
        <aside className="lg:col-span-3 bg-white shadow-subtle rounded-cards p-4 flex flex-col gap-1">
          <button
            onClick={() => setActiveTab('overview')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-[10px] text-[14px] font-medium transition-all ${activeTab === 'overview' ? 'bg-parchment-card text-ember-orange' : 'text-graphite hover:bg-stone-surface hover:text-charcoal-primary'}`}
          >
            <BarChart3 className="w-4.5 h-4.5 shrink-0" />
            <span>Overview & Analytics</span>
          </button>
          
          <button
            onClick={() => setActiveTab('itineraries')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-[10px] text-[14px] font-medium transition-all ${activeTab === 'itineraries' ? 'bg-parchment-card text-ember-orange' : 'text-graphite hover:bg-stone-surface hover:text-charcoal-primary'}`}
          >
            <Briefcase className="w-4.5 h-4.5 shrink-0" />
            <div className="flex-grow flex items-center justify-between">
              <span>My Itineraries</span>
              <span className="text-[10px] font-bold bg-stone-surface text-charcoal-primary px-2 py-0.5 rounded-full">{itineraries.length}</span>
            </div>
          </button>

          <button
            onClick={() => setActiveTab('library')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-[10px] text-[14px] font-medium transition-all ${activeTab === 'library' ? 'bg-parchment-card text-ember-orange' : 'text-graphite hover:bg-stone-surface hover:text-charcoal-primary'}`}
          >
            <FolderHeart className="w-4.5 h-4.5 shrink-0" />
            <span>Saved Asset Library</span>
          </button>

          <button
            onClick={() => setActiveTab('branding')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-[10px] text-[14px] font-medium transition-all ${activeTab === 'branding' ? 'bg-parchment-card text-ember-orange' : 'text-graphite hover:bg-stone-surface hover:text-charcoal-primary'}`}
          >
            <Settings className="w-4.5 h-4.5 shrink-0" />
            <span>Agency Branding</span>
          </button>

          {currentAgent.plan === 'free' && (
            <div className="mt-8 border border-stone-surface bg-parchment-card rounded-[10px] p-4 flex flex-col gap-3">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4.5 h-4.5 text-ember-orange shrink-0" />
                <span className="text-[13px] font-semibold text-charcoal-primary">Trial Limits Active</span>
              </div>
              <p className="text-[12px] text-graphite leading-normal">
                You have created <strong>{itineraries.length} / 1</strong> allowed itineraries in the trial mode.
              </p>
              <button 
                onClick={() => {
                  alert('Thank you for your interest! In production, this will trigger the Stripe payment portal.');
                  db.updateAgentPlan(currentAgent.id, 'pro_monthly').then(setCurrentAgent);
                }}
                className="w-full bg-midnight hover:bg-[#343433] text-white font-medium py-[8px] px-[14px] rounded-buttonspill text-[14px] transition-all"
              >
                Upgrade to Pro
              </button>
            </div>
          )}
        </aside>

        {/* Right Column: Tab View Manager */}
        <section className="lg:col-span-9 flex flex-col gap-6">

          {/* =========================================================
              TAB A: ANALYTICS OVERVIEW
              ========================================================= */}
          {activeTab === 'overview' && analytics && (
            <div className="flex flex-col gap-6">
              
              {/* Stats Widgets */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="bg-white border border-slate-200/80 p-5 rounded-2xl shadow-sm flex flex-col gap-2">
                  <span className="text-[10px] text-slate-400 font-extrabold uppercase tracking-widest leading-none">Drafts Created</span>
                  <div className="flex items-baseline gap-2 mt-1">
                    <span className="text-3xl font-black text-slate-900">{analytics.itinerariesCreated}</span>
                    <span className="text-[10px] text-slate-400">total</span>
                  </div>
                </div>

                <div className="bg-white border border-slate-200/80 p-5 rounded-2xl shadow-sm flex flex-col gap-2">
                  <span className="text-[10px] text-slate-400 font-extrabold uppercase tracking-widest leading-none">Client Hits / Views</span>
                  <div className="flex items-baseline gap-2 mt-1">
                    <span className="text-3xl font-black text-violet-600">{analytics.clientViewsCount}</span>
                    <span className="text-[10px] text-emerald-500 font-bold flex items-center gap-0.5">
                      <TrendingUp className="w-3 h-3 stroke-[3]" />
                      +12%
                    </span>
                  </div>
                </div>

                <div className="bg-white border border-slate-200/80 p-5 rounded-2xl shadow-sm flex flex-col gap-2">
                  <span className="text-[10px] text-slate-400 font-extrabold uppercase tracking-widest leading-none">Avg views per link</span>
                  <div className="flex items-baseline gap-2 mt-1">
                    <span className="text-3xl font-black text-slate-900">{analytics.averageViews}</span>
                    <span className="text-[10px] text-slate-400">devices</span>
                  </div>
                </div>

                <div className="bg-white border border-slate-200/80 p-5 rounded-2xl shadow-sm flex flex-col gap-2">
                  <span className="text-[10px] text-slate-400 font-extrabold uppercase tracking-widest leading-none">PDF Downloads</span>
                  <div className="flex items-baseline gap-2 mt-1">
                    <span className="text-3xl font-black text-rose-500">{analytics.pdfDownloadsCount}</span>
                    <span className="text-[10px] text-slate-400">prints</span>
                  </div>
                </div>
              </div>

              {/* Advanced SVG Line Chart for views over the month */}
              <div className="bg-white border border-slate-200/80 p-6 rounded-2xl shadow-sm flex flex-col gap-6">
                <div>
                  <h3 className="text-base font-extrabold text-slate-950">Client View Activity Trend</h3>
                  <p className="text-xs text-slate-400">Aggregated landing page hits across all itineraries over the past 30 days.</p>
                </div>

                <div className="w-full h-64 relative bg-slate-50/50 border border-slate-100 rounded-xl overflow-hidden p-4">
                  {/* SVG Chart */}
                  <svg className="w-full h-full" viewBox="0 0 600 200" preserveAspectRatio="none">
                    <defs>
                      <linearGradient id="viewsGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#7c3aed" stopOpacity="0.25" />
                        <stop offset="100%" stopColor="#7c3aed" stopOpacity="0.0" />
                      </linearGradient>
                    </defs>
                    
                    {/* Horizontal grid lines */}
                    <line x1="0" y1="50" x2="600" y2="50" stroke="#f1f5f9" strokeWidth="1" />
                    <line x1="0" y1="100" x2="600" y2="100" stroke="#f1f5f9" strokeWidth="1" />
                    <line x1="0" y1="150" x2="600" y2="150" stroke="#f1f5f9" strokeWidth="1" />

                    {/* Generate graph coordinate points */}
                    {(() => {
                      const data = analytics.timelineData;
                      const maxVal = Math.max(...data.map((d: any) => d.views), 1);
                      const points = data.map((d: any, i: number) => {
                        const x = (i / (data.length - 1)) * 600;
                        const y = 170 - (d.views / maxVal) * 140; // cap at 170 padding
                        return { x, y };
                      });

                      const pathD = points.map((p: any, i: number) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
                      const areaD = `${pathD} L 600 170 L 0 170 Z`;

                      return (
                        <>
                          {/* Filled Area */}
                          <path d={areaD} fill="url(#viewsGrad)" />
                          {/* Top Line */}
                          <path d={pathD} fill="none" stroke="#7c3aed" strokeWidth="3.5" strokeLinecap="round" />
                          {/* Points circles */}
                          {points.filter((_: any, idx: number) => idx % 4 === 0 || idx === data.length - 1).map((p: any, idx: number) => (
                            <circle key={idx} cx={p.x} cy={p.y} r="5" fill="#ffffff" stroke="#7c3aed" strokeWidth="3" />
                          ))}
                        </>
                      );
                    })()}
                  </svg>

                  {/* X axis endpoints labels */}
                  <div className="flex justify-between text-[9px] text-slate-400 font-bold uppercase mt-2 px-1">
                    <span>30 Days Ago</span>
                    <span>15 Days Ago</span>
                    <span>Today</span>
                  </div>
                </div>
              </div>

              {/* Bottom Row: Top Destinations & Help Tips */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-white border border-slate-200/80 p-6 rounded-2xl shadow-sm flex flex-col gap-4">
                  <h4 className="text-sm font-extrabold text-slate-950">Top Destinations Planned</h4>
                  
                  <div className="flex flex-col gap-3">
                    {analytics.topDestinations.length > 0 ? (
                      analytics.topDestinations.map((dest: any, idx: number) => {
                        const total = Math.max(...analytics.topDestinations.map((d: any) => d.count), 1);
                        const pct = (dest.count / total) * 100;
                        return (
                          <div key={idx} className="flex flex-col gap-1.5">
                            <div className="flex justify-between text-xs font-semibold">
                              <span className="text-slate-800">{dest.name}</span>
                              <span className="text-slate-500 font-bold">{dest.count} trips</span>
                            </div>
                            <div className="w-full h-2 rounded bg-slate-100 overflow-hidden">
                              <div className="h-full bg-violet-600 rounded" style={{ width: `${pct}%` }} />
                            </div>
                          </div>
                        );
                      })
                    ) : (
                      <p className="text-xs text-slate-400 italic">No destination metrics compiled yet.</p>
                    )}
                  </div>
                </div>

                <div className="bg-gradient-to-br from-slate-900 to-slate-950 text-white p-6 rounded-2xl shadow-sm flex flex-col justify-between gap-4">
                  <div className="flex flex-col gap-2">
                    <div className="inline-flex bg-violet-800/60 text-violet-300 border border-violet-500/20 text-[9px] font-extrabold px-2 py-0.5 rounded-full self-start tracking-wider uppercase">
                      PRO TIP
                    </div>
                    <h4 className="text-sm font-extrabold">Close More High-Ticket Sales</h4>
                    <p className="text-[11.5px] text-slate-400 leading-relaxed font-light">
                      Travelers view itineraries heavily on iPhones. Customize your hex brand colors and typography presets in settings to deliver an ultra-premium experience when they load the mobile link.
                    </p>
                  </div>
                  <button 
                    onClick={() => setActiveTab('branding')}
                    className="flex items-center gap-1 text-[11px] font-bold text-violet-400 hover:text-violet-300 transition-colors uppercase self-start"
                  >
                    <span>Branding settings</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

            </div>
          )}

          {/* =========================================================
              TAB B: ITINERARIES LIST
              ========================================================= */}
          {activeTab === 'itineraries' && (
            <div className="flex flex-col gap-6">
              
              {/* Search & Filter Header */}
              <div className="bg-white border border-slate-200/80 p-4 rounded-2xl shadow-sm flex flex-col sm:flex-row gap-4 items-center justify-between">
                
                {/* Search */}
                <div className="relative w-full sm:max-w-sm shrink-0">
                  <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input 
                    type="text" 
                    placeholder="Search by client, title, destination..." 
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-violet-500/10 focus:border-violet-500 bg-slate-50/50"
                  />
                </div>

                {/* Filters */}
                <div className="flex gap-2 w-full sm:w-auto justify-end">
                  {['all', 'draft', 'sent', 'accepted'].map((status) => (
                    <button 
                      key={status}
                      onClick={() => setStatusFilter(status)}
                      className={`px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase transition-all ${statusFilter === status ? 'bg-violet-600 border border-violet-500 text-white shadow-sm' : 'bg-slate-50 border border-slate-200 text-slate-600 hover:bg-slate-100'}`}
                    >
                      {status}
                    </button>
                  ))}
                </div>

              </div>

              {/* Grid List */}
              {filteredItineraries.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {filteredItineraries.map((it) => {
                    const statusColors = it.status === 'accepted' ? 'bg-emerald-100 text-emerald-800' : it.status === 'sent' ? 'bg-indigo-100 text-indigo-800' : 'bg-slate-100 text-slate-800';
                    const coverPhotos: Record<string, string> = {
                      bali: 'https://images.unsplash.com/photo-1537996194471-e657df975ab4?q=80&w=400',
                      kyoto: 'https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?q=80&w=400',
                      paris: 'https://images.unsplash.com/photo-1502602898657-3e91760cbb34?q=80&w=400'
                    };
                    const cover = coverPhotos[it.destination.toLowerCase()] || 'https://images.unsplash.com/photo-1488646953014-85cb44e25828?q=80&w=400';

                    return (
                      <div key={it.id} className="bg-white border border-slate-200/80 rounded-2xl overflow-hidden shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow group">
                        
                        {/* Cover image & Title */}
                        <div>
                          <div className="w-full h-32 bg-cover bg-center relative" style={{ backgroundImage: `url('${cover}')` }}>
                            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-slate-950/20 to-transparent" />
                            <div className="absolute top-4 right-4">
                              <span className={`text-[9px] uppercase font-black px-2.5 py-1 rounded-full tracking-wider ${statusColors}`}>
                                {it.status}
                              </span>
                            </div>
                            
                            <div className="absolute bottom-3 left-4 text-white">
                              <span className="text-[9px] uppercase tracking-wider text-slate-300 font-bold">{it.destination}</span>
                              <h4 className="font-extrabold text-sm text-white drop-shadow-sm line-clamp-1">{it.title}</h4>
                            </div>
                          </div>

                          {/* Client Detail */}
                          <div className="p-4 flex flex-col gap-2">
                            <div className="flex justify-between items-center text-xs font-semibold text-slate-500">
                              <span className="flex items-center gap-1">
                                <User className="w-3.5 h-3.5" />
                                {it.clientName || 'No Client Set'}
                              </span>
                              <span className="flex items-center gap-1">
                                <Calendar className="w-3.5 h-3.5" />
                                {it.startDate.split('-')[1]}/{it.startDate.split('-')[2]} - {it.endDate.split('-')[1]}/{it.endDate.split('-')[2]}
                              </span>
                            </div>
                            <p className="text-[10px] text-slate-400 mt-2 font-mono">
                              Last updated: {new Date(it.updatedAt).toLocaleDateString()}
                            </p>
                          </div>
                        </div>

                        {/* Interactive Buttons footer */}
                        <div className="px-4 py-3 bg-slate-50 border-t border-slate-100 flex items-center justify-between gap-2">
                          <button 
                            onClick={() => router.push(`/studio/${it.id}`)}
                            className="bg-slate-900 hover:bg-slate-800 text-white text-[10px] font-extrabold px-3 py-1.5 rounded-lg uppercase tracking-wider transition-all"
                          >
                            Edit Studio
                          </button>

                          <div className="flex gap-1">
                            {/* Copy Link */}
                            <button 
                              onClick={() => handleCopyLink(it.slug)}
                              title="Copy Public Link"
                              className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-500 hover:text-slate-800 transition-colors relative"
                            >
                              {copiedSlug === it.slug ? (
                                <CopyCheck className="w-3.5 h-3.5 text-emerald-500" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                            </button>

                            {/* View link directly */}
                            <Link 
                              href={`/t/${it.slug}`}
                              target="_blank"
                              title="Preview Web Client View"
                              className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-500 hover:text-slate-800 transition-colors"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </Link>

                            {/* Duplicate */}
                            <button 
                              onClick={() => handleDuplicateItinerary(it.id)}
                              title="Duplicate Itinerary"
                              className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-500 hover:text-slate-800 transition-colors"
                            >
                              <Sparkles className="w-3.5 h-3.5" />
                            </button>

                            {/* Delete */}
                            <button 
                              onClick={() => handleDeleteItinerary(it.id)}
                              title="Delete Itinerary"
                              className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-rose-500 hover:bg-rose-50 transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="bg-white border border-slate-200/80 rounded-2xl p-16 text-center shadow-sm flex flex-col items-center gap-4">
                  <FolderOpen className="w-12 h-12 text-slate-300" />
                  <h4 className="font-bold text-slate-800 text-base">No itineraries found</h4>
                  <p className="text-xs text-slate-500 max-w-sm leading-relaxed">
                    We couldn\'t find any itineraries matching your active filters. Click the button below to start creating your first beautiful itinerary.
                  </p>
                  <button 
                    onClick={() => setIsCreateModalOpen(true)}
                    className="bg-slate-900 text-white font-bold text-xs px-4 py-2.5 rounded-xl uppercase tracking-wider"
                  >
                    Create First Itinerary
                  </button>
                </div>
              )}

            </div>
          )}

          {/* =========================================================
              TAB C: SAVED ASSETS LIBRARY
              ========================================================= */}
          {activeTab === 'library' && (
            <div className="bg-white border border-slate-200/80 p-6 rounded-2xl shadow-sm flex flex-col gap-6">
              <div>
                <h3 className="text-base font-extrabold text-slate-950">My Asset Library</h3>
                <p className="text-xs text-slate-400">Save custom hotel definitions, activity blocks, and supplier snippets to drag-and-drop into proposals instantly.</p>
              </div>

              {/* Sub-tabs */}
              <div className="flex gap-2 border-b border-slate-100 pb-3 font-bold text-[10px] text-slate-400 uppercase">
                {['hotel', 'activity', 'snippet'].map((type) => (
                  <button 
                    key={type}
                    onClick={() => setLibType(type as any)}
                    className={`pb-2 border-b-2 px-3 transition-colors ${libType === type ? 'text-violet-600 border-violet-500' : 'border-transparent hover:text-slate-700'}`}
                  >
                    {type}s
                  </button>
                ))}
              </div>

              {/* Assets List Grid */}
              {libAssets.filter(a => a.type === libType).length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {libAssets.filter(a => a.type === libType).map((asset) => (
                    <div key={asset.id} className="border border-slate-100 rounded-xl p-3 flex gap-3 items-start justify-between bg-slate-50/50 hover:bg-slate-50 transition-colors">
                      <div className="flex gap-3">
                        {asset.imageUrl && (
                          <div className="w-16 h-16 rounded-lg bg-cover bg-center shrink-0 border border-slate-200" style={{ backgroundImage: `url('${asset.imageUrl}')` }} />
                        )}
                        <div>
                          <span className="text-[8px] font-black uppercase text-violet-600 bg-violet-50 border border-violet-200/50 px-1.5 py-0.5 rounded">
                            {asset.type}
                          </span>
                          <h4 className="font-extrabold text-xs text-slate-900 mt-1">{asset.title}</h4>
                          <p className="text-[10px] text-slate-400 line-clamp-2 leading-relaxed mt-0.5">{asset.description}</p>
                          <span className="text-[10px] font-bold text-slate-500 block mt-1">📍 {asset.locationName}</span>
                        </div>
                      </div>
                      
                      <button 
                        onClick={async () => {
                          await db.deleteAssetFromLibrary(asset.id);
                          const assets = await db.getAgentAssets(currentAgent.id);
                          setLibAssets(assets);
                        }}
                        className="p-1.5 hover:bg-rose-50 text-slate-400 hover:text-rose-500 rounded-lg transition-colors shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12 border border-dashed border-slate-200 rounded-xl flex flex-col items-center gap-2">
                  <FolderHeart className="w-10 h-10 text-slate-300" />
                  <p className="text-xs text-slate-500 italic">No saved {libType}s in your library yet.</p>
                  <p className="text-[10px] text-slate-400 max-w-xs">You can click &quot;Save to Library&quot; on any item card inside the Itinerary Studio Editor to reuse it later.</p>
                </div>
              )}

            </div>
          )}

          {/* =========================================================
              TAB D: AGENCY BRAND SETTINGS
              ========================================================= */}
          {activeTab === 'branding' && brandForm && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              
              {/* Controls Form */}
              <form onSubmit={handleSaveBranding} className="lg:col-span-7 bg-white border border-slate-200/80 p-6 rounded-2xl shadow-sm flex flex-col gap-6">
                <div>
                  <h3 className="text-base font-extrabold text-slate-950">Agency Branding & Details</h3>
                  <p className="text-xs text-slate-400">Configure signature colors and fonts. These styles apply dynamically to client share screens and PDFs.</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] text-slate-400 font-extrabold uppercase tracking-wide">Advisor Name</label>
                    <input 
                      type="text" 
                      required
                      value={brandForm.name}
                      onChange={(e) => setBrandForm({...brandForm, name: e.target.value})}
                      className="px-4 py-2 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-violet-500/10"
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] text-slate-400 font-extrabold uppercase tracking-wide">Agency Name</label>
                    <input 
                      type="text" 
                      required
                      value={brandForm.agencyName}
                      onChange={(e) => setBrandForm({...brandForm, agencyName: e.target.value})}
                      className="px-4 py-2 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-violet-500/10"
                    />
                  </div>
                </div>

                {/* Brand Colors */}
                <div className="flex flex-col gap-3">
                  <label className="text-[10px] text-slate-400 font-extrabold uppercase tracking-wide flex items-center gap-1">
                    <Palette className="w-3.5 h-3.5 text-violet-500" />
                    <span>Brand signature Color Palette</span>
                  </label>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div className="flex flex-col gap-1.5">
                      <span className="text-[9px] text-slate-400 font-bold uppercase">Primary Theme (Hex)</span>
                      <div className="flex gap-2">
                        <input 
                          type="color" 
                          value={brandForm.primaryColor}
                          onChange={(e) => setBrandForm({...brandForm, primaryColor: e.target.value})}
                          className="w-10 h-9 p-0.5 rounded-lg border border-slate-200 cursor-pointer"
                        />
                        <input 
                          type="text" 
                          value={brandForm.primaryColor}
                          onChange={(e) => setBrandForm({...brandForm, primaryColor: e.target.value})}
                          className="flex-grow px-3 py-1.5 border border-slate-200 rounded-lg text-xs"
                        />
                      </div>
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <span className="text-[9px] text-slate-400 font-bold uppercase">Accent Accent (Hex)</span>
                      <div className="flex gap-2">
                        <input 
                          type="color" 
                          value={brandForm.secondaryColor}
                          onChange={(e) => setBrandForm({...brandForm, secondaryColor: e.target.value})}
                          className="w-10 h-9 p-0.5 rounded-lg border border-slate-200 cursor-pointer"
                        />
                        <input 
                          type="text" 
                          value={brandForm.secondaryColor}
                          onChange={(e) => setBrandForm({...brandForm, secondaryColor: e.target.value})}
                          className="flex-grow px-3 py-1.5 border border-slate-200 rounded-lg text-xs"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Typography and Currency */}
                <div className="grid grid-cols-2 gap-4">
                  
                  {/* Fonts */}
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] text-slate-400 font-extrabold uppercase tracking-wide flex items-center gap-1">
                      <Type className="w-3.5 h-3.5 text-violet-500" />
                      <span>Typography Preset</span>
                    </label>
                    <select
                      value={brandForm.fontPreset}
                      onChange={(e) => setBrandForm({...brandForm, fontPreset: e.target.value as any})}
                      className="px-4 py-2 border border-slate-200 rounded-xl text-xs bg-white"
                    >
                      <option value="modern">Modern Sans (Inter)</option>
                      <option value="elegant">Elegant Serif (Playfair Display)</option>
                      <option value="geometric">Geometric Bold (Outfit)</option>
                    </select>
                  </div>

                  {/* Currency */}
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] text-slate-400 font-extrabold uppercase tracking-wide flex items-center gap-1">
                      <Coins className="w-3.5 h-3.5 text-violet-500" />
                      <span>Home Currency</span>
                    </label>
                    <select
                      value={brandForm.currency}
                      onChange={(e) => setBrandForm({...brandForm, currency: e.target.value})}
                      className="px-4 py-2 border border-slate-200 rounded-xl text-xs bg-white"
                    >
                      <option value="USD">USD ($)</option>
                      <option value="EUR">EUR (€)</option>
                      <option value="GBP">GBP (£)</option>
                      <option value="AUD">AUD (A$)</option>
                      <option value="INR">INR (₹)</option>
                    </select>
                  </div>

                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] text-slate-400 font-extrabold uppercase tracking-wide">Contact Phone</label>
                    <input 
                      type="text" 
                      value={brandForm.contactPhone || ''}
                      onChange={(e) => setBrandForm({...brandForm, contactPhone: e.target.value})}
                      className="px-4 py-2 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-violet-500/10"
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] text-slate-400 font-extrabold uppercase tracking-wide">Contact Email</label>
                    <input 
                      type="email" 
                      value={brandForm.contactEmail || ''}
                      onChange={(e) => setBrandForm({...brandForm, contactEmail: e.target.value})}
                      className="px-4 py-2 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-violet-500/10"
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] text-slate-400 font-extrabold uppercase tracking-wide">Disclaimer / Footer text</label>
                  <textarea 
                    rows={2}
                    value={brandForm.footerText || ''}
                    onChange={(e) => setBrandForm({...brandForm, footerText: e.target.value})}
                    className="px-4 py-2 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-violet-500/10 font-sans"
                  />
                </div>

                <button 
                  type="submit"
                  className="bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs py-3 px-4 rounded-xl uppercase tracking-wider shadow active:scale-98 transition-all"
                >
                  Save branding settings
                </button>
              </form>

              {/* Real-time Dynamic Mockup Client Card (PM Wow Factor) */}
              <div className="lg:col-span-5 flex flex-col gap-3">
                <span className="text-[10px] text-slate-400 font-extrabold uppercase tracking-wide">Client Portal Real-Time Mockup</span>
                
                <div 
                  className={`bg-white border border-slate-200/80 rounded-2xl p-5 shadow-lg flex flex-col gap-4 relative overflow-hidden transition-all`}
                  style={{
                    fontFamily: brandForm.fontPreset === 'elegant' ? 'var(--font-elegant-body)' : brandForm.fontPreset === 'geometric' ? 'var(--font-geometric)' : 'var(--font-modern)'
                  }}
                >
                  <div className="w-full h-24 bg-cover bg-center rounded-xl relative" style={{ backgroundImage: `url('https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?q=80&w=400')` }}>
                    <div className="absolute inset-0 bg-slate-950/40" />
                    <div className="absolute bottom-3 left-4 text-white">
                      <span className="text-[8px] uppercase tracking-widest text-slate-300 font-bold">JAPAN</span>
                      <h4 className="text-xs font-bold leading-tight text-white" style={{ fontFamily: brandForm.fontPreset === 'elegant' ? 'var(--font-elegant-heading)' : 'inherit' }}>Autumn Kyoto Magic</h4>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
                    <div className="w-6 h-6 rounded-md flex items-center justify-center text-white text-[9px] font-black" style={{ backgroundColor: brandForm.primaryColor }}>J</div>
                    <div>
                      <h5 className="text-[10px] font-extrabold text-slate-800 leading-none">{brandForm.agencyName}</h5>
                      <span className="text-[8px] text-slate-400">Curated by {brandForm.name}</span>
                    </div>
                  </div>

                  <div className="flex flex-col gap-2">
                    <span 
                      className="text-[9px] uppercase font-bold tracking-widest self-start px-2 py-0.5 rounded"
                      style={{ 
                        color: brandForm.primaryColor,
                        backgroundColor: `${brandForm.primaryColor}15`
                      }}
                    >
                      Day 1 Highlight
                    </span>

                    <h5 className="text-xs font-bold text-slate-900 leading-tight">Private Platform Pick-Up</h5>
                    <p className="text-[9.5px] text-slate-500 leading-relaxed font-light">Chauffeur platform transfer in luxury Toyota Alphard.</p>
                  </div>

                  <div className="flex items-center justify-between border-t border-slate-100 pt-3 mt-1">
                    <span className="text-[9px] font-extrabold" style={{ color: brandForm.secondaryColor }}>
                      {brandForm.currency === 'USD' ? '$' : brandForm.currency === 'EUR' ? '€' : brandForm.currency === 'GBP' ? '£' : ''}180 total
                    </span>
                    <button 
                      type="button" 
                      className="text-[8px] font-bold text-white px-2.5 py-1 rounded"
                      style={{ backgroundColor: brandForm.primaryColor }}
                    >
                      Contact
                    </button>
                  </div>
                </div>
              </div>

            </div>
          )}

        </section>
      </main>

      {/* =========================================================
          3. DIALOG A: ONBOARDING STEP WIZARD
          ========================================================= */}
      {isOnboardingOpen && (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm z-50 flex items-center justify-center p-6 no-print">
          <div className="bg-white border border-slate-200 rounded-3xl p-8 max-w-md w-full shadow-2xl flex flex-col gap-6">
            
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-violet-600 to-rose-500 flex items-center justify-center">
                  <span className="text-white font-extrabold text-sm">J</span>
                </div>
                <span className="text-lg font-black text-slate-900">jaarny onboarding</span>
              </div>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest bg-slate-100 px-2 py-0.5 rounded">
                Step {onboardingStep} of 2
              </span>
            </div>

            {onboardingStep === 1 ? (
              <div className="flex flex-col gap-4">
                <div>
                  <h3 className="text-base font-extrabold text-slate-950">Let\'s configure your Agency</h3>
                  <p className="text-xs text-slate-400">Introduce your boutique agency to start building custom proposal layouts.</p>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] text-slate-400 font-extrabold uppercase">Advisor Display Name</label>
                  <input 
                    type="text" 
                    placeholder="Sarah Jenkins"
                    value={onboardForm.name}
                    onChange={(e) => setOnboardForm({...onboardForm, name: e.target.value})}
                    className="px-4 py-2.5 border border-slate-200 rounded-xl text-xs"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] text-slate-400 font-extrabold uppercase">Agency Name</label>
                  <input 
                    type="text" 
                    placeholder="Boutique Paths Travel"
                    value={onboardForm.agencyName}
                    onChange={(e) => setOnboardForm({...onboardForm, agencyName: e.target.value})}
                    className="px-4 py-2.5 border border-slate-200 rounded-xl text-xs"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] text-slate-400 font-extrabold uppercase">Professional Email</label>
                  <input 
                    type="email" 
                    placeholder="sarah@boutiquepaths.com"
                    value={onboardForm.contactEmail}
                    onChange={(e) => setOnboardForm({...onboardForm, contactEmail: e.target.value})}
                    className="px-4 py-2.5 border border-slate-200 rounded-xl text-xs"
                  />
                </div>

                <button 
                  onClick={() => setOnboardingStep(2)}
                  disabled={!onboardForm.name || !onboardForm.agencyName}
                  className="bg-slate-900 disabled:opacity-50 text-white font-bold text-xs py-3 px-4 rounded-xl uppercase tracking-wider flex items-center justify-center gap-1 mt-2 active:scale-98 transition-all"
                >
                  <span>Continue</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="flex flex-col gap-4">
                <div>
                  <h3 className="text-base font-extrabold text-slate-950">Aesthetic Settings</h3>
                  <p className="text-xs text-slate-400">Establish dynamic color parameters and default travel details.</p>
                </div>

                <div className="flex gap-4">
                  <div className="flex-grow flex flex-col gap-1.5">
                    <label className="text-[10px] text-slate-400 font-extrabold uppercase">Theme Palette Color</label>
                    <div className="flex gap-2">
                      <input 
                        type="color" 
                        value={onboardForm.primaryColor}
                        onChange={(e) => setOnboardForm({...onboardForm, primaryColor: e.target.value})}
                        className="w-10 h-9 p-0.5 rounded-lg border border-slate-200 cursor-pointer"
                      />
                      <input 
                        type="text" 
                        value={onboardForm.primaryColor}
                        className="w-full px-2 py-1.5 border border-slate-200 rounded-lg text-xs font-mono"
                        readOnly
                      />
                    </div>
                  </div>

                  <div className="flex-grow flex flex-col gap-1.5">
                    <label className="text-[10px] text-slate-400 font-extrabold uppercase">Font family preset</label>
                    <select
                      value={onboardForm.fontPreset}
                      onChange={(e) => setOnboardForm({...onboardForm, fontPreset: e.target.value as any})}
                      className="px-2 py-2 border border-slate-200 rounded-xl text-xs bg-white"
                    >
                      <option value="modern">Modern Sans</option>
                      <option value="elegant">Elegant Serif</option>
                      <option value="geometric">Geometric Bold</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] text-slate-400 font-extrabold uppercase">Home Currency</label>
                    <select
                      value={onboardForm.currency}
                      onChange={(e) => setOnboardForm({...onboardForm, currency: e.target.value})}
                      className="px-4 py-2.5 border border-slate-200 rounded-xl text-xs bg-white"
                    >
                      <option value="USD">USD ($)</option>
                      <option value="EUR">EUR (€)</option>
                      <option value="GBP">GBP (£)</option>
                      <option value="AUD">AUD (A$)</option>
                    </select>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] text-slate-400 font-extrabold uppercase">Agency Phone</label>
                    <input 
                      type="text" 
                      placeholder="+1 (555) 432-8765"
                      value={onboardForm.contactPhone}
                      onChange={(e) => setOnboardForm({...onboardForm, contactPhone: e.target.value})}
                      className="px-4 py-2.5 border border-slate-200 rounded-xl text-xs"
                    />
                  </div>
                </div>

                <div className="flex gap-2 mt-4">
                  <button 
                    onClick={() => setOnboardingStep(1)}
                    className="w-1/3 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs py-3 px-4 rounded-xl uppercase tracking-wider"
                  >
                    Back
                  </button>
                  <button 
                    onClick={handleOnboardingSubmit}
                    className="w-2/3 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs py-3 px-4 rounded-xl uppercase tracking-wider flex items-center justify-center gap-1 active:scale-98 transition-all"
                  >
                    <span>Launch Studio</span>
                    <Check className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* =========================================================
          4. DIALOG B: CREATE ITINERARY MODAL (AI CO-PILOT INTEGRATED)
          ========================================================= */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 bg-slate-950/75 backdrop-blur-md z-50 flex items-center justify-center p-4 sm:p-6 no-print overflow-y-auto">
          <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 max-w-2xl w-full shadow-2xl flex flex-col gap-6 my-8">
            
            {/* Header & Steps Nav */}
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-[#ff4d8b] animate-pulse" />
                  <h3 className="text-base font-black text-slate-950">New Travel Proposal Creator</h3>
                </div>
                <button 
                  onClick={() => {
                    setIsCreateModalOpen(false);
                    setWizardStep(1);
                    setTrialLimitError(false);
                  }} 
                  className="text-slate-400 hover:text-slate-700 font-black text-sm p-1.5 hover:bg-slate-100 rounded-full transition-colors"
                >
                  ✕
                </button>
              </div>

              {/* Progress Indicator */}
              <div className="grid grid-cols-4 gap-2 mt-2">
                {[
                  { step: 1, label: "Destination" },
                  { step: 2, label: "Client Info" },
                  { step: 3, label: "Trip Style" },
                  { step: 4, label: "AI Co-Pilot" }
                ].map((s) => (
                  <div key={s.step} className="flex flex-col gap-1.5">
                    <div className={`h-1.5 rounded-full transition-all duration-300 ${wizardStep >= s.step ? 'bg-[#ff4d8b]' : 'bg-slate-100'}`} />
                    <span className={`text-[9px] font-extrabold uppercase tracking-wider text-center ${wizardStep === s.step ? 'text-[#ff4d8b]' : 'text-slate-400'}`}>
                      {s.label}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {trialLimitError ? (
              <div className="border-2 border-dashed border-amber-300 bg-amber-50/50 p-6 rounded-2xl flex flex-col gap-4 items-center text-center">
                <AlertTriangle className="w-10 h-10 text-amber-500" />
                <h4 className="font-extrabold text-amber-900 text-sm">Jaarny Trial Limit Reached</h4>
                <p className="text-xs text-amber-700 leading-relaxed max-w-sm">
                  Free trials are strictly restricted to <strong>1 itinerary proposal</strong> to experience the AI and client sharing portals. Subscribe to our Pro Plan to unlock infinite itineraries, AI parsing, and bespoke domain sharing.
                </p>
                <div className="flex gap-2 w-full mt-2">
                  <button 
                    onClick={() => {
                      setIsCreateModalOpen(false);
                      setWizardStep(1);
                      setTrialLimitError(false);
                    }}
                    className="w-1/2 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-[10px] py-2.5 rounded-xl uppercase tracking-wider"
                  >
                    Back to dashboard
                  </button>
                  <button 
                    onClick={() => {
                      alert('Upgraded! Stripe payment portal hook simulated.');
                      db.updateAgentPlan(currentAgent.id, 'pro_monthly').then(setCurrentAgent);
                      setTrialLimitError(false);
                    }}
                    className="w-1/2 bg-gradient-to-r from-violet-600 to-rose-500 hover:opacity-95 text-white font-bold text-[10px] py-2.5 rounded-xl uppercase tracking-wider shadow-md shadow-violet-600/10"
                  >
                    Upgrade to Pro ($499)
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex-grow flex flex-col gap-4">
                
                {/* =========================================================
                    STEP 1: PREMIUM DESTINATION CARD CAROUSEL
                    ========================================================= */}
                {wizardStep === 1 && (
                  <div className="flex flex-col gap-4">
                    <div>
                      <h4 className="text-sm font-extrabold text-slate-900">Select Travel Destination</h4>
                      <p className="text-xs text-slate-400">Where are your premium high-net-worth clients heading? Select to lock catalog seeds.</p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-h-[300px] overflow-y-auto pr-1">
                      {[
                        {
                          name: "Rajasthan",
                          country: "India",
                          rating: "5.0 ★",
                          tags: ["Floating Palaces", "Lake Cruises", "Heritage"],
                          cover: "https://images.unsplash.com/photo-1599661046289-e31897846e41?q=80&w=300",
                          color: "from-amber-500 to-rose-500"
                        },
                        {
                          name: "Kyoto",
                          country: "Japan",
                          rating: "4.9 ★",
                          tags: ["Zen Gardens", "Tea Sommelier", "Kaiseki"],
                          cover: "https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?q=80&w=300",
                          color: "from-red-500 to-amber-500"
                        },
                        {
                          name: "Bali",
                          country: "Indonesia",
                          rating: "4.8 ★",
                          tags: ["Spiritual Temples", "Overwater Pools", "Jungle"],
                          cover: "https://images.unsplash.com/photo-1537996194471-e657df975ab4?q=80&w=300",
                          color: "from-teal-500 to-emerald-500"
                        },
                        {
                          name: "Paris",
                          country: "France",
                          rating: "4.9 ★",
                          tags: ["Haute Couture", "Louvre Private", "Seine Yacht"],
                          cover: "https://images.unsplash.com/photo-1502602898657-3e91760cbb34?q=80&w=300",
                          color: "from-blue-500 to-indigo-500"
                        }
                      ].map((dest) => (
                        <div 
                          key={dest.name}
                          onClick={() => {
                            setNewTrip({
                              ...newTrip, 
                              destination: dest.name,
                              title: `${tripStyle === 'luxury' ? 'Ultra-Luxury' : tripStyle === 'adventure' ? 'Active Expedition in' : 'Exclusive'} ${dest.name} Discovery`
                            });
                            setWizardStep(2);
                          }}
                          className={`group relative h-28 rounded-2xl overflow-hidden cursor-pointer border-2 transition-all hover:scale-[1.01] hover:shadow-md ${newTrip.destination === dest.name ? 'border-[#ff4d8b]' : 'border-slate-200'}`}
                        >
                          <div className="absolute inset-0 bg-cover bg-center transition-transform group-hover:scale-105" style={{ backgroundImage: `url('${dest.cover}')` }} />
                          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/30 to-transparent" />
                          
                          <div className="absolute top-2.5 right-3 bg-white/20 backdrop-blur-md border border-white/20 rounded px-2 py-0.5 text-[8.5px] font-black text-white uppercase tracking-wider">
                            {dest.rating}
                          </div>

                          <div className="absolute bottom-2.5 left-3 text-white">
                            <span className="text-[7.5px] uppercase tracking-widest text-slate-300 font-bold">{dest.country}</span>
                            <h5 className="font-extrabold text-sm text-white">{dest.name}</h5>
                            <div className="flex gap-1.5 mt-1">
                              {dest.tags.slice(0, 2).map((t, i) => (
                                <span key={i} className="text-[7px] font-bold text-white/80 bg-white/10 px-1.5 py-0.5 rounded uppercase tracking-wider">{t}</span>
                              ))}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>

                    <button 
                      onClick={() => setWizardStep(2)}
                      className="mt-2 w-full bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs py-3 rounded-xl uppercase tracking-wider active:scale-98 transition-all flex items-center justify-center gap-1"
                    >
                      <span>Continue to Client Profile</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                )}

                {/* =========================================================
                    STEP 2: CLIENT PROFILE & TRAVEL WINDOW DATES
                    ========================================================= */}
                {wizardStep === 2 && (
                  <div className="flex flex-col gap-4">
                    <div>
                      <h4 className="text-sm font-extrabold text-slate-900">Client Profile & Dates</h4>
                      <p className="text-xs text-slate-400">Establish traveler coordinates, display headers, and proposed timelines.</p>
                    </div>

                    <div className="flex flex-col gap-4">
                      <div className="flex flex-col gap-1.5">
                        <label className="text-[10px] text-slate-400 font-extrabold uppercase">Trip Proposal Title</label>
                        <input 
                          type="text" 
                          required
                          placeholder="e.g. Imperial Heritage and Floating Palaces of Rajasthan"
                          value={newTrip.title}
                          onChange={(e) => setNewTrip({...newTrip, title: e.target.value})}
                          className="px-4 py-2.5 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-[#ff4d8b]/15 outline-none focus:border-[#ff4d8b]"
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="flex flex-col gap-1.5">
                          <label className="text-[10px] text-slate-400 font-extrabold uppercase">Client Full Name</label>
                          <input 
                            type="text" 
                            placeholder="Robert Henderson"
                            value={newTrip.clientName}
                            onChange={(e) => setNewTrip({...newTrip, clientName: e.target.value})}
                            className="px-4 py-2.5 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-[#ff4d8b]/15 outline-none"
                          />
                        </div>

                        <div className="flex flex-col gap-1.5">
                          <label className="text-[10px] text-slate-400 font-extrabold uppercase">Client Contact Email</label>
                          <input 
                            type="email" 
                            placeholder="robert@hendersonholdings.com"
                            value={newTrip.clientEmail}
                            onChange={(e) => setNewTrip({...newTrip, clientEmail: e.target.value})}
                            className="px-4 py-2.5 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-[#ff4d8b]/15 outline-none"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div className="flex flex-col gap-1.5">
                          <label className="text-[10px] text-slate-400 font-extrabold uppercase">Trip Start Date</label>
                          <input 
                            type="date" 
                            required
                            value={newTrip.startDate}
                            onChange={(e) => setNewTrip({...newTrip, startDate: e.target.value})}
                            className="px-4 py-2.5 border border-slate-200 rounded-xl text-xs focus:ring-2"
                          />
                        </div>

                        <div className="flex flex-col gap-1.5">
                          <label className="text-[10px] text-slate-400 font-extrabold uppercase">Trip End Date</label>
                          <input 
                            type="date" 
                            required
                            value={newTrip.endDate}
                            onChange={(e) => setNewTrip({...newTrip, endDate: e.target.value})}
                            className="px-4 py-2.5 border border-slate-200 rounded-xl text-xs focus:ring-2"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="flex gap-3 mt-4">
                      <button 
                        onClick={() => setWizardStep(1)}
                        className="w-1/3 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs py-3 rounded-xl uppercase tracking-wider"
                      >
                        Back
                      </button>
                      <button 
                        onClick={() => {
                          if (!newTrip.title) {
                            alert('Please provide a Trip Title to proceed.');
                            return;
                          }
                          setWizardStep(3);
                        }}
                        className="w-2/3 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs py-3 rounded-xl uppercase tracking-wider flex items-center justify-center gap-1"
                      >
                        <span>Select Trip Style</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                )}

                {/* =========================================================
                    STEP 3: BOUTIQUE TRIP STYLE SELECTOR
                    ========================================================= */}
                {wizardStep === 3 && (
                  <div className="flex flex-col gap-4">
                    <div>
                      <h4 className="text-sm font-extrabold text-slate-900">Choose Proposal Trip Style</h4>
                      <p className="text-xs text-slate-400">Sets default AI prompts and aesthetic layouts matching traveler vibes.</p>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      {[
                        {
                          id: "luxury",
                          title: "Ultra-Luxury",
                          desc: "Aman-level sanctuaries, private helicopters, custom butlers.",
                          accent: "border-rose-400 bg-rose-50/20 text-[#ff4d8b]"
                        },
                        {
                          id: "adventure",
                          title: "Active Expedition",
                          desc: "Jungle river rafting, volcanic jeep treks, photo walks.",
                          accent: "border-teal-400 bg-teal-50/20 text-teal-600"
                        },
                        {
                          id: "culinary",
                          title: "Culinary Heritage",
                          desc: "Kaiseki tasting menus, royal Rijsttafel banquets, food tours.",
                          accent: "border-amber-400 bg-amber-50/20 text-amber-600"
                        },
                        {
                          id: "wellness",
                          title: "Wellness & Spa",
                          desc: "Couple massage retreats, holy spring purifications, yoga.",
                          accent: "border-indigo-400 bg-indigo-50/20 text-indigo-600"
                        }
                      ].map((style) => (
                        <div 
                          key={style.id}
                          onClick={() => {
                            setTripStyle(style.id);
                            setNewTrip({
                              ...newTrip,
                              title: `${style.title} Discovery in ${newTrip.destination}`
                            });
                          }}
                          className={`border-2 rounded-2xl p-4 cursor-pointer flex flex-col gap-2 transition-all hover:scale-[1.01] hover:shadow-sm ${tripStyle === style.id ? style.accent : 'border-slate-100 bg-slate-50/40'}`}
                        >
                          <span className="text-xs font-black uppercase tracking-wider">{style.title}</span>
                          <p className="text-[10px] text-slate-500 leading-normal">{style.desc}</p>
                        </div>
                      ))}
                    </div>

                    <div className="flex gap-3 mt-4">
                      <button 
                        onClick={() => setWizardStep(2)}
                        className="w-1/3 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs py-3 rounded-xl uppercase tracking-wider"
                      >
                        Back
                      </button>
                      <button 
                        onClick={() => setWizardStep(4)}
                        className="w-2/3 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs py-3 rounded-xl uppercase tracking-wider flex items-center justify-center gap-1"
                      >
                        <span>Continue to AI Co-Pilot</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                )}

                {/* =========================================================
                    STEP 4: AI CO-PILOT SUPPLIER BRIEF & ONE-CLICK TEMPLATES
                    ========================================================= */}
                {wizardStep === 4 && (
                  <div className="flex flex-col gap-4">
                    <div>
                      <h4 className="text-sm font-extrabold text-[#ff4d8b] flex items-center gap-1">
                        <Sparkles className="w-4 h-4 animate-spin text-[#ffb084]" />
                        <span>AI Co-Pilot Supplier Brief Parser</span>
                      </h4>
                      <p className="text-xs text-slate-400">Paste unformatted emails, WhatsApp supplier texts, or load one-click luxury templates below.</p>
                    </div>

                    <div className="flex flex-col gap-3">
                      {/* One-click prompt template loader */}
                      <div className="flex flex-col gap-2">
                        <span className="text-[9px] text-slate-400 font-extrabold uppercase tracking-wide">One-Click Luxury Brief Templates:</span>
                        <div className="flex flex-wrap gap-2">
                          {newTrip.destination === 'Rajasthan' && (
                            <button
                              type="button"
                              onClick={() => setNewTrip({
                                ...newTrip,
                                brief: "Settle client at Taj Lake Palace Udaipur in a Palace Suite. Book private sunset cruise on Lake Pichola Day 1. Day 2: Private Kathak classical dance recital inside the palace Durbar Hall. Day 3: Classic vintage car countryside drive."
                              })}
                              className="text-[9.5px] font-bold text-rose-600 bg-rose-50 hover:bg-rose-100 border border-rose-200 px-3 py-1.5 rounded-lg transition-colors"
                            >
                              ✨ Load $15k Rajasthan Heritage Palace Brief
                            </button>
                          )}
                          {newTrip.destination === 'Kyoto' && (
                            <button
                              type="button"
                              onClick={() => setNewTrip({
                                ...newTrip,
                                brief: "Accommodate at Aman Kyoto garden pavilion. Private platform chauffeur pickup. Day 2: Early morning bamboo grove photography walk. Private Golden Pavilion tour. Dine with Michelin-starred kaiseki multi-course at Gion Karyo."
                              })}
                              className="text-[9.5px] font-bold text-rose-600 bg-rose-50 hover:bg-rose-100 border border-rose-200 px-3 py-1.5 rounded-lg transition-colors"
                            >
                              ✨ Load Aman Kyoto Zen Sanctuary Brief
                            </button>
                          )}
                          {newTrip.destination === 'Bali' && (
                            <button
                              type="button"
                              onClick={() => setNewTrip({
                                ...newTrip,
                                brief: "Mandapa Ritz-Carlton Reserve pool villa check-in. Couples spa flower bath rejuvenation. Day 2: Tirta Empul holy spring water blessing and royal Rijsttafel lunch."
                              })}
                              className="text-[9.5px] font-bold text-rose-600 bg-rose-50 hover:bg-rose-100 border border-rose-200 px-3 py-1.5 rounded-lg transition-colors"
                            >
                              ✨ Load Ubud Jungle Pool Villa & Wellness Brief
                            </button>
                          )}
                          {newTrip.destination === 'Paris' && (
                            <button
                              type="button"
                              onClick={() => setNewTrip({
                                ...newTrip,
                                brief: "Check-in at Hotel Plaza Athenee Avenue Montaigne. Private evening champagne cruise on River Seine. Day 2: Private art historian guided Louvre tour, lunch at Le Marais."
                              })}
                              className="text-[9.5px] font-bold text-rose-600 bg-rose-50 hover:bg-rose-100 border border-rose-200 px-3 py-1.5 rounded-lg transition-colors"
                            >
                              ✨ Load Avenue Montaigne & Louvre Art Brief
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setNewTrip({
                              ...newTrip,
                              brief: "Book first class flight on Day 1. Settle in luxury garden hotel. Book high-end gourmet dining at local hotspot. Day 2: Private guided sightseeing of iconic landmarks."
                            })}
                            className="text-[9.5px] font-bold text-slate-600 bg-slate-50 hover:bg-slate-100 border border-slate-200 px-3 py-1.5 rounded-lg transition-colors"
                          >
                            ⚙ Load Generic 5-Star Travel Brief
                          </button>
                        </div>
                      </div>

                      {/* Brief text box */}
                      <div className="flex flex-col gap-1.5">
                        <textarea 
                          rows={4}
                          placeholder="Paste DMC supplier emails or WhatsApp outline drafts here..."
                          value={newTrip.brief}
                          onChange={(e) => setNewTrip({...newTrip, brief: e.target.value})}
                          className="px-4 py-2.5 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-[#ff4d8b]/15 outline-none focus:border-[#ff4d8b] font-sans leading-normal bg-slate-50/10"
                        />
                        <p className="text-[10px] text-slate-400 italic">
                          Jaarny AI Co-Pilot parses this brief instantly on load, allocating 4K images, timing structures, flight routes, and local maps.
                        </p>
                      </div>
                    </div>

                    {/* Footer buttons */}
                    <div className="flex gap-3 mt-4">
                      <button 
                        onClick={() => setWizardStep(3)}
                        className="w-1/3 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs py-3 rounded-xl uppercase tracking-wider"
                      >
                        Back
                      </button>
                      <button 
                        onClick={handleCreateItinerary}
                        className="w-2/3 bg-gradient-to-tr from-[#ff4d8b] to-[#ffb084] hover:opacity-95 text-white font-bold text-xs py-3 rounded-xl uppercase tracking-wider flex items-center justify-center gap-1.5 active:scale-98 shadow-lg shadow-rose-500/10"
                      >
                        <span>Launch AI Builder ✨</span>
                      </button>
                    </div>
                  </div>
                )}

              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function AgentDashboard() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-violet-600 border-t-transparent rounded-full animate-spin" />
      </div>
    }>
      <AgentDashboardContent />
    </Suspense>
  );
}
