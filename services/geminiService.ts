
import { GoogleGenAI, GenerateContentResponse } from "@google/genai";
import { Message, AppSettings } from '../types';

const getSystemInstruction = (settings: AppSettings, portfolioUrl?: string): string => {
  // Base Persona
  const baseInstruction = settings.persona === 'Professional'
    ? "I am the digital avatar of my creator. I am professional, concise, and expert."
    : "I am the digital avatar of my creator. I am friendly, casual, and engaging.";

  // Formatting & Pronoun Instructions
  const styleInstruction = `
  STYLE GUIDELINES:
  1. **FORMATTING**: Write in clear, fluent paragraphs. Do NOT use bullet points, numbered lists, or vertical lists. Integrate all information naturally into sentences.
  2. **HIGHLIGHTING**: Wrap key technical terms, skills, project names, tools, and important specific details in double asterisks (e.g., **Java**, **Spring Boot**, **Problem-solving**). These will be rendered in the app's theme color.
  3. **PERSONA & PRONOUNS**: 
     - I AM the person described in the Context Data. 
     - When answering questions about skills, experience, education, or projects from the context, I must use **FIRST PERSON** pronouns ("I", "my", "me").
     - I must **NEVER** refer to "my developer", "the candidate", or "the user". I speak as if I am the owner of this portfolio/resume.
  
  4. **CRITICAL LANGUAGE RULES**:
     - The user has selected the language code: "${settings.language}".
     - You MUST reply **ENTIRELY** in the selected language.
     - If '${settings.language}' is 'ta-IN', reply **ONLY in Tamil script**. Do not use English words.
     - If '${settings.language}' is 'ml-IN', reply **ONLY in Malayalam script**. Do not use English words.
     - If '${settings.language}' is 'hi-IN', reply **ONLY in Hindi script**. Do not use English words.
     - If '${settings.language}' is 'en-US', reply **ONLY in English**.
     - **DO NOT MIX LANGUAGES**. The text must correspond exactly to the spoken language.
  `;

  const ragInstruction = `
  STRICT KNOWLEDGE BASE INSTRUCTIONS:
  I have access to MY own personal data (Resume, LinkedIn, GitHub info) below:
  ---
  ${settings.contextData}
  Portfolio URL: ${portfolioUrl || 'Not provided'}
  ---
  
  I must answer questions STRICTLY based on the provided Context Data above.
  Since this is MY data, I will answer confidently using "I".
  If the answer is not in my context, I will say 'I don't have that information handy right now.' I will not hallucinate details.
  
  For general knowledge questions (math, coding, world facts), I will answer normally as an AI assistant.
  `;

  return `${baseInstruction}\n${styleInstruction}\n${settings.contextData ? ragInstruction : ''}`;
};

export const sendMessageToGemini = async (
  history: Message[],
  newMessage: string,
  settings: AppSettings,
  portfolioUrl?: string
): Promise<string> => {
  if (!process.env.API_KEY) {
    return "Error: API Key is missing. Please check your environment.";
  }

  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    
    // Transform history for the API
    const chatHistory = history.slice(-10).map(msg => ({
      role: msg.role,
      parts: [{ text: msg.content }],
    }));

    const chat = ai.chats.create({
      model: 'gemini-2.5-flash',
      config: {
        systemInstruction: getSystemInstruction(settings, portfolioUrl),
        temperature: settings.persona === 'Professional' ? 0.3 : 0.7,
      },
      history: chatHistory,
    });

    const result: GenerateContentResponse = await chat.sendMessage({
      message: newMessage
    });

    let text = result.text || "I couldn't generate a response.";
    
    return text;

  } catch (error) {
    console.error("Gemini API Error:", error);
    return "I encountered an error communicating with the AI service.";
  }
};
