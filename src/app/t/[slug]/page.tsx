'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { 
  Calendar, 
  MapPin, 
  Clock, 
  Share2, 
  Download, 
  MessageCircle, 
  Mail, 
  Info, 
  ChevronDown,
  Building2,
  Compass,
  Plane,
  Utensils,
  FileText,
  WifiOff,
  UserCheck
} from 'lucide-react';
import { db, UserProfile, Itinerary, ItineraryDay, ItineraryItem } from '../../../utils/db';

export default function ClientItineraryView() {
  const params = useParams();
  const router = useRouter();
  const slug = params.slug as string;

  // Data states
  const [itinerary, setItinerary] = useState<Itinerary | null>(null);
  const [agent, setAgent] = useState<UserProfile | null>(null);
  const [days, setDays] = useState<ItineraryDay[]>([]);
  const [itemsByDay, setItemsByDay] = useState<Record<string, ItineraryItem[]>>({});
  const [activeDayId, setActiveDayId] = useState<string>('');
  
  // Interaction states
  const [expandedNotes, setExpandedNotes] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(true);
  const [isOfflineCached, setIsOfflineCached] = useState(false);

  useEffect(() => {
    async function loadSharedTrip() {
      setLoading(true);
      try {
        // 1. Fetch itinerary by slug
        const it = await db.getItineraryBySlug(slug);
        if (!it) {
          setLoading(false);
          return;
        }
        setItinerary(it);

        // 2. Fetch associated agent profile
        const allAgents = await db.getAllAgents();
        const tripAgent = allAgents.find(a => a.id === it.userId) || allAgents[0];
        setAgent(tripAgent);

        // 3. Fetch days
        const itineraryDays = await db.getDaysByItinerary(it.id);
        setDays(itineraryDays);
        if (itineraryDays.length > 0) {
          setActiveDayId(itineraryDays[0].id);
        }

        // 4. Fetch items
        const dayItems = await db.getItemsByItinerary(it.id);
        setItemsByDay(dayItems);

        // 5. Log usage metric event (Sarah Jenkins tracks opens!)
        await db.logEvent(tripAgent.id, 'itinerary_viewed_client', it.id, {
          userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : 'Unknown Browser',
          deviceType: typeof window !== 'undefined' && window.innerWidth < 768 ? 'Mobile (PWA Link)' : 'Desktop (Web Portal)'
        });

        // PWA offline simulation caching notification
        setTimeout(() => {
          setIsOfflineCached(true);
          setTimeout(() => setIsOfflineCached(false), 4000);
        }, 1500);

      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    }
    loadSharedTrip();
  }, [slug]);

  // Calculations
  const calculateTotalCost = () => {
    if (!itinerary) return 0;
    if (itinerary.priceOverrideEnabled && itinerary.priceOverrideAmount) {
      return itinerary.priceOverrideAmount;
    }
    
    let sum = 0;
    Object.keys(itemsByDay).forEach(dId => {
      const itemsList = itemsByDay[dId] || [];
      itemsList.forEach(it => {
        if (it.priceAmount) sum += it.priceAmount;
      });
    });
    return sum;
  };

  // PDF Print Trigger
  const handlePrintPdf = async () => {
    if (!itinerary || !agent) return;
    
    // Log event in database
    await db.logEvent(agent.id, 'pdf_downloaded', itinerary.id);
    
    // Fire window print
    window.print();
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-violet-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!itinerary || !agent) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6 text-center">
        <WifiOff className="w-12 h-12 text-slate-300 mb-4" />
        <h2 className="text-xl font-bold text-slate-800">Trip Itinerary Unavailable</h2>
        <p className="text-xs text-slate-500 max-w-sm mt-1">
          This itinerary is either marked as private or has been deleted by the travel advisor. Please reach out to your agency support.
        </p>
        <button 
          onClick={() => router.push('/')}
          className="mt-6 px-5 py-2.5 bg-slate-900 text-white font-bold text-xs rounded-xl uppercase tracking-wider"
        >
          Go to Jaarny Home
        </button>
      </div>
    );
  }

  // Cover image map
  const coverPhotos: Record<string, string> = {
    bali: 'https://images.unsplash.com/photo-1537996194471-e657df975ab4?q=80&w=800',
    kyoto: 'https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?q=80&w=800',
    paris: 'https://images.unsplash.com/photo-1502602898657-3e91760cbb34?q=80&w=800'
  };
  const heroImage = coverPhotos[itinerary.destination.toLowerCase()] || 'https://images.unsplash.com/photo-1488646953014-85cb44e25828?q=80&w=800';

  const activeDay = days.find(d => d.id === activeDayId);
  const activeDayItems = itemsByDay[activeDayId] || [];

  // WhatsApp WhatsApp formatted message builder
  const whatsappUrl = `https://wa.me/${agent.contactPhone?.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(
    `Hi ${agent.name}, I am viewing our "${itinerary.title}" itinerary on Jaarny and it looks absolutely amazing! I have a quick question about Day ${activeDay?.order || 1}:`
  )}`;

  return (
    <div 
      className={`min-h-screen bg-slate-50 flex flex-col font-preset-modern ${agent.fontPreset === 'elegant' ? 'font-preset-elegant' : agent.fontPreset === 'geometric' ? 'font-preset-geometric' : ''}`}
      style={{
        '--primary': agent.primaryColor,
        '--accent': agent.secondaryColor
      } as React.CSSProperties}
    >
      
      {/* Offline cached notification overlay (PWA style) */}
      {isOfflineCached && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 bg-slate-900 border border-slate-800 text-white px-4 py-2.5 rounded-full shadow-2xl flex items-center gap-2 animate-bounce no-print">
          <UserCheck className="w-3.5 h-3.5 text-emerald-400 stroke-[3]" />
          <span className="text-[10px] font-black uppercase tracking-wider">Itinerary offline cached for flights</span>
        </div>
      )}

      {/* =========================================================
          1. PARALLAX HERO COVER SECTION
          ========================================================= */}
      <section 
        className="w-full h-80 md:h-[400px] bg-cover bg-center relative flex items-end p-6 md:p-12"
        style={{ backgroundImage: `url('${heroImage}')` }}
      >
        {/* Parallax dark gradient */}
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/20 to-transparent" />
        
        {/* Float logo bar */}
        <div className="absolute top-6 left-6 md:left-12 bg-white/10 backdrop-blur border border-white/20 px-3 py-2 rounded-xl flex items-center gap-2 text-white no-print">
          <div className="w-6 h-6 rounded-lg bg-gradient-to-tr from-violet-600 to-rose-500 flex items-center justify-center text-xs font-black">J</div>
          <span className="text-[10px] font-extrabold tracking-widest uppercase">jaarny share</span>
        </div>

        {/* Title Content */}
        <div className="relative z-10 text-white flex flex-col gap-1 max-w-3xl">
          <span className="text-[9px] uppercase tracking-wider font-extrabold text-slate-300" style={{ color: agent.secondaryColor }}>
            📍 {itinerary.destination}
          </span>
          
          <h1 className="text-3xl md:text-5xl font-black leading-tight drop-shadow-sm text-white font-serif">
            {itinerary.title}
          </h1>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-300 font-semibold mt-2">
            <span className="flex items-center gap-1">
              <Calendar className="w-4 h-4" />
              {new Date(itinerary.startDate).toLocaleDateString()} to {new Date(itinerary.endDate).toLocaleDateString()}
            </span>
            <span className="opacity-50">•</span>
            <span>Nights: {days.length}</span>
            <span className="opacity-50">•</span>
            <span className="font-bold">Prepared by {agent.agencyName}</span>
          </div>
        </div>
      </section>

      {/* =========================================================
          2. STICKY DAY SEGMENT NAV BAR
          ========================================================= */}
      <nav className="sticky top-0 bg-white/80 backdrop-blur border-b border-slate-200 py-3 px-6 flex gap-2 overflow-x-auto z-30 no-print">
        {days.map((d) => (
          <button
            key={d.id}
            onClick={() => setActiveDayId(d.id)}
            className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-wider shrink-0 transition-all border ${activeDayId === d.id ? 'bg-slate-900 border-slate-950 text-white shadow-sm' : 'bg-slate-50 border-slate-100 text-slate-600 hover:bg-slate-100'}`}
          >
            Day {d.order}
          </button>
        ))}
      </nav>

      {/* =========================================================
          3. MAIN TIMELINE CONTENT
          ========================================================= */}
      <main className="flex-grow max-w-3xl w-full mx-auto p-6 flex flex-col gap-8 pb-32">
        
        {/* Dynamic Agency Intro / Advisor card */}
        <div className="glass-card bg-white p-5 shadow-sm border border-slate-200/80 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-400 font-black text-sm">
              {agent.name.split(' ').map(n=>n[0]).join('')}
            </div>
            <div>
              <h4 className="font-extrabold text-xs text-slate-950 leading-none">{agent.name}</h4>
              <p className="text-[10px] text-slate-400 mt-1 uppercase font-bold tracking-wide">{agent.agencyName}</p>
            </div>
          </div>
          
          <div className="text-right text-[10px] font-semibold text-slate-500">
            <span>Home base: {agent.currency}</span>
            <p className="text-[9px] text-slate-400 mt-0.5">{agent.contactPhone}</p>
          </div>
        </div>

        {activeDay ? (
          <div className="flex flex-col gap-6">
            
            {/* Day Title and summary */}
            <div className="border-l-4 border-slate-900 pl-4 py-1">
              <span className="text-[8px] uppercase tracking-wider font-extrabold text-slate-400">
                Day {activeDay.order} outline
              </span>
              <h2 className="text-xl font-bold text-slate-950 leading-tight">
                {activeDay.title.replace(`Day ${activeDay.order}: `, '')}
              </h2>
              {activeDay.notes && (
                <p className="text-[11.5px] text-slate-500 leading-relaxed font-light mt-2 border-t pt-2">
                  💡 {activeDay.notes}
                </p>
              )}
            </div>

            {/* Daily Cards Timelines */}
            <div className="flex flex-col gap-5">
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
                      <div key={item.id} className="bg-white border border-slate-200/80 rounded-2xl overflow-hidden shadow-sm flex flex-col hover:shadow-md transition-shadow text-left">
                        
                        {/* Boarding Pass Header */}
                        <div className="p-5 border-b border-dashed border-slate-100 flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <div 
                              className="w-10 h-10 rounded-full flex items-center justify-center border"
                              style={{ 
                                color: agent.primaryColor,
                                backgroundColor: `${agent.primaryColor}10`,
                                borderColor: `${agent.primaryColor}20`
                              }}
                            >
                              <Plane className="w-5 h-5 stroke-[2] -rotate-45" />
                            </div>
                            <div>
                              <span className="text-[9px] font-black uppercase tracking-wider text-slate-400">Flight Route Reservation</span>
                              <h4 className="font-extrabold text-slate-900 text-sm leading-tight mt-0.5">{item.airline || 'Commercial Airline'} • {item.flightNumber || 'Scheduled Flight'}</h4>
                            </div>
                          </div>

                          {item.cabinClass && (
                            <span 
                              className="text-[9px] font-bold px-2 py-0.5 rounded-full border uppercase tracking-wide"
                              style={{
                                color: agent.primaryColor,
                                borderColor: `${agent.primaryColor}20`,
                                backgroundColor: `${agent.primaryColor}05`
                              }}
                            >
                              {item.cabinClass}
                            </span>
                          )}
                        </div>

                        {/* Route graphic */}
                        <div className="px-5 py-4 bg-slate-50/40 border-b border-slate-100 flex items-center justify-between">
                          <div>
                            <span className="text-[8px] font-black uppercase text-slate-400 tracking-wider block">Departure</span>
                            <span className="text-base font-black text-slate-900 font-mono tracking-wider">{item.departureAirport || 'DEP'}</span>
                            <span className="text-[10px] text-slate-400 font-bold block mt-0.5">🕒 {item.startTime || 'TBD'}</span>
                          </div>

                          <div className="flex-grow mx-4 flex flex-col items-center justify-center relative">
                            <svg 
                              className="w-full h-8" 
                              style={{ color: `${agent.primaryColor}70` }}
                              viewBox="0 0 100 20"
                            >
                              <path d="M 5 10 Q 50 2 95 10" fill="none" stroke="currentColor" strokeWidth="1.5" strokeDasharray="3,3" />
                              <circle cx="5" cy="10" r="3" fill={agent.primaryColor} />
                              <circle cx="95" cy="10" r="3" fill={agent.primaryColor} />
                            </svg>
                            <div 
                              className="absolute top-1/2 -translate-y-1/2 p-1 rounded-full border shadow-sm"
                              style={{ 
                                color: agent.primaryColor,
                                borderColor: `${agent.primaryColor}20`,
                                backgroundColor: '#ffffff'
                              }}
                            >
                              <Plane className="w-3.5 h-3.5 rotate-45" />
                            </div>
                          </div>

                          <div className="text-right">
                            <span className="text-[8px] font-black uppercase text-slate-400 tracking-wider block">Arrival</span>
                            <span className="text-base font-black text-slate-900 font-mono tracking-wider">{item.arrivalAirport || 'ARR'}</span>
                            <span className="text-[10px] text-slate-400 font-bold block mt-0.5">🕒 {item.endTime || 'TBD'}</span>
                          </div>
                        </div>

                        {/* Details */}
                        <div className="p-5 flex flex-col gap-2">
                          <h5 className="text-xs font-bold text-slate-800">{item.title}</h5>
                          <p className="text-[11px] text-slate-500 leading-relaxed font-light">{item.description}</p>
                          
                          <div className="flex flex-wrap items-center justify-between border-t border-slate-100 pt-3 text-[10px] text-slate-400 font-semibold mt-1">
                            <div className="flex gap-4">
                              <span className="flex items-center gap-1"><MapPin className="w-3.5 h-3.5 text-slate-400" /> {item.locationName}</span>
                              {item.confirmationNumber && (
                                <span className="font-mono text-[9px] bg-slate-50 border px-1.5 py-0.5 rounded">
                                  Conf: {item.confirmationNumber}
                                </span>
                              )}
                            </div>
                            
                            {itinerary.showPerItemPrices && item.priceAmount && (
                              <span className="text-emerald-600 font-extrabold text-xs">
                                {item.priceCurrency === 'USD' ? '$' : item.priceCurrency === 'EUR' ? '€' : item.priceCurrency === 'GBP' ? '£' : ''}
                                {item.priceAmount} <span className="text-[9px] text-slate-400 font-semibold uppercase">{item.priceType.replace('_', ' ')}</span>
                              </span>
                            )}
                          </div>
                        </div>

                      </div>
                    );
                  }

                  return (
                    <div key={item.id} className="bg-white border border-slate-200/80 rounded-2xl overflow-hidden shadow-sm flex flex-col hover:shadow-md transition-shadow">
                      
                      {/* Item Image */}
                      {item.imageUrl && (
                        <div className="w-full h-48 bg-cover bg-center shrink-0 border-b border-slate-100 shadow-inner" style={{ backgroundImage: `url('${item.imageUrl}')` }} />
                      )}

                      {/* Item details padding */}
                      <div className="p-5 flex flex-col gap-3">
                        
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span 
                              className="text-[8px] font-black uppercase px-2 py-0.5 rounded flex items-center gap-1 border"
                              style={{ 
                                color: agent.primaryColor,
                                backgroundColor: `${agent.primaryColor}10`,
                                borderColor: `${agent.primaryColor}20`
                              }}
                            >
                              <Icon className="w-3 h-3 stroke-[2.5]" />
                              <span>{item.type}</span>
                            </span>
                            <span className="text-[9px] font-bold text-slate-400">🕒 {item.startTime || 'All Day'}</span>
                          </div>

                          {/* Client Price Visibility Check */}
                          {itinerary.showPerItemPrices && item.priceAmount && (
                            <span className="text-emerald-600 text-xs font-extrabold">
                              {item.priceCurrency === 'USD' ? '$' : item.priceCurrency === 'EUR' ? '€' : item.priceCurrency === 'GBP' ? '£' : ''}
                              {item.priceAmount} <span className="text-[9px] text-slate-400 font-semibold uppercase">{item.priceType.replace('_', ' ')}</span>
                            </span>
                          )}
                        </div>

                        <div>
                          <h4 className="font-extrabold text-slate-900 text-sm leading-snug">{item.title}</h4>
                          <p className="text-[11px] text-slate-500 leading-relaxed font-light mt-1">{item.description}</p>
                        </div>

                        {/* POI details row */}
                        <div className="flex flex-wrap items-center justify-between border-t border-slate-100 pt-3 text-[10px] text-slate-400 font-semibold mt-1">
                          
                          <a 
                            href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(item.locationName)}`}
                            target="_blank"
                            className="hover:underline flex items-center gap-1 text-slate-500"
                          >
                            <MapPin className="w-3.5 h-3.5" />
                            <span>{item.locationName}</span>
                          </a>

                          {item.confirmationNumber && (
                            <span className="font-mono text-[9px] bg-slate-50 border px-1.5 py-0.5 rounded">
                              Conf: {item.confirmationNumber}
                            </span>
                          )}
                        </div>

                      </div>

                    </div>
                  );
                })
              ) : (
                <div className="text-center py-12 bg-white border border-slate-200 rounded-2xl text-slate-400 italic text-xs">
                  No scheduled activities for this day yet.
                </div>
              )}
            </div>

          </div>
        ) : (
          <div className="text-center py-16 text-slate-400 italic text-xs">
            No active day selected.
          </div>
        )}

      </main>

      {/* =========================================================
          4. STICKY FLOAT BOTTOM BAR (PWA WORKFLOW)
          ========================================================= */}
      <footer className="fixed bottom-0 left-0 right-0 bg-white/80 backdrop-blur border-t border-slate-200 px-6 py-4 flex items-center justify-between z-30 no-print">
        
        {/* Total Cost Display Safe Honor */}
        <div>
          {itinerary.showGrandTotalOnly ? (
            <div>
              <span className="text-[8px] uppercase tracking-wider font-extrabold text-slate-400 leading-none">Grand Total Package</span>
              <p className="text-sm font-black text-slate-900 leading-none mt-1">
                {agent.currency === 'USD' ? '$' : agent.currency === 'EUR' ? '€' : agent.currency === 'GBP' ? '£' : ''}
                {calculateTotalCost()}
              </p>
            </div>
          ) : (
            <span className="text-[10px] text-slate-400 font-bold uppercase">Jaarny premium client</span>
          )}
        </div>

        {/* Action Controls */}
        <div className="flex gap-2">
          
          {/* Email Advisor */}
          <a 
            href={`mailto:${agent.contactEmail}?subject=Regarding our ${itinerary.title} proposal`}
            className="p-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-slate-600 hover:text-slate-900 transition-colors shrink-0"
            title="Email Advisor"
          >
            <Mail className="w-4 h-4" />
          </a>

          {/* Download PDF Trigger */}
          <button 
            onClick={handlePrintPdf}
            className="p-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-slate-600 hover:text-slate-900 transition-colors flex items-center gap-1.5 text-xs font-semibold"
          >
            <Download className="w-4 h-4" />
            <span className="hidden sm:inline">Print PDF</span>
          </button>

          {/* WhatsApp WhatsApp Trigger */}
          {agent.contactPhone && (
            <a 
              href={whatsappUrl}
              target="_blank"
              className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-4 py-2.5 rounded-xl flex items-center gap-1.5 shadow shadow-emerald-700/10 active:scale-98 transition-all"
            >
              <MessageCircle className="w-4.5 h-4.5" />
              <span>Contact Agent</span>
            </a>
          )}

        </div>

      </footer>

      {/* =========================================================
          5. PRINT MODE ONLY CONTAINER (FOR HIGH FIDELITY PRINT ENGINE)
          ========================================================= */}
      <div className="hidden print:block p-8 bg-white text-slate-950 font-preset-elegant absolute inset-0 z-0">
        
        {/* Cover Page */}
        <div className="pdf-cover-page">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-slate-900 text-white font-extrabold flex items-center justify-center text-xl rounded-xl">J</div>
            <span className="text-xl font-bold tracking-tight">{agent.agencyName}</span>
          </div>

          <div className="my-36">
            <span className="text-xs uppercase tracking-widest text-slate-400 font-bold block mb-1">PROPOSED TRAVEL PLANS PREPARED FOR</span>
            <h1 className="text-4xl font-extrabold tracking-tight leading-tight">{itinerary.clientName || 'Valued Clients'}</h1>
            
            <div className="mt-8 border-t border-slate-200 pt-6">
              <h2 className="text-3xl font-serif font-bold text-slate-900">{itinerary.title}</h2>
              <p className="text-sm text-slate-500 mt-2 font-sans font-medium">📍 Destination: {itinerary.destination} • 📅 Dates: {itinerary.startDate} to {itinerary.endDate}</p>
            </div>
          </div>

          <div className="border-t border-slate-200 pt-6 text-xs text-slate-500">
            <span className="font-bold text-slate-800">Curated by travel advisor {agent.name}</span>
            <p className="mt-1">📞 {agent.contactPhone} • ✉ {agent.contactEmail}</p>
          </div>
        </div>

        {/* Dynamic Days Printable Pages loops */}
        {days.map((d) => (
          <div key={d.id} className="print-page-break py-10 flex flex-col gap-6">
            <div className="border-l-4 border-slate-900 pl-4 py-1">
              <h2 className="text-2xl font-bold text-slate-900 font-serif">Day {d.order}: {d.title.replace(`Day ${d.order}: `, '')}</h2>
              <p className="text-xs text-slate-500 font-medium mt-1">📅 Date: {d.date}</p>
              {d.notes && <p className="text-xs text-slate-600 mt-2 font-serif italic">{d.notes}</p>}
            </div>

            <div className="flex flex-col gap-4">
              {(itemsByDay[d.id] || []).map((item) => (
                <div key={item.id} className="border border-slate-200 rounded-xl p-4 flex gap-4 items-start page-break-inside-avoid">
                  {item.imageUrl && (
                    <div className="w-20 h-20 rounded bg-cover bg-center shrink-0 border" style={{ backgroundImage: `url('${item.imageUrl}')` }} />
                  )}
                  <div className="flex-grow">
                    <div className="flex justify-between text-[10px] font-bold text-slate-400">
                      <span>{item.type.toUpperCase()} • 🕒 {item.startTime || 'All Day'}</span>
                      {itinerary.showPerItemPrices && item.priceAmount && (
                        <span className="text-emerald-700">Cost: {item.priceCurrency} {item.priceAmount}</span>
                      )}
                    </div>
                    <h4 className="font-bold text-xs text-slate-900 mt-0.5">{item.title}</h4>
                    <p className="text-[10px] text-slate-600 mt-1 leading-relaxed">{item.description}</p>
                    <span className="text-[9px] text-slate-400 font-semibold block mt-1.5">📍 Location: {item.locationName}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}

        {/* Footer Page */}
        <div className="print-page-break py-10 border-t border-slate-200 mt-12 flex flex-col justify-between text-center min-h-[300px]">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Thank you for traveling with {agent.agencyName}</h3>
            {agent.footerText && (
              <p className="text-[10px] text-slate-400 max-w-md mx-auto mt-4 leading-normal">{agent.footerText}</p>
            )}
          </div>

          <div className="text-[9px] text-slate-400 mt-auto border-t pt-6">
            <span>Itinerary generated securely by Jaarny Studio AI. © 2026.</span>
          </div>
        </div>

      </div>

    </div>
  );
}
