import { NextResponse } from 'next/server';

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const GEMINI_API_URL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${GEMINI_API_KEY}`;

// Helper to sanitize JSON response returned by LLM (stripping markdown ticks)
function sanitizeJsonString(str: string): string {
  return str
    .replace(/```json/gi, '')
    .replace(/```/g, '')
    .trim();
}

export async function POST(req: Request) {
  if (!GEMINI_API_KEY || GEMINI_API_KEY.trim() === '') {
    return NextResponse.json(
      { error: 'Gemini API Key is not configured in .env.local' },
      { status: 500 }
    );
  }

  try {
    const { action, destination, daysCount, brief, style, description, tone, prompt } = await req.json();

    // -------------------------------------------------------------
    // ACTION A: GENERATE FULL ITINERARY SCHEMA
    // -------------------------------------------------------------
    if (action === 'generate_itinerary') {
      const systemPrompt = `You are an expert high-end travel designer and itinerary architect for Jaarny, a premium B2B travel copilot.
Your job is to read a messy, real-world customer enquiry (chats, Hinglish notes, emails, bulletins) and scaffold a highly detailed, professional, structured itinerary.

Output MUST be a STRICT JSON array of days matching this exact structure:
[
  {
    "title": "Day 1: [Catchy Day Headline]",
    "notes": "[Important guidelines, weather tips, or advisor packing summaries for the client]",
    "items": [
      {
        "type": "flight" | "hotel" | "activity" | "transfer" | "meal",
        "title": "[Full card title, e.g. Singapore Airlines SQ 618: Premium Business Class]",
        "description": "[Deep, vivid, luxury-tinted description of this segment]",
        "locationName": "[Location address, terminal name, or city]",
        "startTime": "HH:MM",
        "endTime": "HH:MM",
        "priceAmount": 150,
        "priceType": "per_person" | "per_group" | "total",
        "priceLabel": "Included" | "Paid Agent Direct" | "Booking Reference: [Code]"
      }
    ]
  }
]

RULES:
1. You MUST generate exactly ${daysCount} days based on the request.
2. The destination is "${destination}". Keep all activities geographically realistic within this destination.
3. Day 1 MUST contain: 
   - A 'flight' card (realistic airline, departure/arrival codes matching the destination).
   - A 'transfer' card (VIP private car/shuttle transfer to hotel).
   - A 'hotel' card (a stunning luxury property).
4. The final day MUST contain:
   - A 'transfer' card back to airport.
   - A 'flight' return card.
5. In between, populate mid-days with rich activities (e.g. cultural landmarks, scenic walks, adventure, meals) matching the traveler's brief.
6. Look closely at the traveler's brief: "${brief}".
   - If they have kids or family, make activities kid-friendly and write "Kid-Approved" in titles.
   - If they want food/wine, add sommelier tastings, michelin stars, or kaiseki banquets.
   - If they prefer active adventure, add volcano hikes, diving, or safaris.
7. Return ONLY the raw JSON. Do NOT wrap the JSON inside markdown code blocks, do NOT write any introduction or summary. Just return the valid array starting with [ and ending with ].`;

      const response = await fetch(GEMINI_API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: systemPrompt }] }],
          generationConfig: {
            responseMimeType: 'application/json'
          }
        })
      });

      const data = await response.json();
      const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!text) throw new Error('Empty response from Gemini');

      const cleanJson = sanitizeJsonString(text);
      const parsed = JSON.parse(cleanJson);
      
      // Auto-inject gorgeous high-fidelity unsplash images based on activity types to look extremely premium!
      const defaultImages: Record<string, string> = {
        flight: 'https://images.unsplash.com/photo-1436491865332-7a61a109cc05?q=80&w=400',
        transfer: 'https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?q=80&w=400',
        hotel: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?q=80&w=400',
        meal: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?q=80&w=400',
        activity: 'https://images.unsplash.com/photo-1488646953014-85cb44e25828?q=80&w=400'
      };

      const coverPhotos: Record<string, string> = {
        kyoto: 'https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?q=80&w=400',
        bali: 'https://images.unsplash.com/photo-1537996194471-e657df975ab4?q=80&w=400',
        paris: 'https://images.unsplash.com/photo-1502602898657-3e91760cbb34?q=80&w=400',
        rajasthan: 'https://images.unsplash.com/photo-1524492449929-c42ab9f44edd?q=80&w=400'
      };

      parsed.forEach((day: any) => {
        day.items.forEach((item: any) => {
          if (!item.imageUrl) {
            if (item.type === 'activity' && coverPhotos[destination.toLowerCase()]) {
              item.imageUrl = coverPhotos[destination.toLowerCase()];
            } else {
              item.imageUrl = defaultImages[item.type] || defaultImages.activity;
            }
          }
        });
      });

      return NextResponse.json(parsed);
    }

    // -------------------------------------------------------------
    // ACTION B: DYNAMIC TONE POLISHER
    // -------------------------------------------------------------
    if (action === 'change_tone') {
      const systemPrompt = `You are a high-end luxury copywriter for travel brochures.
Your job is to rewrite the following travel segment description to match the requested tone: "${tone}".

Original description:
"${description}"

Tone Rules:
- "luxury": Elevate with premium adjectives ("Exclusive private access", "Michelin-caliber culinary craft", "Ultra-exclusive estate"). Make the client feel like royalty.
- "romantic": Infuse intimate, dreamy language ("Sun-kissed private terraces", "Candlelit ambient setups", "Memories to cherish for a lifetime"). Perfect for honeymoons.
- "adventure": Add raw, active energy ("Thrilling off-road exploration", "Exhilarating volcanic hike", "Rugged local wilderness").
- "shorten": Condense into a punchy, crystal-clear 1-2 sentence summary, highlighting the key takeaway.

Return ONLY the rewritten text, without any introductory phrases, without markdown code blocks. Just return the direct copy.`;

      const response = await fetch(GEMINI_API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: systemPrompt }] }]
        })
      });

      const data = await response.json();
      const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!text) throw new Error('Empty response from Gemini');

      return NextResponse.json({ text: text.trim() });
    }

    // -------------------------------------------------------------
    // ACTION C: SUGGEST NEXT ACTIVITY CARD
    // -------------------------------------------------------------
    if (action === 'suggest_activity') {
      const systemPrompt = `You are an expert travel advisor.
Generate a single, structured itinerary segment card based on the traveler's chat prompt: "${prompt}".
The destination is "${destination}".

Output MUST be a STRICT JSON object matching this exact structure:
{
  "type": "hotel" | "activity" | "transfer" | "flight" | "meal",
  "title": "[Card title, e.g. Private Sommelier Wine Cellar Dinner]",
  "description": "[Gourmet/scenic detailed 1-2 sentence description]",
  "locationName": "[Specific venue, street name, or airport code]",
  "startTime": "HH:MM",
  "endTime": "HH:MM",
  "priceAmount": 95,
  "priceType": "per_person" | "per_group" | "total",
  "priceLabel": "Included" | "Tickets Pre-booked" | "Subject to Availability"
}

RULES:
- Generate realistic times and amounts.
- Return ONLY the raw JSON. Do NOT wrap inside markdown code blocks.`;

      const response = await fetch(GEMINI_API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: systemPrompt }] }],
          generationConfig: {
            responseMimeType: 'application/json'
          }
        })
      });

      const data = await response.json();
      const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!text) throw new Error('Empty response from Gemini');

      const cleanJson = sanitizeJsonString(text);
      const parsed = JSON.parse(cleanJson);

      const defaultImages: Record<string, string> = {
        flight: 'https://images.unsplash.com/photo-1436491865332-7a61a109cc05?q=80&w=400',
        transfer: 'https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?q=80&w=400',
        hotel: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?q=80&w=400',
        meal: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?q=80&w=400',
        activity: 'https://images.unsplash.com/photo-1488646953014-85cb44e25828?q=80&w=400'
      };
      
      parsed.imageUrl = defaultImages[parsed.type] || defaultImages.activity;

      return NextResponse.json(parsed);
    }

    return NextResponse.json({ error: 'Invalid action specified' }, { status: 400 });

  } catch (err: any) {
    console.error(err);
    return NextResponse.json(
      { error: err.message || 'Error communicating with Google Gemini API' },
      { status: 500 }
    );
  }
}
