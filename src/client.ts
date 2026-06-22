import {OpenAI} from "openai";
if (!process.env.DEEPSEEK_API_KEY){
    throw new Error("DEEPSEEK_API_KEY is not set");
}

if (!process.env.DEEPSEEK_API_BASE_URL){
    throw new Error("DEEPSEEK_API_BASE_URL is not set");
}

if (!process.env.DEEPSEEK_API_MODEL){
    throw new Error("DEEPSEEK_API_MODEL is not set");
}

export const deepseek = new OpenAI({
    apiKey: process.env.DEEPSEEK_API_KEY,
    baseURL: process.env.DEEPSEEK_API_BASE_URL,
})
