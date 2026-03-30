const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const { handleChatRequest } = require('./services/aiService');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());

// Serve static frontend files from 'rainysave' directory
app.use(express.static(path.join(__dirname, 'rainysave')));

// POST /api/chat - Route to handle talking to the 6 agents
app.post('/api/chat', async (req, res) => {
    try {
        const { agent, messages, contextData } = req.body;
        
        if (!agent || !messages) {
            return res.status(400).json({ error: 'Missing agent or messages in body' });
        }

        const reply = await handleChatRequest(agent, messages, contextData);
        return res.json({ reply });
    } catch (error) {
        console.error('Error in /api/chat:', error);
        return res.status(500).json({ error: 'Internal server error processing agent request' });
    }
});

// Start the server
app.listen(PORT, () => {
    console.log(`⛆ RainySave AI Platform Backend running on http://localhost:${PORT}`);
});
