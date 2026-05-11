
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
    apiKey = "ERROR_READING_ENV";
}

if (!apiKey || apiKey === "ERROR_READING_ENV") {
    fs.writeFileSync(path.join(rootDir, 'diagnose.log'), "No API Key found");
    process.exit(1);
}

const run = async () => {
    const genAI = new GoogleGenerativeAI(apiKey);
    const models = [
        "gemini-2.0-flash-exp",
        "gemini-1.5-flash",
        "gemini-1.0-pro",
        "gemini-pro"
    ];

    let logOutput = `Diagnosing Key: ${apiKey.substring(0, 5)}... with ${models.length} models\n`;

    for (const modelName of models) {
        logOutput += `\nTesting ${modelName}...\n`;
        try {
            const model = genAI.getGenerativeModel({ model: modelName });
            const chat = model.startChat();
            const result = await chat.sendMessage("Ping");
            const response = await result.response;
            logOutput += `SUCCESS: ${response.text().substring(0, 20)}\n`;
        } catch (error) {
            logOutput += `FAILED: ${error.status || 'No Status'} - ${error.message}\n`;
        }
    }

    fs.writeFileSync(path.join(rootDir, 'diagnose.log'), logOutput);
    console.log("Done");
};

run();
