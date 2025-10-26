
import { GoogleGenAI } from "@google/genai";

/**
 * Converts a data URL string (e.g., from a canvas) into an object
 * containing the MIME type and the base64-encoded data.
 * @param dataUrl The data URL to convert.
 * @returns An object with mimeType and data.
 */
function dataUrlToInlineData(dataUrl: string): { mimeType: string; data: string } {
  const parts = dataUrl.split(',');
  const mimeType = parts[0].match(/:(.*?);/)?.[1] || 'application/octet-stream';
  const data = parts[1];
  return { mimeType, data };
}

/**
 * Analyzes a graffiti image using the Gemini API.
 * @param base64ImageDataUrl The base64 encoded data URL of the image.
 * @returns A string containing the AI's analysis of the graffiti.
 */
export const analyzeGraffitiImage = async (base64ImageDataUrl: string): Promise<string> => {
  try {
    if (!process.env.API_KEY) {
      throw new Error("API_KEY environment variable not set");
    }
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    
    const { mimeType, data } = dataUrlToInlineData(base64ImageDataUrl);

    const imagePart = {
      inlineData: {
        mimeType,
        data,
      },
    };

    const textPart = {
      text: "Analyze the graffiti in this image. Describe its style (e.g., wildstyle, bubble letters, stencil), the colors used, and any legible text or symbols. Offer an artistic interpretation of the piece's mood or message.",
    };

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: { parts: [imagePart, textPart] },
    });
    
    return response.text;
  } catch (error) {
    console.error("Error analyzing image with Gemini:", error);
    // Provide a more user-friendly error message
    if (error instanceof Error && error.message.includes('API_KEY')) {
         throw new Error("The AI service is not configured correctly. Please check the API key.");
    }
    throw new Error("Failed to analyze the graffiti. The AI model may be busy or temporarily unavailable.");
  }
};
