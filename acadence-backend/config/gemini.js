import { GoogleGenerativeAI } from "@google/generative-ai";
import dotenv from "dotenv";
import { parseAiJson } from "../utils/parseAiJson.js";

dotenv.config();

// Initialize Gemini AI
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// Gemini is sometimes too busy to answer, and older models get switched off.
// Try the fast model twice, then its bigger version.
const ATTEMPTS = ["gemini-3.5-flash-lite", "gemini-3.5-flash-lite", "gemini-3.5-flash"];
const PAUSE_MS = 1000;
const shouldRetry = (error) => [404, 429, 500, 503].includes(error.status);

const withRetries = (generationConfig) => ({
  async generateContent(prompt) {
    for (const [i, model] of ATTEMPTS.entries()) {
      try {
        return await genAI.getGenerativeModel({ model, generationConfig }).generateContent(prompt);
      } catch (error) {
        if (!shouldRetry(error) || i === ATTEMPTS.length - 1) throw error;
        await new Promise((resolve) => setTimeout(resolve, PAUSE_MS));
      }
    }
  },
});

// Get the Gemini model for course generation
export const getCourseGenerationModel = () =>
  withRetries({
    temperature: 0.7,
    topP: 0.95,
    topK: 40,
    maxOutputTokens: 32768, // room for a 10-lesson course
    responseMimeType: "application/json", // Request JSON directly
  });

// Get the Gemini model for chatbot
export const getChatbotModel = () =>
  withRetries({
    temperature: 0.9,
    topP: 1,
    topK: 40,
    maxOutputTokens: 4096,
  });

/** Asks for JSON and returns it parsed. `prompt` is text, or a list of text and file parts. */
export const askForJson = async (prompt) =>
  parseAiJson((await getCourseGenerationModel().generateContent(prompt)).response.text());
