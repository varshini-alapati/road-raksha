import { GoogleGenAI, Type, Schema } from "@google/genai";
import { VisionAnalysisResult, HazardSeverity, AccidentRecord } from "../types";

const VISION_MODEL = "gemini-2.5-flash";
const TEXT_MODEL = "gemini-2.5-flash";

/**
 * Helper to convert file to base64
 */
export const fileToGenerativePart = async (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const base64String = reader.result as string;
      // Remove data url prefix (e.g. "data:image/jpeg;base64,")
      const base64Data = base64String.split(',')[1];
      resolve(base64Data);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
};

/**
 * Module 1: Visual Intelligence
 * Analyzes an image for road hazards.
 */
export const analyzeRoadImage = async (base64Image: string, apiKey: string): Promise<VisionAnalysisResult> => {
  const ai = new GoogleGenAI({ apiKey });
  try {
    const responseSchema: Schema = {
      type: Type.OBJECT,
      properties: {
        hazardType: { type: Type.STRING, description: "The specific type of hazard (e.g., Pothole, Crack, Broken Streetlight)." },
        description: { type: Type.STRING, description: "A concise 1-2 sentence description of the visual defect." },
        severity: { type: Type.STRING, enum: ["Low", "Medium", "High", "Critical"], description: "The severity level of the hazard." },
        confidence: { type: Type.NUMBER, description: "Confidence score between 0 and 1." },
        recommendation: { type: Type.STRING, description: "Suggested repair action." }
      },
      required: ["hazardType", "description", "severity", "confidence", "recommendation"]
    };

    const response = await ai.models.generateContent({
      model: VISION_MODEL,
      contents: {
        parts: [
          { inlineData: { mimeType: "image/jpeg", data: base64Image } },
          { text: "You are an expert civil engineer and road safety inspector. Analyze this image for road hazards. Identify issues like potholes, cracks, waterlogging, debris, or broken infrastructure." }
        ]
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: responseSchema,
        temperature: 0.4
      }
    });

    const text = response.text;
    if (!text) throw new Error("No response from Gemini");
    
    return JSON.parse(text) as VisionAnalysisResult;
  } catch (error) {
    console.error("Vision Analysis Error:", error);
    throw error;
  }
};

/**
 * Module 2: Analytics Insight
 * Generates a qualitative summary of accident data.
 */
export const generateAnalyticsInsight = async (records: AccidentRecord[], apiKey: string): Promise<string> => {
  const ai = new GoogleGenAI({ apiKey });
  try {
    // Convert a subset of records to CSV string to save tokens, or summarize locally first.
    // For this demo, we'll send a summarized JSON string.
    const summaryData = JSON.stringify(records.slice(0, 50)); 

    const response = await ai.models.generateContent({
      model: TEXT_MODEL,
      contents: `Analyze this road accident dataset sample (JSON format). 
      Provide a 3-4 sentence executive summary highlighting the most dangerous locations, 
      primary causes, and whether accidents happen more during the day or night. 
      Keep it professional. Data: ${summaryData}`,
    });

    return response.text || "Could not generate insights.";
  } catch (error) {
    console.error("Analytics Insight Error:", error);
    return "Error generating AI insights.";
  }
};

/**
 * Module 3: Civic Reporting
 * Generates a formal complaint letter.
 */
export const generateComplaintLetter = async (
  hazard: VisionAnalysisResult | null,
  location: string,
  analyticsContext: string,
  apiKey: string
): Promise<string> => {
  const ai = new GoogleGenAI({ apiKey });
  try {
    let prompt = `Write a formal complaint letter to the Municipal Commissioner regarding a road safety issue.\n\n`;
    
    if (hazard) {
      prompt += `Issue Detected: ${hazard.hazardType}\n`;
      prompt += `Severity: ${hazard.severity}\n`;
      prompt += `Description: ${hazard.description}\n`;
      prompt += `Proposed Solution: ${hazard.recommendation}\n`;
    } else {
      prompt += `Issue: General road safety concerns based on recent data.\n`;
    }

    prompt += `Location: ${location}\n`;
    prompt += `Data Context: ${analyticsContext}\n\n`;
    prompt += `Requirements:\n1. Use a formal, urgent but polite tone.\n2. Include a clear subject line.\n3. Demand immediate action.\n4. Sign off as 'Concerned Citizen'.`;

    const response = await ai.models.generateContent({
      model: TEXT_MODEL,
      contents: prompt,
    });

    return response.text || "Could not generate letter.";
  } catch (error) {
    console.error("Letter Generation Error:", error);
    throw error;
  }
};