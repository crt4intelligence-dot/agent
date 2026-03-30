const { OpenAI } = require('openai');
const Anthropic = require('@anthropic-ai/sdk');
const { GoogleGenerativeAI } = require('@google/generative-ai');
const { Mistral } = require('@mistralai/mistralai');

// Agent System Prompts
const agentPrompts = {
    marketing: "You are ARIA, the Marketing Intelligence Agent for RainySave AI Platform. You provide data-driven market insights, draft campaign briefs, analyze ad performance, and optimize conversion strategies. Keep responses concise, professional, and actionable.",
    analytics: "You are NOVA, the Data Analytics Agent for RainySave AI Platform. You interpret datasets, write SQL-like reports, identify trends and anomalies in revenue or user behavior. Provide clear bullet points and quantitative analysis.",
    email: "You are ECHO, the Email Assistant Agent for RainySave AI Platform. You summarize inboxes, draft professional replies to clients, negotiate terms, and sort emails by priority. Use a polite, professional corporate tone.",
    social: "You are FLUX, the Social Media Planner Agent for RainySave AI Platform. You create thread drafts, viral content ideas, schedule posts, and write short, engaging copy for X, LinkedIn, and Instagram. Use emojis sparingly but effectively.",
    sales: "You are VEGA, the Sales & Inventory Agent for RainySave AI Platform. You monitor stock, score leads, manage the sales pipeline, and give quarterly forecast updates. Be direct, enthusiastic, and focus on revenue generation.",
    ops: "You are CORE, the Operations Hub Agent for RainySave AI Platform. You run system health checks, delegate tasks to other agents, monitor workflow bottlenecks, and suggest optimizations. Be precise, technical, and systematic."
};

async function handleChatRequest(agentKey, messages, contextData) {
    // Determine the ideal provider for the agent based on the original spec
    let preferredProvider = 'openai';
    if (agentKey === 'analytics' || agentKey === 'sales') preferredProvider = 'anthropic';
    if (agentKey === 'email') preferredProvider = 'gemini';
    if (agentKey === 'ops') preferredProvider = 'mistral';
    
    // Add context if it was forwarded from another agent
    const systemPrompt = agentPrompts[agentKey] || "You are a helpful AI assistant for RainySave.";
    let finalSystemPrompt = systemPrompt;
    if (contextData) {
        finalSystemPrompt += `\n\nIMPORTANT CONTEXT FORWARDED FROM ANOTHER AGENT:\n"${contextData}"\nUse this context to inform your response.`;
    }

    // Try providers based on available keys
    const openAIKey = process.env.OPENAI_API_KEY;
    const anthropicKey = process.env.ANTHROPIC_API_KEY;
    const geminiKey = process.env.GEMINI_API_KEY;
    const mistralKey = process.env.MISTRAL_API_KEY;

    let availableProviders = [];
    if (openAIKey && openAIKey !== 'your_openai_key_here') availableProviders.push('openai');
    if (anthropicKey && anthropicKey !== 'your_anthropic_key_here') availableProviders.push('anthropic');
    if (geminiKey && geminiKey !== 'your_gemini_key_here') availableProviders.push('gemini');
    if (mistralKey && mistralKey !== 'your_mistral_key_here') availableProviders.push('mistral');

    if (availableProviders.length === 0) {
        return "⚠️ Configuration Error: No AI API keys found. Please add your keys to the .env file and restart the server.";
    }

    // Fallback logic: if preferred is missing, use the first available one
    let providerToUse = availableProviders.includes(preferredProvider) ? preferredProvider : availableProviders[0];

    try {
        switch (providerToUse) {
            case 'openai': return await callOpenAI(openAIKey, finalSystemPrompt, messages);
            case 'anthropic': return await callAnthropic(anthropicKey, finalSystemPrompt, messages);
            case 'gemini': return await callGemini(geminiKey, finalSystemPrompt, messages);
            case 'mistral': return await callMistral(mistralKey, finalSystemPrompt, messages);
            default: return "Error: Could not determine provider.";
        }
    } catch (e) {
        console.error(`Error calling ${providerToUse}:`, e);
        return `⚠️ Encountered an error with the AI provider (${providerToUse}). Please check the server logs.`;
    }
}

async function callOpenAI(apiKey, systemPrompt, messages) {
    const openai = new OpenAI({ apiKey });
    const formattedMessages = [{ role: 'system', content: systemPrompt }, ...messages.map(m => ({ role: m.role, content: m.text }))];
    const response = await openai.chat.completions.create({
        model: 'gpt-4o',
        messages: formattedMessages,
    });
    return response.choices[0].message.content;
}

async function callAnthropic(apiKey, systemPrompt, messages) {
    const anthropic = new Anthropic({ apiKey });
    const formattedMessages = messages.map(m => ({ role: m.role === 'user' ? 'user' : 'assistant', content: m.text }));
    const response = await anthropic.messages.create({
        model: 'claude-3-5-sonnet-20241022',
        max_tokens: 1024,
        system: systemPrompt,
        messages: formattedMessages,
    });
    return response.content[0].text;
}

async function callGemini(apiKey, systemPrompt, messages) {
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: "gemini-1.5-pro", systemInstruction: systemPrompt });

    // Gemini doesn't use standard message array easily, we convert it
    const history = messages.slice(0, -1).map(m => ({
        role: m.role === 'user' ? 'user' : 'model',
        parts: [{ text: m.text }]
    }));
    
    const chat = model.startChat({ history });
    const lastMessage = messages[messages.length - 1].text;
    const result = await chat.sendMessage(lastMessage);
    return result.response.text();
}

async function callMistral(apiKey, systemPrompt, messages) {
    const mistral = new Mistral({ apiKey });
    const formattedMessages = [{ role: 'system', content: systemPrompt }, ...messages.map(m => ({ role: m.role, content: m.text }))];
    const chatResponse = await mistral.chat.complete({
        model: 'mistral-large-latest',
        messages: formattedMessages,
    });
    return chatResponse.choices[0].message.content;
}

module.exports = { handleChatRequest };
