import OpenAI from 'openai';

const getClient = () => {
    const apiKey = import.meta.env.VITE_OPENAI_API_KEY;
    if (!apiKey) {
        console.error("VITE_OPENAI_API_KEY is missing from environment variables.");
        return null;
    }
    return new OpenAI({
        apiKey: apiKey,
        dangerouslyAllowBrowser: true // Necessary for client-side integration
    });
};

export const generateChatResponse = async (
    prompt: string,
    history: { role: 'user' | 'ai'; text: string }[]
): Promise<string> => {
    const openai = getClient();
    if (!openai) return "I'm sorry, I cannot connect to the AI service right now (Missing API Key).";

    try {
        const messages: any[] = [
            {
                role: "system",
                content: "You are an intelligent assistant for Campus-ERP. Help students and staff with inquiries about schedules, exams, fees, and general school information. Be concise, professional, and friendly."
            },
            ...history.map(h => ({
                role: h.role === 'user' ? 'user' : 'assistant',
                content: h.text
            })),
            { role: "user", content: prompt }
        ];

        const response = await openai.chat.completions.create({
            model: "gpt-3.5-turbo", // or "gpt-4" if available
            messages: messages,
        });

        return response.choices[0].message.content || "I didn't receive a response.";
    } catch (error: any) {
        console.error("OpenAI API Error:", error);

        // Handle specific OpenAI errors
        if (error.status === 429 || (error.message && error.message.includes('quota'))) {
            return "I'm ready to help, but it looks like the OpenAI account has run out of credits (Quota Exceeded). Please add balance to your OpenAI account to continue chatting.";
        }

        if (error.status === 401) {
            return "Invalid API key. Please check your VITE_OPENAI_API_KEY in .env.local.";
        }

        return "I'm having trouble processing your request right now. Please try again later.";
    }
};
