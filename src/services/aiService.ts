import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export const aiService = {
  parseTransactionFile: async (fileBase64: string, mimeType: string) => {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: [
        {
          parts: [
            {
              text: "Extract financial transactions from this document. Return a JSON array of objects with: amount (number), date (ISO string YYYY-MM-DD), category (string), description (string), and type ('income' or 'expense'). If you can't determine the type, default to 'expense'. If the document is an invoice, the total is the amount and the type is 'expense'.",
            },
            {
              inlineData: {
                data: fileBase64,
                mimeType: mimeType,
              },
            },
          ],
        },
      ],
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              amount: { type: Type.NUMBER },
              date: { type: Type.STRING },
              category: { type: Type.STRING },
              description: { type: Type.STRING },
              type: { type: Type.STRING, enum: ["income", "expense"] },
            },
            required: ["amount", "date", "category", "type"],
          },
        },
      },
    });

    try {
      return JSON.parse(response.text || "[]");
    } catch (e) {
      console.error("Error parsing AI response:", e);
      return [];
    }
  },
};
