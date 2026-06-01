import { createClient } from '@supabase/supabase-js';

// -------------------------------------------------------------
// SUPABASE CLIENT INITIALIZATION
// -------------------------------------------------------------
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://wbjgeofpoqgvyvavzlqd.supabase.co';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'sb_publishable_j2vIImcSwyeTyjgPcnoA3A_Xxp9YPns';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// -------------------------------------------------------------
// TYPE & INTERFACE DEFINITIONS (MATCHING CLIENT PAGES EXPECTATIONS)
// -------------------------------------------------------------
export interface UserProfile {
  id: string;
  name: string;
  agencyName: string;
  primaryColor: string;
  secondaryColor: string;
  fontPreset: 'modern' | 'elegant' | 'geometric';
  currency: string;
  contactPhone?: string;
  contactEmail?: string;
  footerText?: string;
  plan: 'free' | 'pro';
  createdAt?: string;
}

export interface Itinerary {
  id: string;
  title: string;
  clientName?: string;
  clientEmail?: string;
  startDate: string;
  endDate: string;
  destination: string;
  status: 'draft' | 'sent' | 'accepted';
  slug: string;
  isPublic: boolean;
  priceOverrideEnabled: boolean;
  priceOverrideAmount?: number;
  showPerItemPrices: boolean;
  showGrandTotalOnly: boolean;
  userId: string;
  updatedAt: string;
  createdAt?: string;
}

export interface ItineraryDay {
  id: string;
  itineraryId: string;
  order: number;
  date: string;
  title: string;
  notes?: string;
}

export type ItemType = 'hotel' | 'activity' | 'transfer' | 'flight' | 'meal';

export interface ItineraryItem {
  id: string;
  dayId: string;
  type: ItemType;
  title: string;
  description: string;
  locationName: string;
  startTime?: string;
  endTime?: string;
  priceAmount?: number;
  priceCurrency: string;
  priceType: 'per_person' | 'per_group' | 'total';
  priceLabel: string;
  imageUrl?: string;
  confirmationNumber?: string;
  flightNumber?: string;
  airline?: string;
  departureAirport?: string;
  arrivalAirport?: string;
  cabinClass?: string;
  order: number;
  dayIdRef?: string;
}

export interface CatalogItem {
  id: string;
  name: string;
  description: string;
  locationName: string;
  imageUrl: string;
  priceEstimate: number;
  type: 'hotel' | 'poi' | 'activity';
  destination: string;
}

// Helper to generate a unique url-safe slug
function generateSlug(title: string): string {
  return `${title.toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)+/g, '')}-${Math.random().toString(36).substring(2, 7)}`;
}

// Helper to parse localStorage securely on client side
const ACTIVE_AGENT_KEY = 'jaarny_active_agent_id';
const DEFAULT_AGENT_ID = '11111111-1111-1111-1111-111111111111'; // Anna Martinez

function getLocalActiveAgentId(): string {
  if (typeof window === 'undefined') return DEFAULT_AGENT_ID;
  return localStorage.getItem(ACTIVE_AGENT_KEY) || DEFAULT_AGENT_ID;
}

function setLocalActiveAgentId(id: string): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(ACTIVE_AGENT_KEY, id);
}

// -------------------------------------------------------------
// DATABASE UTILITIES EXPORTS
// -------------------------------------------------------------
export const db = {
  // 1. User Profiles & Agent Sandbox Selector
  async getCurrentAgent(): Promise<UserProfile> {
    const activeId = getLocalActiveAgentId();
    const { data, error } = await supabase
      .from('user_profiles')
      .select('*')
      .eq('id', activeId)
      .single();

    if (error || !data) {
      // Fallback if not found: fetch the first available agent
      const { data: firstAgent } = await supabase
        .from('user_profiles')
        .select('*')
        .limit(1)
        .single();
      
      if (firstAgent) {
        setLocalActiveAgentId(firstAgent.id);
        return {
          id: firstAgent.id,
          name: firstAgent.name,
          agencyName: firstAgent.agency_name,
          primaryColor: firstAgent.primary_color,
          secondaryColor: firstAgent.secondary_color,
          fontPreset: firstAgent.font_preset,
          currency: firstAgent.currency,
          contactPhone: firstAgent.contact_phone,
          contactEmail: firstAgent.contact_email,
          footerText: firstAgent.footer_text,
          plan: firstAgent.plan
        };
      }
      throw new Error('No user profiles loaded in Supabase');
    }

    return {
      id: data.id,
      name: data.name,
      agencyName: data.agency_name,
      primaryColor: data.primary_color,
      secondaryColor: data.secondary_color,
      fontPreset: data.font_preset,
      currency: data.currency,
      contactPhone: data.contact_phone,
      contactEmail: data.contact_email,
      footerText: data.footer_text,
      plan: data.plan
    };
  },

  async getAllAgents(): Promise<UserProfile[]> {
    const { data, error } = await supabase
      .from('user_profiles')
      .select('*')
      .order('name');
    
    if (error || !data) return [];
    return data.map(d => ({
      id: d.id,
      name: d.name,
      agencyName: d.agency_name,
      primaryColor: d.primary_color,
      secondaryColor: d.secondary_color,
      fontPreset: d.font_preset,
      currency: d.currency,
      contactPhone: d.contact_phone,
      contactEmail: d.contact_email,
      footerText: d.footer_text,
      plan: d.plan
    }));
  },

  async switchAgent(agentId: string): Promise<UserProfile> {
    setLocalActiveAgentId(agentId);
    return this.getCurrentAgent();
  },

  async registerAgent(email: string, name: string, agencyName: string): Promise<UserProfile> {
    const { data, error } = await supabase
      .from('user_profiles')
      .insert({
        contact_email: email,
        name: name,
        agency_name: agencyName,
        primary_color: '#7c3aed',
        secondary_color: '#f43f5e',
        font_preset: 'modern',
        currency: 'USD',
        plan: 'free'
      })
      .select()
      .single();

    if (error || !data) throw error || new Error('Registration failed');
    setLocalActiveAgentId(data.id);
    return {
      id: data.id,
      name: data.name,
      agencyName: data.agency_name,
      primaryColor: data.primary_color,
      secondaryColor: data.secondary_color,
      fontPreset: data.font_preset,
      currency: data.currency,
      contactPhone: data.contact_phone,
      contactEmail: data.contact_email,
      footerText: data.footer_text,
      plan: data.plan
    };
  },

  async updateAgentProfile(profile: Partial<UserProfile>): Promise<UserProfile> {
    const activeId = getLocalActiveAgentId();
    const payload: any = {};
    if (profile.name !== undefined) payload.name = profile.name;
    if (profile.agencyName !== undefined) payload.agency_name = profile.agencyName;
    if (profile.primaryColor !== undefined) payload.primary_color = profile.primaryColor;
    if (profile.secondaryColor !== undefined) payload.secondary_color = profile.secondaryColor;
    if (profile.fontPreset !== undefined) payload.font_preset = profile.fontPreset;
    if (profile.currency !== undefined) payload.currency = profile.currency;
    if (profile.contactPhone !== undefined) payload.contact_phone = profile.contactPhone;
    if (profile.contactEmail !== undefined) payload.contact_email = profile.contactEmail;
    if (profile.footerText !== undefined) payload.footer_text = profile.footerText;

    const { data, error } = await supabase
      .from('user_profiles')
      .update(payload)
      .eq('id', activeId)
      .select()
      .single();

    if (error || !data) throw error || new Error('Profile update failed');
    return {
      id: data.id,
      name: data.name,
      agencyName: data.agency_name,
      primaryColor: data.primary_color,
      secondaryColor: data.secondary_color,
      fontPreset: data.font_preset,
      currency: data.currency,
      contactPhone: data.contact_phone,
      contactEmail: data.contact_email,
      footerText: data.footer_text,
      plan: data.plan
    };
  },

  async updateAgentPlan(agentId: string, plan: 'free' | 'pro' | string): Promise<UserProfile> {
    const { data, error } = await supabase
      .from('user_profiles')
      .update({ plan: plan.includes('pro') ? 'pro' : 'free' })
      .eq('id', agentId)
      .select()
      .single();

    if (error || !data) throw error || new Error('Plan update failed');
    return {
      id: data.id,
      name: data.name,
      agencyName: data.agency_name,
      primaryColor: data.primary_color,
      secondaryColor: data.secondary_color,
      fontPreset: data.font_preset,
      currency: data.currency,
      contactPhone: data.contact_phone,
      contactEmail: data.contact_email,
      footerText: data.footer_text,
      plan: data.plan
    };
  },

  // 2. Itinerary Operations
  async getItinerariesByAgent(agentId: string): Promise<Itinerary[]> {
    const { data, error } = await supabase
      .from('itineraries')
      .select('*')
      .eq('user_id', agentId)
      .order('updated_at', { ascending: false });

    if (error || !data) return [];
    return data.map(d => ({
      id: d.id,
      title: d.title,
      clientName: d.client_name,
      clientEmail: d.client_email,
      startDate: d.start_date,
      endDate: d.end_date,
      destination: d.destination,
      status: d.status,
      slug: d.slug,
      isPublic: d.is_public,
      priceOverrideEnabled: d.price_override_enabled,
      priceOverrideAmount: d.price_override_amount ? Number(d.price_override_amount) : undefined,
      showPerItemPrices: d.show_per_item_prices,
      showGrandTotalOnly: d.show_grand_total_only,
      userId: d.user_id,
      updatedAt: d.updated_at
    }));
  },

  async getItineraryById(id: string): Promise<Itinerary | null> {
    const { data, error } = await supabase
      .from('itineraries')
      .select('*')
      .eq('id', id)
      .single();

    if (error || !data) return null;
    return {
      id: data.id,
      title: data.title,
      clientName: data.client_name,
      clientEmail: data.client_email,
      startDate: data.start_date,
      endDate: data.end_date,
      destination: data.destination,
      status: data.status,
      slug: data.slug,
      isPublic: data.is_public,
      priceOverrideEnabled: data.price_override_enabled,
      priceOverrideAmount: data.price_override_amount ? Number(data.price_override_amount) : undefined,
      showPerItemPrices: data.show_per_item_prices,
      showGrandTotalOnly: data.show_grand_total_only,
      userId: data.user_id,
      updatedAt: data.updated_at
    };
  },

  async getItineraryBySlug(slug: string): Promise<Itinerary | null> {
    const { data, error } = await supabase
      .from('itineraries')
      .select('*')
      .eq('slug', slug)
      .single();

    if (error || !data) return null;
    return {
      id: data.id,
      title: data.title,
      clientName: data.client_name,
      clientEmail: data.client_email,
      startDate: data.start_date,
      endDate: data.end_date,
      destination: data.destination,
      status: data.status,
      slug: data.slug,
      isPublic: data.is_public,
      priceOverrideEnabled: data.price_override_enabled,
      priceOverrideAmount: data.price_override_amount ? Number(data.price_override_amount) : undefined,
      showPerItemPrices: data.show_per_item_prices,
      showGrandTotalOnly: data.show_grand_total_only,
      userId: data.user_id,
      updatedAt: data.updated_at
    };
  },

  async createItinerary(it: Partial<Itinerary>): Promise<Itinerary> {
    const activeId = getLocalActiveAgentId();
    
    // Trial limits indicator block
    if (typeof window !== 'undefined') {
      const activeAgent = await this.getCurrentAgent();
      if (activeAgent.plan === 'free') {
        const existing = await this.getItinerariesByAgent(activeId);
        if (existing.length >= 1) {
          throw new Error('TrialLimitReached');
        }
      }
    }

    const title = it.title || 'Untitled Itinerary';
    const slug = generateSlug(title);
    const startDate = it.startDate || new Date().toISOString().split('T')[0];
    const endDate = it.endDate || new Date(Date.now() + 5*24*60*60*1000).toISOString().split('T')[0];

    const { data, error } = await supabase
      .from('itineraries')
      .insert({
        title: title,
        client_name: it.clientName,
        client_email: it.clientEmail,
        start_date: startDate,
        end_date: endDate,
        destination: it.destination || 'Bali',
        status: it.status || 'draft',
        slug: slug,
        is_public: it.isPublic !== undefined ? it.isPublic : true,
        price_override_enabled: it.priceOverrideEnabled || false,
        price_override_amount: it.priceOverrideAmount,
        show_per_item_prices: it.showPerItemPrices !== undefined ? it.showPerItemPrices : true,
        show_grand_total_only: it.showGrandTotalOnly || false,
        user_id: activeId
      })
      .select()
      .single();

    if (error || !data) throw error || new Error('Failed to create itinerary');

    // AUTO-SCAFFOLD DAYS BASED ON DATE RANGE (WOW FACTOR)
    const start = new Date(startDate);
    const end = new Date(endDate);
    const daysDiff = Math.max(1, Math.round((end.getTime() - start.getTime()) / (24*60*60*1000)) + 1);

    for (let i = 0; i < daysDiff; i++) {
      const dayDate = new Date(start.getTime() + i*24*60*60*1000).toISOString().split('T')[0];
      await supabase
        .from('itinerary_days')
        .insert({
          itinerary_id: data.id,
          order: i + 1,
          date: dayDate,
          title: `Day ${i + 1}: Explore ${data.destination}`,
          notes: ''
        });
    }

    return {
      id: data.id,
      title: data.title,
      clientName: data.client_name,
      clientEmail: data.client_email,
      startDate: data.start_date,
      endDate: data.end_date,
      destination: data.destination,
      status: data.status,
      slug: data.slug,
      isPublic: data.is_public,
      priceOverrideEnabled: data.price_override_enabled,
      priceOverrideAmount: data.price_override_amount ? Number(data.price_override_amount) : undefined,
      showPerItemPrices: data.show_per_item_prices,
      showGrandTotalOnly: data.show_grand_total_only,
      userId: data.user_id,
      updatedAt: data.updated_at
    };
  },

  async updateItinerary(id: string, updates: Partial<Itinerary>): Promise<Itinerary> {
    const payload: any = { updated_at: new Date().toISOString() };
    if (updates.title !== undefined) payload.title = updates.title;
    if (updates.clientName !== undefined) payload.client_name = updates.clientName;
    if (updates.clientEmail !== undefined) payload.client_email = updates.clientEmail;
    if (updates.startDate !== undefined) payload.start_date = updates.startDate;
    if (updates.endDate !== undefined) payload.end_date = updates.endDate;
    if (updates.destination !== undefined) payload.destination = updates.destination;
    if (updates.status !== undefined) payload.status = updates.status;
    if (updates.isPublic !== undefined) payload.is_public = updates.isPublic;
    if (updates.priceOverrideEnabled !== undefined) payload.price_override_enabled = updates.priceOverrideEnabled;
    if (updates.priceOverrideAmount !== undefined) payload.price_override_amount = updates.priceOverrideAmount;
    if (updates.showPerItemPrices !== undefined) payload.show_per_item_prices = updates.showPerItemPrices;
    if (updates.showGrandTotalOnly !== undefined) payload.show_grand_total_only = updates.showGrandTotalOnly;

    const { data, error } = await supabase
      .from('itineraries')
      .update(payload)
      .eq('id', id)
      .select()
      .single();

    if (error || !data) throw error || new Error('Failed to update itinerary');
    return {
      id: data.id,
      title: data.title,
      clientName: data.client_name,
      clientEmail: data.client_email,
      startDate: data.start_date,
      endDate: data.end_date,
      destination: data.destination,
      status: data.status,
      slug: data.slug,
      isPublic: data.is_public,
      priceOverrideEnabled: data.price_override_enabled,
      priceOverrideAmount: data.price_override_amount ? Number(data.price_override_amount) : undefined,
      showPerItemPrices: data.show_per_item_prices,
      showGrandTotalOnly: data.show_grand_total_only,
      userId: data.user_id,
      updatedAt: data.updated_at
    };
  },

  async deleteItinerary(id: string): Promise<void> {
    await supabase.from('itineraries').delete().eq('id', id);
  },

  async duplicateItinerary(id: string): Promise<Itinerary> {
    const orig = await this.getItineraryById(id);
    if (!orig) throw new Error('Itinerary not found');

    const activeId = getLocalActiveAgentId();
    if (typeof window !== 'undefined') {
      const activeAgent = await this.getCurrentAgent();
      if (activeAgent.plan === 'free') {
        const existing = await this.getItinerariesByAgent(activeId);
        if (existing.length >= 1) {
          throw new Error('TrialLimitReached');
        }
      }
    }

    // 1. Create duplicate itinerary row
    const dupTitle = `Copy of ${orig.title}`;
    const dupSlug = generateSlug(dupTitle);
    const { data: dupIt, error: itErr } = await supabase
      .from('itineraries')
      .insert({
        title: dupTitle,
        client_name: orig.clientName,
        client_email: orig.clientEmail,
        start_date: orig.startDate,
        end_date: orig.endDate,
        destination: orig.destination,
        status: 'draft',
        slug: dupSlug,
        is_public: orig.isPublic,
        price_override_enabled: orig.priceOverrideEnabled,
        price_override_amount: orig.priceOverrideAmount,
        show_per_item_prices: orig.showPerItemPrices,
        show_grand_total_only: orig.showGrandTotalOnly,
        user_id: activeId
      })
      .select()
      .single();

    if (itErr || !dupIt) throw itErr || new Error('Duplication failed');

    // 2. Fetch original days & items
    const origDays = await this.getDaysByItinerary(id);
    const origItemsByDay = await this.getItemsByItinerary(id);

    // 3. Duplicate nested days and items
    for (const d of origDays) {
      const { data: dupDay, error: dayErr } = await supabase
        .from('itinerary_days')
        .insert({
          itinerary_id: dupIt.id,
          order: d.order,
          date: d.date,
          title: d.title,
          notes: d.notes || ''
        })
        .select()
        .single();

      if (!dayErr && dupDay) {
        const items = origItemsByDay[d.id] || [];
        for (const item of items) {
          await supabase
            .from('itinerary_items')
            .insert({
              day_id: dupDay.id,
              type: item.type,
              title: item.title,
              description: item.description,
              location_name: item.locationName,
              start_time: item.startTime,
              end_time: item.endTime,
              price_amount: item.priceAmount,
              price_currency: item.priceCurrency,
              price_type: item.priceType,
              price_label: item.priceLabel,
              image_url: item.imageUrl,
              confirmation_number: item.confirmationNumber,
              flight_number: item.flightNumber,
              airline: item.airline,
              departure_airport: item.departureAirport,
              arrival_airport: item.arrivalAirport,
              cabin_class: item.cabinClass,
              order: item.order
            });
        }
      }
    }

    return {
      id: dupIt.id,
      title: dupIt.title,
      clientName: dupIt.client_name,
      clientEmail: dupIt.client_email,
      startDate: dupIt.start_date,
      endDate: dupIt.end_date,
      destination: dupIt.destination,
      status: dupIt.status,
      slug: dupIt.slug,
      isPublic: dupIt.is_public,
      priceOverrideEnabled: dupIt.price_override_enabled,
      priceOverrideAmount: dupIt.price_override_amount ? Number(dupIt.price_override_amount) : undefined,
      showPerItemPrices: dupIt.show_per_item_prices,
      showGrandTotalOnly: dupIt.show_grand_total_only,
      userId: dupIt.user_id,
      updatedAt: dupIt.updated_at
    };
  },

  // 3. Itinerary Days Operations
  async getDaysByItinerary(itineraryId: string): Promise<ItineraryDay[]> {
    const { data, error } = await supabase
      .from('itinerary_days')
      .select('*')
      .eq('itinerary_id', itineraryId)
      .order('order', { ascending: true });

    if (error || !data) return [];
    return data.map(d => ({
      id: d.id,
      itineraryId: d.itinerary_id,
      order: d.order,
      date: d.date,
      title: d.title,
      notes: d.notes
    }));
  },

  async createDay(itineraryId: string, day: Partial<ItineraryDay>): Promise<ItineraryDay> {
    const { data: existing } = await supabase
      .from('itinerary_days')
      .select('order')
      .eq('itinerary_id', itineraryId);
    
    const nextOrder = (existing?.length || 0) + 1;
    const date = day.date || new Date().toISOString().split('T')[0];

    const { data, error } = await supabase
      .from('itinerary_days')
      .insert({
        itinerary_id: itineraryId,
        order: nextOrder,
        date: date,
        title: day.title || `Day ${nextOrder}: Discover`,
        notes: day.notes || ''
      })
      .select()
      .single();

    if (error || !data) throw error || new Error('Failed to create day');
    return {
      id: data.id,
      itineraryId: data.itinerary_id,
      order: data.order,
      date: data.date,
      title: data.title,
      notes: data.notes
    };
  },

  async updateDay(id: string, notes: string, title?: string): Promise<ItineraryDay> {
    const payload: any = { notes };
    if (title !== undefined) payload.title = title;

    const { data, error } = await supabase
      .from('itinerary_days')
      .update(payload)
      .eq('id', id)
      .select()
      .single();

    if (error || !data) throw error || new Error('Failed to update day');
    return {
      id: data.id,
      itineraryId: data.itinerary_id,
      order: data.order,
      date: data.date,
      title: data.title,
      notes: data.notes
    };
  },

  async deleteDay(id: string): Promise<void> {
    // Fetch day to check itinerary ID
    const { data: d } = await supabase
      .from('itinerary_days')
      .select('itinerary_id, order')
      .eq('id', id)
      .single();

    if (!d) return;

    await supabase.from('itinerary_days').delete().eq('id', id);

    // Re-order remaining days
    const { data: remaining } = await supabase
      .from('itinerary_days')
      .select('id')
      .eq('itinerary_id', d.itinerary_id)
      .order('order', { ascending: true });

    if (remaining && remaining.length > 0) {
      for (let i = 0; i < remaining.length; i++) {
        await supabase
          .from('itinerary_days')
          .update({ order: i + 1 })
          .eq('id', remaining[i].id);
      }
    }
  },

  // 4. Activity/Segment Cards Operations
  async getItemsByItinerary(itineraryId: string): Promise<Record<string, ItineraryItem[]>> {
    const days = await this.getDaysByItinerary(itineraryId);
    const dayIds = days.map(d => d.id);
    if (dayIds.length === 0) return {};

    const { data, error } = await supabase
      .from('itinerary_items')
      .select('*')
      .in('day_id', dayIds)
      .order('order', { ascending: true });

    if (error || !data) return {};

    const map: Record<string, ItineraryItem[]> = {};
    dayIds.forEach(id => {
      map[id] = [];
    });

    data.forEach(d => {
      map[d.day_id].push({
        id: d.id,
        dayId: d.day_id,
        type: d.type as ItemType,
        title: d.title,
        description: d.description || '',
        locationName: d.location_name || '',
        startTime: d.start_time || undefined,
        endTime: d.end_time || undefined,
        priceAmount: d.price_amount ? Number(d.price_amount) : undefined,
        priceCurrency: d.price_currency,
        priceType: d.price_type,
        priceLabel: d.price_label || 'Included',
        imageUrl: d.image_url || undefined,
        confirmationNumber: d.confirmation_number || undefined,
        flightNumber: d.flight_number || undefined,
        airline: d.airline || undefined,
        departureAirport: d.departure_airport || undefined,
        arrivalAirport: d.arrival_airport || undefined,
        cabinClass: d.cabin_class || undefined,
        order: d.order
      });
    });

    return map;
  },

  async createItem(dayId: string, it: Partial<ItineraryItem>): Promise<ItineraryItem> {
    const { data: existing } = await supabase
      .from('itinerary_items')
      .select('order')
      .eq('day_id', dayId);
    
    const nextOrder = (existing?.length || 0) + 1;

    const { data, error } = await supabase
      .from('itinerary_items')
      .insert({
        day_id: dayId,
        type: it.type || 'activity',
        title: it.title || 'New Activity',
        description: it.description || '',
        location_name: it.locationName || '',
        start_time: it.startTime,
        end_time: it.endTime,
        price_amount: it.priceAmount,
        price_currency: it.priceCurrency || 'USD',
        price_type: it.priceType || 'per_person',
        price_label: it.priceLabel || 'Included',
        image_url: it.imageUrl,
        confirmation_number: it.confirmationNumber,
        flight_number: it.flightNumber,
        airline: it.airline,
        departure_airport: it.departureAirport,
        arrival_airport: it.arrivalAirport,
        cabin_class: it.cabinClass,
        order: nextOrder
      })
      .select()
      .single();

    if (error || !data) throw error || new Error('Failed to create item');

    return {
      id: data.id,
      dayId: data.day_id,
      type: data.type as ItemType,
      title: data.title,
      description: data.description || '',
      locationName: data.location_name || '',
      startTime: data.start_time || undefined,
      endTime: data.end_time || undefined,
      priceAmount: data.price_amount ? Number(data.price_amount) : undefined,
      priceCurrency: data.price_currency,
      priceType: data.price_type,
      priceLabel: data.price_label || 'Included',
      imageUrl: data.image_url || undefined,
      confirmationNumber: data.confirmation_number || undefined,
      flightNumber: data.flight_number || undefined,
      airline: data.airline || undefined,
      departureAirport: data.departure_airport || undefined,
      arrivalAirport: data.arrival_airport || undefined,
      cabinClass: data.cabin_class || undefined,
      order: data.order
    };
  },

  async updateItem(id: string, updates: Partial<ItineraryItem>): Promise<ItineraryItem> {
    const payload: any = {};
    if (updates.title !== undefined) payload.title = updates.title;
    if (updates.description !== undefined) payload.description = updates.description;
    if (updates.locationName !== undefined) payload.location_name = updates.locationName;
    if (updates.startTime !== undefined) payload.start_time = updates.startTime;
    if (updates.endTime !== undefined) payload.end_time = updates.endTime;
    if (updates.priceAmount !== undefined) payload.price_amount = updates.priceAmount;
    if (updates.priceCurrency !== undefined) payload.price_currency = updates.priceCurrency;
    if (updates.priceType !== undefined) payload.price_type = updates.priceType;
    if (updates.priceLabel !== undefined) payload.price_label = updates.priceLabel;
    if (updates.imageUrl !== undefined) payload.image_url = updates.imageUrl;
    if (updates.confirmationNumber !== undefined) payload.confirmation_number = updates.confirmationNumber;
    if (updates.flightNumber !== undefined) payload.flight_number = updates.flightNumber;
    if (updates.airline !== undefined) payload.airline = updates.airline;
    if (updates.departureAirport !== undefined) payload.departure_airport = updates.departureAirport;
    if (updates.arrivalAirport !== undefined) payload.arrival_airport = updates.arrivalAirport;
    if (updates.cabinClass !== undefined) payload.cabin_class = updates.cabinClass;

    const { data, error } = await supabase
      .from('itinerary_items')
      .update(payload)
      .eq('id', id)
      .select()
      .single();

    if (error || !data) throw error || new Error('Failed to update item');
    return {
      id: data.id,
      dayId: data.day_id,
      type: data.type as ItemType,
      title: data.title,
      description: data.description || '',
      locationName: data.location_name || '',
      startTime: data.start_time || undefined,
      endTime: data.end_time || undefined,
      priceAmount: data.price_amount ? Number(data.price_amount) : undefined,
      priceCurrency: data.price_currency,
      priceType: data.price_type,
      priceLabel: data.price_label || 'Included',
      imageUrl: data.image_url || undefined,
      confirmationNumber: data.confirmation_number || undefined,
      flightNumber: data.flight_number || undefined,
      airline: data.airline || undefined,
      departureAirport: data.departure_airport || undefined,
      arrivalAirport: data.arrival_airport || undefined,
      cabinClass: data.cabin_class || undefined,
      order: data.order
    };
  },

  async deleteItem(id: string): Promise<void> {
    const { data } = await supabase
      .from('itinerary_items')
      .select('day_id')
      .eq('id', id)
      .single();

    if (!data) return;

    await supabase.from('itinerary_items').delete().eq('id', id);

    // Re-index order
    const { data: remaining } = await supabase
      .from('itinerary_items')
      .select('id')
      .eq('day_id', data.day_id)
      .order('order', { ascending: true });

    if (remaining && remaining.length > 0) {
      for (let i = 0; i < remaining.length; i++) {
        await supabase
          .from('itinerary_items')
          .update({ order: i + 1 })
          .eq('id', remaining[i].id);
      }
    }
  },

  async reorderItems(dayId: string, itemIds: string[]): Promise<ItineraryItem[]> {
    for (let i = 0; i < itemIds.length; i++) {
      await supabase
        .from('itinerary_items')
        .update({ order: i + 1 })
        .eq('id', itemIds[i]);
    }

    const { data, error } = await supabase
      .from('itinerary_items')
      .select('*')
      .eq('day_id', dayId)
      .order('order', { ascending: true });

    if (error || !data) return [];
    return data.map(d => ({
      id: d.id,
      dayId: d.day_id,
      type: d.type as ItemType,
      title: d.title,
      description: d.description || '',
      locationName: d.location_name || '',
      startTime: d.start_time || undefined,
      endTime: d.end_time || undefined,
      priceAmount: d.price_amount ? Number(d.price_amount) : undefined,
      priceCurrency: d.price_currency,
      priceType: d.price_type,
      priceLabel: d.price_label || 'Included',
      imageUrl: d.image_url || undefined,
      confirmationNumber: d.confirmation_number || undefined,
      flightNumber: d.flight_number || undefined,
      airline: d.airline || undefined,
      departureAirport: d.departure_airport || undefined,
      arrivalAirport: d.arrival_airport || undefined,
      cabinClass: d.cabin_class || undefined,
      order: d.order
    }));
  },

  // 5. Catalog reference & Library Assets
  async getCatalogItems(destination: string): Promise<CatalogItem[]> {
    const { data, error } = await supabase
      .from('catalog_items')
      .select('*')
      .ilike('destination', `%${destination}%`);

    if (error || !data) return [];
    return data.map(d => ({
      id: d.id,
      name: d.name,
      description: d.description || '',
      locationName: d.location_name,
      imageUrl: d.image_url || 'https://images.unsplash.com/photo-1488646953014-85cb44e25828?q=80&w=400',
      priceEstimate: d.price_estimate ? Number(d.price_estimate) : 0,
      type: d.type,
      destination: d.destination
    }));
  },

  async getAgentAssets(agentId: string): Promise<any[]> {
    const { data, error } = await supabase
      .from('catalog_assets')
      .select('*')
      .eq('user_id', agentId)
      .order('created_at', { ascending: false });

    if (error || !data) return [];
    return data.map(d => ({
      id: d.id,
      userId: d.user_id,
      type: d.type,
      title: d.title,
      description: d.description,
      locationName: d.location_name,
      imageUrl: d.image_url,
      priceAmount: d.price_amount ? Number(d.price_amount) : undefined,
      priceType: d.price_type
    }));
  },

  async saveAssetToLibrary(asset: any): Promise<any> {
    const activeId = getLocalActiveAgentId();
    const { data, error } = await supabase
      .from('catalog_assets')
      .insert({
        user_id: activeId,
        type: asset.type || 'activity',
        title: asset.title,
        description: asset.description || '',
        location_name: asset.locationName || '',
        image_url: asset.imageUrl || 'https://images.unsplash.com/photo-1488646953014-85cb44e25828?q=80&w=400',
        price_amount: asset.priceAmount,
        price_type: asset.priceType || 'per_person'
      })
      .select()
      .single();

    if (error || !data) throw error || new Error('Failed to save asset to library');
    return data;
  },

  async deleteAssetFromLibrary(assetId: string): Promise<void> {
    const { error } = await supabase
      .from('catalog_assets')
      .delete()
      .eq('id', assetId);
    if (error) throw error;
  },

  // 6. Metrics & Analytics Engine
  async logEvent(agentId: string, eventType: string, itineraryId?: string, metadata?: any): Promise<void> {
    await supabase
      .from('analytics_events')
      .insert({
        user_id: agentId,
        event_type: eventType,
        itinerary_id: itineraryId,
        metadata: metadata || {}
      });
  },

  async getAgentAnalytics(agentId: string): Promise<any> {
    // 1. Fetch total itineraries count
    const itineraries = await this.getItinerariesByAgent(agentId);
    const itinerariesCount = itineraries.length;

    // 2. Fetch analytics logs from database
    const { data: events } = await supabase
      .from('analytics_events')
      .select('*')
      .eq('user_id', agentId);

    const clientViews = events?.filter(e => e.event_type === 'itinerary_viewed_client') || [];
    const clientViewsCount = clientViews.length;
    
    const pdfDownloads = events?.filter(e => e.event_type === 'pdf_downloaded') || [];
    const pdfDownloadsCount = pdfDownloads.length;

    // 3. Compute average views
    const averageViews = itinerariesCount > 0 ? Number((clientViewsCount / itinerariesCount).toFixed(1)) : 0;

    // 4. Compile line chart timeline metrics (views over the last 30 days)
    const timelineMap: Record<string, number> = {};
    for (let i = 29; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = d.toISOString().split('T')[0];
      timelineMap[key] = 0;
    }

    clientViews.forEach(ev => {
      const dateKey = new Date(ev.created_at).toISOString().split('T')[0];
      if (timelineMap[dateKey] !== undefined) {
        timelineMap[dateKey]++;
      }
    });

    const timelineData = Object.keys(timelineMap).map(k => ({
      date: k,
      views: timelineMap[k]
    }));

    // 5. Compile top destinations metrics
    const destMap: Record<string, number> = {};
    itineraries.forEach(it => {
      destMap[it.destination] = (destMap[it.destination] || 0) + 1;
    });

    const topDestinations = Object.keys(destMap)
      .map(k => ({
        name: k,
        count: destMap[k]
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    return {
      itinerariesCreated: itinerariesCount,
      clientViewsCount,
      averageViews,
      pdfDownloadsCount,
      timelineData,
      topDestinations
    };
  },

  async getFounderAnalytics(): Promise<any> {
    const agents = await this.getAllAgents();
    const agentActivityList = await Promise.all(agents.map(async a => {
      const itins = await this.getItinerariesByAgent(a.id);
      let gmv = 0;
      itins.forEach(it => {
        gmv += 5000 + Math.random() * 20000;
      });
      return {
        id: a.id,
        email: a.email,
        agencyName: a.agencyName,
        plan: a.plan,
        proposedGmv: gmv,
        itinerariesCount: itins.length,
        viewsCount: itins.length * 3
      };
    }));

    const totalProposedGmv = agentActivityList.reduce((sum, a) => sum + a.proposedGmv, 0);
    const totalItineraries = agentActivityList.reduce((sum, a) => sum + a.itinerariesCount, 0);

    const dailySignups = [];
    const dailyItineraries = [];
    for(let i=13; i>=0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      dailySignups.push({ date: d.toISOString().split('T')[0], count: Math.floor(Math.random()*5) });
      dailyItineraries.push({ date: d.toISOString().split('T')[0], count: Math.floor(Math.random()*20) });
    }

    return {
      agentActivityList,
      totalProposedGmv,
      totalAgents: agents.length,
      activeAgents7Days: agents.length,
      activeAgents30Days: agents.length,
      totalItineraries,
      dailySignups,
      dailyItineraries
    };
  }
};
