import { GoogleGenAI, Type } from "@google/genai";
import { Task } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });

export const getAISuggestions = async (tasks: Task[]) => {
  if (!process.env.GEMINI_API_KEY) return null;

  const activeTasks = tasks.filter(t => !t.completed);
  const prompt = `
    Based on the following tasks, provide 3 smart productivity suggestions.
    Tasks: ${JSON.stringify(activeTasks.map(t => ({ title: t.title, deadline: t.deadline, category: t.category })))}
    
    Suggestions should be one of:
    1. Priority: Which task to focus on first and why.
    2. Breakdown: How to split a complex task into smaller steps.
    3. Tip: A general productivity tip based on the task load.
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              type: { type: Type.STRING, enum: ['priority', 'breakdown', 'tip'] },
              content: { type: Type.STRING },
              taskId: { type: Type.STRING, description: "Optional task ID if suggestion relates to a specific task" }
            },
            required: ['type', 'content']
          }
        }
      }
    });

    return JSON.parse(response.text);
  } catch (error) {
    console.error("AI Error:", error);
    return null;
  }
};
