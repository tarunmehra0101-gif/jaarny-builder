'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { 
  Users, 
  TrendingUp, 
  Briefcase, 
  Coins, 
  Search, 
  ArrowLeft, 
  UserCheck, 
  ShieldAlert, 
  Sparkles, 
  DollarSign, 
  Activity,
  Layers,
  Settings,
  Mail,
  Zap,
  Globe,
  Award,
  Bell,
  CheckCircle2,
  Tv
} from 'lucide-react';
import { db, UserProfile } from '@/app/utils/db';

const AGENCY_TICKERS = [
  { agent: "Rajeev Kohli", agency: "Creative Travel New Delhi", amount: "₹24,50,000", client: "Harrison Family", dest: "Rajasthan Royal Retreat", logo: "RK" },
  { agent: "Nisha Verma", agency: "Bespoke Indian Journeys", amount: "₹18,00,000", client: "Henderson Family", dest: "Palaces of Udaipur & Jaipur", logo: "NV" },
  { agent: "Sarah Jenkins", agency: "Boutique Paths", amount: "$14,200", client: "Dr. Arthur Pendelton", dest: "Kyoto Gion Autumn Walk", logo: "SJ" },
  { agent: "Alex Mercer", agency: "Bespoke Wanderer", amount: "$28,500", client: "The Sinclair Group", dest: "Maldives Private Lagoon Escape", logo: "AM" },
  { agent: "Elena Rostova", agency: "Luxe Voyage Moscow", amount: "€12,400", client: "Duchess of Wessex", dest: "Paris Haute Couture & Michelin Tour", logo: "ER" },
  { agent: "Vikram Mehta", agency: "Heritage Royal Tours New Delhi", amount: "₹35,00,000", client: "Ambassador Sterling", dest: "Taj Lake Palace & Ranthambore Safari", logo: "VM" },
  { agent: "Chloe Dubois", agency: "Élite Escapes Paris", amount: "$19,800", client: "Vanderbilt Family", dest: "Amalfi Cliffside Private Yacht Tour", logo: "CD" }
];

export default function FounderDashboard() {
  const router = useRouter();
  
  // Data states
  const [founderStats, setFounderStats] = useState<any>(null);
  const [agentsList, setAgentsList] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [activePlanFilter, setActivePlanFilter] = useState<string>('all');
  const [currentAgentId, setCurrentAgentId] = useState('');
  
  // Simulated Ticker State
  const [tickerEvents, setTickerEvents] = useState<any[]>([]);
  const tickerIndex = useRef(0);

  useEffect(() => {
    async function loadFounderConsole() {
      // 1. Fetch current active agent to maintain context
      const active = await db.getCurrentAgent();
      setCurrentAgentId(active.id);

      // 2. Fetch founder analytics
      const stats = await db.getFounderAnalytics();
      setFounderStats(stats);
      setAgentsList(stats.agentActivityList);

      // Seed initial ticker events
      const shuffled = [...AGENCY_TICKERS].sort(() => 0.5 - Math.random());
      setTickerEvents(shuffled.slice(0, 4));
    }
    loadFounderConsole();
  }, []);

  // Interval for Live Ticker (Every 4.5 seconds append a realistic event)
  useEffect(() => {
    const timer = setInterval(() => {
      if (tickerEvents.length === 0) return;
      const nextEvent = AGENCY_TICKERS[tickerIndex.current % AGENCY_TICKERS.length];
      tickerIndex.current++;
      
      setTickerEvents(prev => {
        const next = [nextEvent, ...prev];
        if (next.length > 5) next.pop(); // keep top 5
        return next;
      });
    }, 4500);

    return () => clearInterval(timer);
  }, [tickerEvents]);

  // Modify Plan instantly (Senior Eng Admin Tool!)
  const handleUpdatePlan = async (agentId: string, plan: 'free' | 'pro_monthly' | 'pro_yearly') => {
    await db.updateAgentPlan(agentId, plan);
    
    // Refresh lists
    const stats = await db.getFounderAnalytics();
    setFounderStats(stats);
    setAgentsList(stats.agentActivityList);
  };

  // Emulate switch account login
  const handleEmulateAgent = async (agentId: string) => {
    await db.switchAgent(agentId);
    router.push('/dashboard');
  };

  // Calculations
  const calculateTotalMRR = () => {
    if (!agentsList.length) return 0;
    let mrr = 0;
    agentsList.forEach(a => {
      if (a.plan === 'pro_monthly') mrr += 499;
      if (a.plan === 'pro_yearly') mrr += 833; // $9999 / 12 months roughly
    });
    return mrr;
  };

  // Filters
  const filteredAgents = agentsList.filter(a => {
    const matchesSearch = a.email.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          a.agencyName.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesPlan = activePlanFilter === 'all' || a.plan === activePlanFilter;
    return matchesSearch && matchesPlan;
  });

  if (!founderStats) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-10 h-10 border-4 border-amber-500 border-t-transparent rounded-full animate-spin" />
          <span className="text-xs text-amber-500 font-bold uppercase tracking-widest animate-pulse">Loading Operations Board...</span>
        </div>
      </div>
    );
  }

  // Format currency
  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      maximumFractionDigits: 0
    }).format(val);
  };

  // SVG Helper calculation for New Advisor Signups (Last 14 Days)
  const renderSignupsChart = () => {
    const maxVal = Math.max(...founderStats.dailySignups.map((d: any) => d.count), 1);
    const width = 500;
    const height = 150;
    const padding = 20;
    const chartWidth = width - padding * 2;
    const chartHeight = height - padding * 2;

    const points = founderStats.dailySignups.map((d: any, idx: number) => {
      const x = padding + (idx / 13) * chartWidth;
      const y = height - padding - (d.count / maxVal) * chartHeight;
      return `${x},${y}`;
    });

    const pathData = `M ${points.map((p: string, idx: number) => `${idx === 0 ? '' : 'L '}${p}`).join(' ')}`;
    const areaData = `${pathData} L ${padding + chartWidth},${height - padding} L ${padding},${height - padding} Z`;

    return (
      <svg className="w-full h-full" viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none">
        <defs>
          <linearGradient id="goldGlow" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.4" />
            <stop offset="100%" stopColor="#f59e0b" stopOpacity="0.0" />
          </linearGradient>
        </defs>
        
        {/* Grid lines */}
        {[0, 0.25, 0.5, 0.75, 1].map((ratio, i) => {
          const y = padding + ratio * chartHeight;
          return (
            <line 
              key={i} 
              x1={padding} 
              y1={y} 
              x2={width - padding} 
              y2={y} 
              stroke="#334155" 
              strokeWidth="0.5" 
              strokeDasharray="4 4" 
            />
          );
        })}

        {/* Shaded Area */}
        <path d={areaData} fill="url(#goldGlow)" />

        {/* Smooth Path line */}
        <path d={pathData} fill="none" stroke="#f59e0b" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />

        {/* Data circles on hover */}
        {points.map((p: string, idx: number) => {
          const [x, y] = p.split(',').map(Number);
          const dayVal = founderStats.dailySignups[idx].count;
          return (
            <g key={idx} className="group cursor-pointer">
              <circle cx={x} cy={y} r="3" fill="#1e293b" stroke="#f59e0b" strokeWidth="2" />
              <circle cx={x} cy={y} r="7" fill="#f59e0b" className="opacity-0 group-hover:opacity-30 transition-opacity" />
              <title>{`${dayVal} signups on ${founderStats.dailySignups[idx].date}`}</title>
            </g>
          );
        })}
      </svg>
    );
  };

  // SVG Helper calculation for Itinerary generation activity (Last 14 Days)
  const renderItineraryChart = () => {
    const maxVal = Math.max(...founderStats.dailyItineraries.map((d: any) => d.count), 1);
    const width = 500;
    const height = 150;
    const padding = 20;
    const chartWidth = width - padding * 2;
    const chartHeight = height - padding * 2;

    const points = founderStats.dailyItineraries.map((d: any, idx: number) => {
      const x = padding + (idx / 13) * chartWidth;
      const y = height - padding - (d.count / maxVal) * chartHeight;
      return `${x},${y}`;
    });

    const pathData = `M ${points.map((p: string, idx: number) => `${idx === 0 ? '' : 'L '}${p}`).join(' ')}`;
    const areaData = `${pathData} L ${padding + chartWidth},${height - padding} L ${padding},${height - padding} Z`;

    return (
      <svg className="w-full h-full" viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none">
        <defs>
          <linearGradient id="emeraldGlow" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#10b981" stopOpacity="0.4" />
            <stop offset="100%" stopColor="#10b981" stopOpacity="0.0" />
          </linearGradient>
        </defs>
        
        {/* Grid lines */}
        {[0, 0.25, 0.5, 0.75, 1].map((ratio, i) => {
          const y = padding + ratio * chartHeight;
          return (
            <line 
              key={i} 
              x1={padding} 
              y1={y} 
              x2={width - padding} 
              y2={y} 
              stroke="#334155" 
              strokeWidth="0.5" 
              strokeDasharray="4 4" 
            />
          );
        })}

        {/* Shaded Area */}
        <path d={areaData} fill="url(#emeraldGlow)" />

        {/* Smooth Path line */}
        <path d={pathData} fill="none" stroke="#10b981" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />

        {/* Data circles */}
        {points.map((p: string, idx: number) => {
          const [x, y] = p.split(',').map(Number);
          const dayVal = founderStats.dailyItineraries[idx].count;
          return (
            <g key={idx} className="group cursor-pointer">
              <circle cx={x} cy={y} r="3" fill="#1e293b" stroke="#10b981" strokeWidth="2" />
              <circle cx={x} cy={y} r="7" fill="#10b981" className="opacity-0 group-hover:opacity-30 transition-opacity" />
              <title>{`${dayVal} drafts on ${founderStats.dailyItineraries[idx].date}`}</title>
            </g>
          );
        })}
      </svg>
    );
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-preset-modern selection:bg-amber-500/20 selection:text-amber-300">
      
      {/* =========================================================
          1. HEADER CONSOLE
          ========================================================= */}
      <header className="sticky top-0 bg-slate-900/90 backdrop-blur-md border-b border-slate-800 text-white px-6 py-4 flex items-center justify-between z-30 shadow-2xl">
        <div className="flex items-center gap-3">
          <Link href="/dashboard" className="text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl p-2 transition-colors">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-amber-500 to-rose-600 flex items-center justify-center shadow-lg shadow-amber-500/20">
              <span className="text-white font-black text-xl tracking-tighter">J</span>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-black leading-none tracking-tight">Jaarny Executive Consortium Board</h1>
                <span className="bg-amber-500/10 text-amber-400 text-[8px] font-black uppercase px-2 py-0.5 rounded border border-amber-500/30">B2B Core</span>
              </div>
              <p className="text-[10px] text-slate-400 font-semibold uppercase mt-0.5">Platform operations, active GMV proposals & agency licensing</p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Link href="/dashboard" className="bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold px-4 py-2.5 rounded-xl border border-slate-700 transition-all shadow-md">
            Exit Admin Console
          </Link>
        </div>
      </header>

      {/* =========================================================
          1B. LIVE PROPOSAL FEED TICKER
          ========================================================= */}
      <section className="bg-slate-900 border-b border-slate-800 py-2.5 px-6 overflow-hidden">
        <div className="max-w-7xl mx-auto flex items-center gap-4 text-xs font-medium">
          <div className="flex items-center gap-2 shrink-0 bg-emerald-500/10 text-emerald-400 px-3 py-1 rounded-full border border-emerald-500/20 text-[10px] font-black uppercase tracking-wider animate-pulse">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block animate-ping" />
            Live Advisor Feed
          </div>
          <div className="h-4 w-px bg-slate-800 shrink-0" />
          
          {/* Scrolling simulated tickers */}
          <div className="flex-grow overflow-hidden relative h-5">
            <div className="absolute inset-0 flex flex-col transition-all duration-700 ease-out" style={{ transform: `translateY(-${0}px)` }}>
              {tickerEvents.length > 0 && (
                <div className="flex items-center gap-2 text-slate-300 font-mono text-[11px] animate-fade-in">
                  <span className="text-amber-400 font-bold bg-amber-500/10 px-1.5 py-0.5 rounded text-[9px] uppercase tracking-wide">
                    {tickerEvents[0].agency}
                  </span>
                  <span className="font-bold text-slate-100">{tickerEvents[0].agent}</span>
                  <span className="text-slate-400">proposed a</span>
                  <span className="text-emerald-400 font-black">{tickerEvents[0].amount}</span>
                  <span className="text-amber-300 italic">{tickerEvents[0].dest}</span>
                  <span className="text-slate-400">to the</span>
                  <span className="text-slate-200 underline decoration-slate-600 decoration-wavy">{tickerEvents[0].client}</span>.
                </div>
              )}
            </div>
          </div>

          <div className="text-[10px] text-slate-500 font-mono hidden md:block shrink-0">
            {agentsList.length} active DMCs mapped
          </div>
        </div>
      </section>

      {/* =========================================================
          2. CORE METRICS
          ========================================================= */}
      <main className="flex-grow max-w-7xl w-full mx-auto p-6 flex flex-col gap-6">
        
        {/* KPI Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          
          <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl shadow-lg relative overflow-hidden group hover:border-amber-500/30 transition-colors">
            <div className="absolute -right-3 -bottom-3 text-slate-800/20 group-hover:text-amber-500/5 transition-colors">
              <Coins className="w-24 h-24 stroke-1" />
            </div>
            <div className="relative z-10 flex flex-col gap-1">
              <span className="text-[9px] text-amber-500 font-black uppercase tracking-widest leading-none">Gross Merchandise Volume</span>
              <span className="text-xs text-slate-400 font-bold">Proposed Commission Pipeline</span>
              <div className="flex items-baseline gap-2 mt-3">
                <span className="text-3xl font-black text-slate-100 tracking-tight">
                  {formatCurrency(founderStats.totalProposedGmv)}
                </span>
                <span className="text-[9px] text-emerald-400 font-bold bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20 uppercase">
                  ₹{(founderStats.totalProposedGmv * 83).toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                </span>
              </div>
            </div>
          </div>

          <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl shadow-lg relative overflow-hidden group hover:border-violet-500/30 transition-colors">
            <div className="absolute -right-3 -bottom-3 text-slate-800/20 group-hover:text-violet-500/5 transition-colors">
              <DollarSign className="w-24 h-24 stroke-1" />
            </div>
            <div className="relative z-10 flex flex-col gap-1">
              <span className="text-[9px] text-violet-400 font-black uppercase tracking-widest leading-none">Monthly Recurring Revenue</span>
              <span className="text-xs text-slate-400 font-bold">Active Agency Licences (B2B)</span>
              <div className="flex items-baseline gap-2 mt-3">
                <span className="text-3xl font-black text-slate-100 tracking-tight">
                  {formatCurrency(calculateTotalMRR())}
                </span>
                <span className="text-[9px] text-slate-400 font-mono">/mo platform cut</span>
              </div>
            </div>
          </div>

          <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl shadow-lg relative overflow-hidden group hover:border-emerald-500/30 transition-colors">
            <div className="absolute -right-3 -bottom-3 text-slate-800/20 group-hover:text-emerald-500/5 transition-colors">
              <Users className="w-24 h-24 stroke-1" />
            </div>
            <div className="relative z-10 flex flex-col gap-1">
              <span className="text-[9px] text-emerald-400 font-black uppercase tracking-widest leading-none">Elite Travel Advisors</span>
              <span className="text-xs text-slate-400 font-bold">7D / 30D Active Ratios</span>
              <div className="flex items-baseline gap-2 mt-3">
                <span className="text-3xl font-black text-slate-100 tracking-tight">
                  {founderStats.totalAgents}
                </span>
                <span className="text-[10px] text-slate-400">
                  ({founderStats.activeAgents7Days} / {founderStats.activeAgents30Days} active)
                </span>
              </div>
            </div>
          </div>

          <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl shadow-lg relative overflow-hidden group hover:border-rose-500/30 transition-colors">
            <div className="absolute -right-3 -bottom-3 text-slate-800/20 group-hover:text-rose-500/5 transition-colors">
              <Briefcase className="w-24 h-24 stroke-1" />
            </div>
            <div className="relative z-10 flex flex-col gap-1">
              <span className="text-[9px] text-rose-400 font-black uppercase tracking-widest leading-none">Day Structures Plotted</span>
              <span className="text-xs text-slate-400 font-bold">AI Itinerary Drafts Compiled</span>
              <div className="flex items-baseline gap-2 mt-3">
                <span className="text-3xl font-black text-slate-100 tracking-tight">
                  {founderStats.totalItineraries}
                </span>
                <span className="text-[10px] text-emerald-400 font-bold flex items-center gap-0.5">
                  <TrendingUp className="w-3 h-3" /> Live
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Growth Heatmap Row (Custom SVG Area Charts) */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          
          {/* Daily signups */}
          <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl shadow-lg flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-xs font-black text-amber-400 uppercase tracking-wider">Advisor Organic Acquisitions</h4>
                <p className="text-[10px] text-slate-400">Daily registrations tracking licensing metrics over 14 Days.</p>
              </div>
              <span className="text-xs font-mono font-bold bg-amber-500/10 text-amber-400 px-2 py-0.5 rounded border border-amber-500/25">
                +14% Growth
              </span>
            </div>

            <div className="w-full h-44 bg-slate-950/80 border border-slate-800 rounded-xl p-3 flex items-center justify-center relative overflow-hidden">
              {renderSignupsChart()}
            </div>
            
            <div className="flex justify-between text-[8px] text-slate-500 font-mono px-1">
              <span>{founderStats.dailySignups[0]?.date}</span>
              <span>14-day timeline activity overview</span>
              <span>{founderStats.dailySignups[founderStats.dailySignups.length - 1]?.date}</span>
            </div>
          </div>

          {/* Daily itineraries */}
          <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl shadow-lg flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-xs font-black text-emerald-400 uppercase tracking-wider">AI Scaffolding Drafts Generated</h4>
                <p className="text-[10px] text-slate-400">Total days, flight options, and palace stays compiled by Copilot.</p>
              </div>
              <span className="text-xs font-mono font-bold bg-emerald-500/10 text-emerald-400 px-2 py-0.5 rounded border border-emerald-500/25">
                {founderStats.totalItineraries} Proposals
              </span>
            </div>

            <div className="w-full h-44 bg-slate-950/80 border border-slate-800 rounded-xl p-3 flex items-center justify-center relative overflow-hidden">
              {renderItineraryChart()}
            </div>

            <div className="flex justify-between text-[8px] text-slate-500 font-mono px-1">
              <span>{founderStats.dailyItineraries[0]?.date}</span>
              <span>AI co-pilot daily processing rate</span>
              <span>{founderStats.dailyItineraries[founderStats.dailyItineraries.length - 1]?.date}</span>
            </div>
          </div>

        </div>

        {/* =========================================================
            3. ADVISOR CONSOLE DIRECTORY TABLE
            ========================================================= */}
        <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl shadow-lg flex flex-col gap-6">
          
          {/* Table Header Filter */}
          <div className="flex flex-col lg:flex-row gap-4 items-start lg:items-center justify-between">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-black text-slate-100 tracking-tight">Active Advisor Sandbox Portfolios</h3>
                <span className="bg-slate-800 text-slate-300 text-[9px] px-2 py-0.5 rounded-full border border-slate-700 font-mono">
                  {filteredAgents.length} Accounts
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-1">
                Downgrade/Upgrade luxury agency licensing structures in real-time, view live Proposed GMV, and instantly emulate portfolios.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5 items-center w-full lg:w-auto shrink-0">
              {/* Search */}
              <div className="relative w-full sm:w-64">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input 
                  type="text" 
                  placeholder="Search agency, name, email..." 
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 bg-slate-950 border border-slate-800 text-slate-100 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500/60 transition-all font-mono"
                />
              </div>

              {/* Select Filter */}
              <select
                value={activePlanFilter}
                onChange={(e) => setActivePlanFilter(e.target.value)}
                className="px-3.5 py-2 bg-slate-950 border border-slate-800 rounded-xl text-[10px] font-black uppercase text-slate-300 cursor-pointer w-full sm:w-auto focus:outline-none focus:border-amber-500 transition-all font-mono"
              >
                <option value="all">ALL LICENSING PLANS</option>
                <option value="free">TRIAL FREE</option>
                <option value="pro_monthly">PRO MONTHLY ($499)</option>
                <option value="pro_yearly">PRO YEARLY ($9,999)</option>
              </select>
            </div>
          </div>

          {/* Table Container */}
          <div className="overflow-x-auto border border-slate-800 rounded-xl bg-slate-950/40 shadow-inner">
            <table className="w-full border-collapse text-left text-xs text-slate-300">
              <thead className="bg-slate-950/80 font-black uppercase text-[9px] text-slate-400 border-b border-slate-800 tracking-wider">
                <tr>
                  <th className="px-6 py-4">ADVISOR PROFILE</th>
                  <th className="px-6 py-4">AGENCY BRAND</th>
                  <th className="px-6 py-4">LICENSING TIER</th>
                  <th className="px-6 py-4">PROPOSED GMV</th>
                  <th className="px-6 py-4">PROPOSALS</th>
                  <th className="px-6 py-4">CLIENT VIEWS</th>
                  <th className="px-6 py-4 text-right">OPERATIONS</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 bg-slate-900/30 font-medium">
                {filteredAgents.length > 0 ? (
                  filteredAgents.map((ag) => {
                    const isSelf = ag.id === currentAgentId;
                    
                    // Style badges based on active licensing plan
                    let tierBadge = "bg-slate-800 text-slate-300 border-slate-700";
                    if (ag.plan === 'pro_yearly') {
                      tierBadge = "bg-amber-500/10 text-amber-400 border-amber-500/30 shadow-sm shadow-amber-500/5";
                    } else if (ag.plan === 'pro_monthly') {
                      tierBadge = "bg-violet-500/10 text-violet-400 border-violet-500/30";
                    }

                    return (
                      <tr key={ag.id} className={`hover:bg-slate-800/40 transition-colors ${isSelf ? 'bg-amber-500/[0.02]' : ''}`}>
                        <td className="px-6 py-4">
                          <div className="flex flex-col gap-0.5">
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-slate-100 font-mono text-[13px]">{ag.email}</span>
                              {isSelf && (
                                <span className="bg-amber-500/10 text-amber-400 text-[8px] font-black uppercase px-2 py-0.5 rounded border border-amber-500/25">
                                  You
                                </span>
                              )}
                            </div>
                            <span className="text-[10px] text-slate-500 font-mono uppercase">REF: {ag.id}</span>
                          </div>
                        </td>
                        
                        <td className="px-6 py-4">
                          <span className="text-slate-200 font-semibold">{ag.agencyName}</span>
                        </td>

                        <td className="px-6 py-4">
                          <select
                            value={ag.plan}
                            onChange={(e) => handleUpdatePlan(ag.id, e.target.value as any)}
                            className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase cursor-pointer border bg-slate-950 focus:outline-none focus:border-amber-500 transition-all font-mono ${tierBadge}`}
                          >
                            <option value="free">Trial Free</option>
                            <option value="pro_monthly">Pro Monthly ($499)</option>
                            <option value="pro_yearly">Pro Yearly ($9,999)</option>
                          </select>
                        </td>

                        <td className="px-6 py-4">
                          <span className="font-black text-[13px] font-mono text-emerald-400">
                            {formatCurrency(ag.proposedGmv)}
                          </span>
                        </td>

                        <td className="px-6 py-4">
                          <span className="font-bold text-slate-200 font-mono">{ag.itinerariesCount} draft plans</span>
                        </td>

                        <td className="px-6 py-4">
                          <span className="font-bold text-slate-200 font-mono">{ag.viewsCount} visits</span>
                        </td>

                        <td className="px-6 py-4 text-right">
                          <button
                            onClick={() => handleEmulateAgent(ag.id)}
                            className="bg-slate-100 hover:bg-white text-slate-950 hover:text-black font-black text-[10px] uppercase px-4 py-2 rounded-xl tracking-wider shadow-md hover:scale-[1.02] active:scale-[0.98] transition-all"
                          >
                            Emulate Sandbox
                          </button>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={7} className="px-6 py-16 text-center text-slate-500 italic bg-slate-950/20 font-mono text-xs">
                      No registered advisor portfolios matching selected criteria.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          
          <div className="flex flex-col sm:flex-row gap-4 items-center justify-between text-[11px] text-slate-500 font-mono border-t border-slate-800/60 pt-4">
            <div className="flex items-center gap-1.5">
              <ShieldAlert className="w-3.5 h-3.5 text-amber-500" />
              <span>Emulation stores session context. Wiping localStorage resets emulate parameters.</span>
            </div>
            <span>Consortium B2B Licensing Portal</span>
          </div>

        </div>

      </main>

    </div>
  );
}
