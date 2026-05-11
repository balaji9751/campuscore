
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

    const models = [
        "gemini-2.0-flash-exp",
        "gemini-1.5-flash",
        "gemini-1.5-flash-latest",
        "gemini-1.5-flash-001",
        "gemini-1.5-flash-8b",
        "gemini-1.5-pro",
        "gemini-1.5-pro-latest",
        "gemini-1.0-pro",
        "gemini-pro"
    ];

    console.log("Starting model connectivity test...\n");

    for (const modelName of models) {
        process.stdout.write(`Testing ${modelName.padEnd(25)} ... `);
        try {
            const model = genAI.getGenerativeModel({ model: modelName });
            const chat = model.startChat();
            const result = await chat.sendMessage("Ping");
            const response = await result.response;
            console.log(`SUCCESS [${response.text().trim()}]`);
        } catch (error) {
            console.log("FAILED");
            console.log(`  > Message: ${error.message}`);
            if (error.status) console.log(`  > Status: ${error.status}`);
            if (error.statusText) console.log(`  > StatusText: ${error.statusText}`);
        }
    }
};

run();
