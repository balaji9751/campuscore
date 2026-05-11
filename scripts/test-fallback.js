
import { GoogleGenerativeAI } from "@google/generative-ai";
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const envPath = path.join(rootDir, '.env.local');
let apiKey = '';

try {
    if (fs.existsSync(envPath)) {
        const envContent = fs.readFileSync(envPath, 'utf-8');
        const match = envContent.match(/VITE_GEMINI_API_KEY=(.*)/);
        if (match && match[1]) {
            apiKey = match[1].trim();
        }
    }
} catch (e) {
    console.error('Error reading .env.local:', e);
}

if (!apiKey) {
    console.error('No VITE_GEMINI_API_KEY found.');
    process.exit(1);
}

const run = async () => {
    const genAI = new GoogleGenerativeAI(apiKey);

    // Same preference order as implementation
    const modelsToTry = ["gemini-1.5-flash", "gemini-2.0-flash-exp", "gemini-1.5-flash-8b"];

    console.log("Simulating fallback logic...\n");

    for (const modelName of modelsToTry) {
        console.log(`[Attempting] ${modelName}...`);
        try {
            const model = genAI.getGenerativeModel({ model: modelName });
            const chat = model.startChat();
            const result = await chat.sendMessage("Ping");
            const response = await result.response;
            console.log(`[SUCCESS] with ${modelName}: "${response.text().trim()}"`);
            console.log("Fallback chain stopped (Success).");
            return;
        } catch (error) {
            console.log(`[FAILED] ${modelName}: ${error.status || error.message}`);
            console.log("  -> Switching to next model...");
        }
    }

    console.log("\n[ALL FAILED] No models were reachable.");
};

run();
