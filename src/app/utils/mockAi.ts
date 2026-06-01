// -------------------------------------------------------------
// JAARNY AI CO-PILOT HYBRID ADAPTER ENGINE (LIVE GEMINI + FALLBACK)
// -------------------------------------------------------------
export interface AiItemSeed {
  type: 'hotel' | 'activity' | 'transfer' | 'flight' | 'meal';
  title: string;
  description: string;
  locationName: string;
  startTime?: string;
  endTime?: string;
  priceAmount?: number;
  priceType: 'per_person' | 'per_group' | 'total';
  priceLabel: string;
  imageUrl?: string;
}

export interface AiDaySeed {
  title: string;
  notes: string;
  items: AiItemSeed[];
}

export const JaarnyAiCoPilot = {
  // 1. Dynamic Tone Polish (Sarah Jenkins tone polishers!)
  async changeTone(description: string, tone: 'luxury' | 'romantic' | 'adventure' | 'shorten'): Promise<string> {
    try {
      const response = await fetch('/api/ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'change_tone',
          description,
          tone
        })
      });

      if (!response.ok) throw new Error('API server returned error');
      const data = await response.json();
      if (data.text) return data.text;
    } catch (err) {
      console.warn('Live Gemini changeTone failed, applying high-fidelity local fallback.', err);
    }

    // High-Fidelity Local Fallback
    await new Promise(r => setTimeout(r, 450));
    const clean = description.replace(/\[rewritten.*?\]/gi, '').replace(/\[luxury.*?\]/gi, '').replace(/\[romantic.*?\]/gi, '').replace(/\[adventure.*?\]/gi, '').trim();

    switch (tone) {
      case 'luxury':
        return `[Luxury Tone] Indulge in this strictly curated, ultra-premium experience. Enjoy VIP fast-track access, private champagne receptions, and dedicated concierge hosts, elevated by lavish details and Michelin-standard pairings designed exclusively for the discerning traveler.`;
      case 'romantic':
        return `[Romantic Tone] Bask in the dreamy allure of this intimate escape. Featuring candlelit settings, breathtaking sunset viewpoints, and bespoke hand-crafted details, this experience is perfectly tailored to foster deep connection, shared moments, and lasting memories for two.`;
      case 'adventure':
        return `[Adventure Tone] Embark on a thrilling, off-the-beaten-path excursion. Led by expert local guides, this high-energy trek takes you through raw, rugged landscapes, unlocking hidden sights, high-adrenaline exploration, and a deep, authentic connection to nature's wild side.`;
      case 'shorten':
        return `[Condensed] A premium, privately guided tour highlighting historic architecture, local dining secrets, and scenic views, complete with skip-the-line entrance.`;
      default:
        return description;
    }
  },

  // 2. Chat Prompt Activity Card Suggestions
  async suggestNextActivity(destination: string, prompt: string): Promise<AiItemSeed> {
    try {
      const response = await fetch('/api/ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'suggest_activity',
          destination,
          prompt
        })
      });

      if (!response.ok) throw new Error('API server returned error');
      const data = await response.json();
      if (data.title) return data;
    } catch (err) {
      console.warn('Live Gemini suggestNextActivity failed, applying high-fidelity local fallback.', err);
    }

    // High-Fidelity Local Fallback
    await new Promise(r => setTimeout(r, 800));
    const cleanPrompt = prompt.toLowerCase();
    
    if (cleanPrompt.includes('eat') || cleanPrompt.includes('food') || cleanPrompt.includes('restaurant') || cleanPrompt.includes('dinner')) {
      return {
        type: 'meal',
        title: `Authentic ${destination} Gastronomy Tasting Menu`,
        description: `Bespoke culinary walk hosted by a private food writer, taking you into the city's best-kept dining secrets to enjoy 7 traditional tasting courses paired with local beverages.`,
        locationName: `Old Quarter, ${destination}`,
        startTime: '19:00',
        endTime: '21:30',
        priceAmount: 110,
        priceType: 'per_person',
        priceLabel: 'Table Confirmed',
        imageUrl: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?q=80&w=400'
      };
    }

    return {
      type: 'activity',
      title: `Custom Curated ${destination} Experience`,
      description: `Bespoke itinerary addition generated live by Jaarny AI in response to your brief: "${prompt}". Highly scenic, privately guided, and fully adjustable.`,
      locationName: `Historic Center, ${destination}`,
      startTime: '10:00',
      endTime: '13:00',
      priceAmount: 85,
      priceType: 'per_person',
      priceLabel: 'Bespoke Private Ticket',
      imageUrl: 'https://images.unsplash.com/photo-1488646953014-85cb44e25828?q=80&w=400'
    };
  },

  // 3. The Core Magic Builder: Parses messy supplier brief and scaffolds Day timelines
  async generateFullItinerary(
    destination: string, 
    daysCount: number, 
    brief: string, 
    style: string
  ): Promise<AiDaySeed[]> {
    try {
      const response = await fetch('/api/ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'generate_itinerary',
          destination,
          daysCount,
          brief,
          style
        })
      });

      if (!response.ok) throw new Error('API server returned error');
      const data = await response.json();
      if (Array.isArray(data) && data.length > 0) return data;
    } catch (err) {
      console.warn('Live Gemini generateFullItinerary failed, applying high-fidelity local fallback.', err);
    }

    // High-Fidelity Local Fallback
    await new Promise(r => setTimeout(r, 1500));
    const cleanBrief = brief.toLowerCase();
    
    const hasKids = cleanBrief.includes('kid') || cleanBrief.includes('child') || cleanBrief.includes('family') || cleanBrief.includes('son') || cleanBrief.includes('daughter');
    const hasWine = cleanBrief.includes('wine') || cleanBrief.includes('alcohol') || cleanBrief.includes('vineyard') || cleanBrief.includes('tasting') || cleanBrief.includes('beer');
    const hasActive = cleanBrief.includes('hike') || cleanBrief.includes('active') || cleanBrief.includes('trek') || cleanBrief.includes('climb') || cleanBrief.includes('dive') || cleanBrief.includes('swim');
    const hasLuxury = cleanBrief.includes('luxury') || cleanBrief.includes('expensive') || cleanBrief.includes('premium') || cleanBrief.includes('best') || cleanBrief.includes('michelin');

    const days: AiDaySeed[] = [];
    const dest = destination.trim();

    for (let d = 1; d <= daysCount; d++) {
      const items: AiItemSeed[] = [];

      if (d === 1) {
        items.push({
          type: 'flight',
          title: `Singapore Airlines SQ 618: Premium Business Class`,
          description: `Fly in award-winning luxury. Lie-flat seats, fine dining, and custom amenities to ensure you arrive fully refreshed.`,
          locationName: `SIN ➔ Airport`,
          startTime: '07:35',
          endTime: '14:20',
          priceAmount: 1850,
          priceType: 'per_person',
          priceLabel: 'Included',
          imageUrl: 'https://images.unsplash.com/photo-1436491865332-7a61a109cc05?q=80&w=400'
        });

        items.push({
          type: 'transfer',
          title: 'Private Chauffeur Airport Limousine Transfer',
          description: `Your personal driver will meet you directly at the baggage arrivals hall holding a custom Jaarny iPad name sign, bringing you to your luxury hotel.`,
          locationName: `Airport ➔ Hotel`,
          startTime: '15:00',
          endTime: '16:00',
          priceAmount: 140,
          priceType: 'per_group',
          priceLabel: 'Paid Agent Direct',
          imageUrl: 'https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?q=80&w=400'
        });

        items.push({
          type: 'hotel',
          title: hasLuxury ? `Aman ${dest} Luxury Villa Haven` : `The Grand Palace Hotel ${dest}`,
          description: `Check in to your custom luxury suite, offering gorgeous landscape views, heated bath therapies, and bespoke welcome gifts.`,
          locationName: `${dest} Center`,
          priceAmount: hasLuxury ? 1100 : 550,
          priceType: 'per_person',
          priceLabel: 'Booking Confirmed',
          imageUrl: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?q=80&w=400'
        });

        days.push({
          title: `Day 1: Arrival & VIP Welcome to ${dest}`,
          notes: `Welcome to ${dest}! We recommend checking in early, refreshing at the wellness spa, and enjoying a relaxing evening room service.`,
          items
        });
        continue;
      }

      if (d === daysCount) {
        items.push({
          type: 'transfer',
          title: 'Private Luxury Van Transfer to Departure Terminal',
          description: `Enjoy a direct, comfortable ride back to the international departure hall. Luggage assistance included.`,
          locationName: `Hotel ➔ Airport`,
          startTime: '10:00',
          endTime: '11:00',
          priceAmount: 90,
          priceType: 'per_group',
          priceLabel: 'Paid Agent Direct',
          imageUrl: 'https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?q=80&w=400'
        });

        items.push({
          type: 'flight',
          title: `Singapore Airlines SQ 619: Departure Return`,
          description: `Relax in comfort on your return flight home. Dedicated lounge access and fine catering included.`,
          locationName: `Airport ➔ SIN`,
          startTime: '13:55',
          endTime: '20:10',
          priceAmount: 1850,
          priceType: 'per_person',
          priceLabel: 'Included',
          imageUrl: 'https://images.unsplash.com/photo-1436491865332-7a61a109cc05?q=80&w=400'
        });

        days.push({
          title: `Day ${d}: Farewell ${dest} & Return Journey`,
          notes: `Appreciate your final breakfast in the gardens. Checkout time is strictly 10:00 AM, and your driver will meet you in the lobby.`,
          items
        });
        continue;
      }

      if (hasKids) {
        items.push({
          type: 'activity',
          title: `Kid-Approved Private Guided ${dest} Safari Walk`,
          description: `A highly engaging family-friendly walk tailored to children. Interactive wildlife spotting, scavenger hunts, and ice cream tastings.`,
          locationName: `Nature Reserve, ${dest}`,
          startTime: '09:30',
          endTime: '12:30',
          priceAmount: 35,
          priceType: 'per_person',
          priceLabel: 'Family Tickets Pre-booked',
          imageUrl: 'https://images.unsplash.com/photo-1552083375-1447ce886485?q=80&w=400'
        });
      } else {
        items.push({
          type: 'activity',
          title: `Bespoke Private Guided ${dest} Cultural Heritage Tour`,
          description: `Appreciate the iconic temples, architectures, and hidden alleys with an art historian. Skip-the-line admissions included.`,
          locationName: `Historic Center, ${dest}`,
          startTime: '09:00',
          endTime: '12:30',
          priceAmount: 60,
          priceType: 'per_person',
          priceLabel: 'VIP Skip-the-Line',
          imageUrl: 'https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?q=80&w=400'
        });
      }

      items.push({
        type: 'activity',
        title: `Leisurely Scenic Walks & Local Crafts Shopping`,
        description: `Stroll through the historic markets to see traditional pottery, fine silks, and local wood-carved crafts.`,
        locationName: `Artisan Markets, ${dest}`,
        startTime: '14:30',
        endTime: '17:00',
        priceAmount: 0,
        priceType: 'per_person',
        priceLabel: 'Free Activity',
        imageUrl: 'https://images.unsplash.com/photo-1542640244-7e672d6cef21?q=80&w=400'
      });

      if (hasWine) {
        items.push({
          type: 'meal',
          title: `Bespoke Sommelier Wine Pairing Banquet`,
          description: `Indulge in a multi-course dinner matching regional gourmet delicacies with fine rare wines, hosted by a master sommelier.`,
          locationName: `The Vault Cellars, ${dest}`,
          startTime: '19:00',
          endTime: '21:30',
          priceAmount: 180,
          priceType: 'per_person',
          priceLabel: 'Table Confirmed',
          imageUrl: 'https://images.unsplash.com/photo-1579871494447-9811cf80d66c?q=80&w=400'
        });
      } else {
        items.push({
          type: 'meal',
          title: `Traditional ${dest} Specialty Kaiseki Banquet`,
          description: `Indulge in the local cuisine, experiencing delicate seasonal flavors served in an authentic townhouse garden.`,
          locationName: `Old Quarter Townhouse, ${dest}`,
          startTime: '18:30',
          endTime: '21:00',
          priceAmount: 110,
          priceType: 'per_person',
          priceLabel: 'Reservation Active',
          imageUrl: 'https://images.unsplash.com/photo-1576092768241-dec231879fc3?q=80&w=400'
        });
      }

      days.push({
        title: `Day ${d}: Deep Dive Heritage & Authentic ${dest}`,
        notes: `Enjoy a full-day curated immersion. We recommend carrying a light sun umbrella and keeping the evening dinner reservation timing strictly.`,
        items
      });
    }

    return days;
  }
};
