import { GoogleGenAI, Type } from "@google/genai";
import { SearchParams, RouteDetail } from "../types";

let aiInstance: GoogleGenAI | null = null;

const getAI = () => {
  if (aiInstance) return aiInstance;
  
  const meta: any = import.meta;
  let rawKey = "";

  // 1. Try to find the key in Various Locations
  try {
    rawKey = process.env.GEMINI_API_KEY || 
             meta.env?.VITE_GEMINI_API_KEY || 
             process.env.VITE_GEMINI_API_KEY || 
             "";
  } catch (e) {}

  if (!rawKey) {
    console.warn("⚠️ GEMINI_API_KEY is missing from your .env file or environment.");
    return null;
  }

  // 2. CLEAN AND REPAIR THE KEY
  // Remove whitespace and quotes
  let cleanKey = rawKey.trim().replace(/^["']|["']$/g, '');
  
  // TYPO FIX: Many users copy 'AiZaSy' instead of 'AIzaSy'
  if (cleanKey.startsWith('AiZaSy')) {
    console.log("🔧 Auto-correcting API Key casing typo...");
    cleanKey = 'AIzaSy' + cleanKey.substring(6);
  }

  if (cleanKey.length < 10) {
    console.error("❌ The API Key in your .env file appears to be too short.");
    return null;
  }
  
  try {
    aiInstance = new GoogleGenAI({ apiKey: cleanKey });
    console.log("🚀 Gemini AI Engine Initialized (Key Repaired)");
    return aiInstance;
  } catch (e) {
    console.error("❌ Failed to initialize Gemini SDK:", e);
    return null;
  }
};

const MODELS = ["gemini-1.5-flash", "gemini-2.0-flash-exp"];

async function generateContentWithRetry(ai: any, options: any, maxRetries = 3): Promise<any> {
  let lastError: any = null;
  
  for (let i = 0; i < maxRetries; i++) {
    try {
      // Try with the requested model first, then fall back to stable ones
      const modelName = i === 0 ? options.model : MODELS[i % MODELS.length];
      return await ai.models.generateContent({
        ...options,
        model: modelName
      });
    } catch (error: any) {
      lastError = error;
      const is503 = error.message?.includes("503") || error.status === 503 || error.code === 503;
      
      if (is503 && i < maxRetries - 1) {
        const delay = Math.pow(2, i) * 1000;
        console.warn(`⚠️ Gemini busy (503). Retrying in ${delay}ms with model fallback...`);
        await new Promise(resolve => setTimeout(resolve, delay));
        continue;
      }
      throw error;
    }
  }
  throw lastError;
}

export async function analyzeRoutes(params: SearchParams, options: any[]): Promise<{ bestRoute: RouteDetail, alternates: RouteDetail[] }> {
  const ai = getAI();
  if (!ai) throw new Error("AI Engine not initialized. Please check your API Key.");
  
  try {
    const response = await generateContentWithRetry(ai, {
      model: "gemini-1.5-flash", // Switching to a more stable production model
      contents: [{ 
        role: 'user', 
        parts: [{
          text: `Fast Analysis of Map Routes.
          Source: ${params.source} to ${params.destination}. 
          Goal: ${params.purpose}, Health: ${params.healthCondition}.
          
          Provided Map Options (IDs indicate real GPS paths): ${JSON.stringify(options.map(opt => {
            const { coordinates, polyline, ...rest } = opt;
            return rest;
          }))}
          
          TASK: Return exactly 1 'bestRoute' and 3 'alternates' (TOTAL 4 routes).
          CRITICAL: 
          - Every route MUST have a UNIQUE name (e.g. 'NH 48 Fast Path', 'Coastal Rural Route', 'Satellite Town Ring Road').
          - If only 1 map option is provided, INVENT 3 plausible alternate path descriptions/names based on real geography, but map them to 'route-0' ID.
          - If multiple map options are provided, assign unique IDs ('route-0', 'route-1', etc.) to your selections.
          - Return a structured JSON response.
          `
        }]
      }],
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            bestRoute: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.STRING },
                name: { type: Type.STRING },
                distance: { type: Type.STRING },
                duration: { type: Type.STRING },
                safetyLevel: { type: Type.STRING },
                description: { type: Type.STRING },
                budget: {
                  type: Type.OBJECT,
                  properties: {
                    estimatedTotal: { type: Type.NUMBER },
                    breakdown: {
                      type: Type.OBJECT,
                      properties: {
                        travel: { type: Type.NUMBER },
                        food: { type: Type.NUMBER },
                        other: { type: Type.NUMBER }
                      }
                    }
                  }
                }
              }
            },
            alternates: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  name: { type: Type.STRING },
                  distance: { type: Type.STRING },
                  duration: { type: Type.STRING },
                  safetyLevel: { type: Type.STRING },
                  description: { type: Type.STRING },
                  budget: {
                    type: Type.OBJECT,
                    properties: {
                      estimatedTotal: { type: Type.NUMBER },
                      breakdown: {
                        type: Type.OBJECT,
                        properties: {
                          travel: { type: Type.NUMBER },
                          food: { type: Type.NUMBER },
                          other: { type: Type.NUMBER }
                        }
                      }
                    }
                  }
                }
              }
            }
          }
        }
      }
    });

    const raw = JSON.parse(response.text || "{}");
    
    // Inject source and destination for map rendering
    if (raw.bestRoute) {
      raw.bestRoute.source = params.source;
      raw.bestRoute.destination = params.destination;
    }
    
    if (raw.alternates) {
      raw.alternates = raw.alternates.map((a: any) => ({
        ...a,
        source: params.source,
        destination: params.destination
      }));
    }

    return raw;
  } catch (error) {
    console.error("AI Analysis failed:", error);
    // Return a default structure if AI fails
    return {
      bestRoute: {
        id: "route-0",
        name: "Standard Route",
        distance: options[0]?.distance || "Unknown",
        duration: options[0]?.duration || "Unknown",
        safetyLevel: "Normal",
        description: "AI analysis is currently unavailable. Using standard path.",
        source: params.source,
        destination: params.destination,
        budget: { estimatedTotal: 0, breakdown: { travel: 0, food: 0, other: 0 } }
      },
      alternates: []
    };
  }
}

export async function analyzeUserBehavior(history: any[]): Promise<string> {
  const ai = getAI();
  if (!ai) return "Welcome back! Ready for a safe trip?";
  
  try {
    const response = await generateContentWithRetry(ai, {
      model: "gemini-1.5-flash",
      contents: [{ 
        role: 'user', 
        parts: [{
          text: `Based on this user's search history, provide a personalized travel insight or recommendation for their next trip.
          History: ${JSON.stringify(history)}
          `
        }]
      }],
    });
    return response.text || "Welcome back! Ready for a safe trip?";
  } catch (error) {
    return "Welcome back! Ready for a safe trip? (AI insight currently unavailable)";
  }
}
