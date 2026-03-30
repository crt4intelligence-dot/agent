// RainySave — Chat Console JS (Backend Integrated)

const agentData = {
  all: {
    name: 'All Agents',
    icon: '🤖',
    badge: 'BROADCAST',
    status: 'Broadcasting to all 6 agents',
    color: '#64748b'
  },
  marketing: {
    name: 'ARIA — Marketing',
    icon: '📣',
    badge: 'GPT-4o',
    status: 'Marketing Intelligence · Online',
    color: '#f97316'
  },
  analytics: {
    name: 'NOVA — Analytics',
    icon: '📊',
    badge: 'Claude 3.5',
    status: 'Data Analytics · Online',
    color: '#06b6d4'
  },
  email: {
    name: 'ECHO — Email',
    icon: '✉️',
    badge: 'Gemini Pro',
    status: 'Email Assistant · Online',
    color: '#a78bfa'
  },
  social: {
    name: 'FLUX — Social',
    icon: '🌐',
    badge: 'GPT-4o',
    status: 'Social Media Planner · Online',
    color: '#ec4899'
  },
  sales: {
    name: 'VEGA — Sales',
    icon: '💹',
    badge: 'Claude 3.5',
    status: 'Sales & Inventory · Online',
    color: '#22c55e'
  },
  ops: {
    name: 'CORE — Operations',
    icon: '⚙️',
    badge: 'Mistral',
    status: 'Operations Hub · Online',
    color: '#fbbf24'
  }
};

let currentAgent = 'all';
let chatHistories = {}; // Store conversation per agent: { agentKey: [{role: 'user', text: ''}] }

function selectAgent(el, agentKey) {
  document.querySelectorAll('.agent-list-item').forEach(i => i.classList.remove('active'));
  el.classList.add('active');
  currentAgent = agentKey;

  const data = agentData[agentKey];
  document.getElementById('cahIcon').textContent = data.icon;
  document.getElementById('cahName').textContent = data.name;
  document.getElementById('cah-status') && (document.getElementById('cah-status').textContent = data.status);
  document.getElementById('cahBadge').textContent = data.badge;

  updateSuggestions(agentKey);
  renderChatHistory(agentKey);
}

function updateSuggestions(agentKey) {
  const suggestions = {
    all: ['Generate weekly report', 'Status check all agents', 'Morning briefing', 'Cross-team task'],
    marketing: ['Create campaign brief', 'Analyze competitors', 'Content calendar', 'Brand audit'],
    analytics: ['Weekly revenue report', 'User cohort analysis', 'Predict next quarter', 'Find anomalies'],
    email: ['Summarize my inbox', 'Draft reply to client', 'Schedule follow-ups', 'Sort unread emails'],
    social: ['Plan next week posts', 'Find trending topics', 'Write reel script', 'Monthly social report'],
    sales: ['Pipeline status', 'Score my leads', 'Inventory check', 'Sales forecast Q1'],
    ops: ['System health check', 'Delegate to all agents', 'Automate workflow', 'Resource report']
  };

  const list = document.getElementById('suggestedList');
  if (!list) return;
  list.innerHTML = '';
  (suggestions[agentKey] || suggestions.all).forEach(s => {
    const btn = document.createElement('button');
    btn.className = 'suggest-btn';
    btn.textContent = s;
    btn.onclick = function () { insertSuggestion(this); };
    list.appendChild(btn);
  });
}

function insertSuggestion(btn) {
  const input = document.getElementById('chatInput');
  input.value = btn.textContent;
  input.focus();
  autoResize(input);
}

function handleKey(e) {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    sendMessage();
  }
}

function autoResize(el) {
  el.style.height = 'auto';
  el.style.height = Math.min(el.scrollHeight, 120) + 'px';
}

function renderChatHistory(agentKey) {
  const msgs = document.getElementById('messages');
  msgs.innerHTML = ''; // clear

  if (!chatHistories[agentKey] || chatHistories[agentKey].length === 0) {
    msgs.innerHTML = `
      <div class="message system">
        <div class="msg-bubble system-bubble">
           ⛆ RainySave AI Platform initialized. Conversation with ${agentData[agentKey].name}.
        </div>
      </div>
    `;
    return;
  }

  chatHistories[agentKey].forEach(msg => {
    if (msg.role === 'user') {
      addMessageUI('user', msg.text);
    } else {
      addAgentMessageUI(agentKey, msg.text);
    }
  });
}

async function sendMessage(contextOverride = null) {
  const input = document.getElementById('chatInput');
  let text = input.value.trim();
  
  // If we are transferring context
  let contextData = null;
  if (contextOverride) {
      text = "Analyze this transferred data and provide insights.";
      contextData = contextOverride;
  }

  if (!text && !contextData) return;

  const targetAgents = currentAgent === 'all' 
    ? ['marketing', 'analytics', 'email', 'social', 'sales', 'ops'] 
    : [currentAgent];

  // Add user message to UI
  if (!contextOverride) {
      addMessageUI('user', text);
      input.value = '';
      autoResize(input);
  } else {
      addMessageUI('user', `*Transferred Context*: ${contextOverride.substring(0, 50)}...`);
  }

  // Update histories
  targetAgents.forEach(a => {
    if (!chatHistories[a]) chatHistories[a] = [];
    chatHistories[a].push({ role: 'user', text: contextOverride ? `User transferred context data to you for analysis.` : text });
  });

  // Show typing
  const typingId = 'typing-' + Date.now();
  addTyping(typingId);

  // Send API Requests parallel
  const requests = targetAgents.map(async (a) => {
      try {
          const res = await fetch('/api/chat', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ 
                  agent: a, 
                  messages: chatHistories[a],
                  contextData: contextData
              })
          });
          const data = await res.json();
          return { agent: a, reply: data.reply || "No response." };
      } catch (err) {
          return { agent: a, reply: "Network error connecting to RainySave AI Platform Backend." };
      }
  });

  const results = await Promise.all(requests);
  
  removeTyping(typingId);

  // Apply responses
  results.forEach(res => {
      chatHistories[res.agent].push({ role: 'assistant', text: res.reply });
      if (currentAgent === 'all' || currentAgent === res.agent) {
          addAgentMessageUI(res.agent, res.reply);
      }
  });
}

function addMessageUI(type, text) {
  const msgs = document.getElementById('messages');
  const div = document.createElement('div');
  div.className = \`message \${type}\`;

  const now = new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });

  if (type === 'user') {
    div.innerHTML = \`
      <div>
        <div class="msg-bubble user-bubble">\${escHtml(text)}</div>
        <div class="msg-meta">\${now}</div>
      </div>\`;
  }

  msgs.appendChild(div);
  msgs.scrollTop = msgs.scrollHeight;
}

function addAgentMessageUI(agentKey, text) {
  const msgs = document.getElementById('messages');
  const data = agentData[agentKey];
  const now = new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });

  const div = document.createElement('div');
  div.className = 'message agent';
  
  // Create safe ID for the text to grab it for transferring
  const msgId = 'msg-' + Math.random().toString(36).substr(2, 9);
  
  div.innerHTML = \`
    <div>
      <div class="msg-bubble agent-bubble">
        <div class="agent-bubble-header">
          <span>\${data.icon}</span>
          <span>\${data.name}</span>
          <button class="transfer-context-btn" onclick="openTransferMenu('\${msgId}')">↱ Transfer</button>
        </div>
        <div id="\${msgId}" class="agent-response-text">\${escHtml(text)}</div>
      </div>
      <div class="msg-meta left">\${now}</div>
    </div>\`;

  msgs.appendChild(div);
  msgs.scrollTop = msgs.scrollHeight;
}

function openTransferMenu(msgId) {
    const textData = document.getElementById(msgId).innerText;
    
    // Quick and dirty native prompt for agent selection (could be a custom modal)
    const agentSelection = prompt(
        "Transfer Context \\nSelect target agent:\\n1) ARIA (Marketing)\\n2) NOVA (Analytics)\\n3) ECHO (Email)\\n4) FLUX (Social)\\n5) VEGA (Sales)\\n6) CORE (Ops)\\n\\nEnter number (1-6):"
    );

    const map = { "1": "marketing", "2": "analytics", "3": "email", "4": "social", "5": "sales", "6": "ops" };
    const targetAgent = map[agentSelection];

    if (targetAgent) {
        // Switch to that agent
        const listItems = document.querySelectorAll('.agent-list-item');
        listItems.forEach(i => {
            if (i.getAttribute('data-agent') === targetAgent) {
                selectAgent(i, targetAgent);
            }
        });

        // Trigger send context
        sendMessage(textData);
    }
}

function addTyping(id) {
  const msgs = document.getElementById('messages');
  const div = document.createElement('div');
  div.className = 'message agent';
  div.id = id;
  div.innerHTML = \`
    <div class="msg-bubble agent-bubble">
      <div class="typing-indicator">
        <div class="typing-dot"></div>
        <div class="typing-dot"></div>
        <div class="typing-dot"></div>
      </div>
    </div>\`;
  msgs.appendChild(div);
  msgs.scrollTop = msgs.scrollHeight;
}

function removeTyping(id) {
  const el = document.getElementById(id);
  if (el) el.remove();
}

function escHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/\\n/g, '<br>');
}

window.addEventListener('DOMContentLoaded', () => {
  const params = new URLSearchParams(window.location.search);
  const agent = params.get('agent');
  if (agent && agentData[agent]) {
    const item = document.querySelector(\`[data-agent="\${agent}"]\`);
    if (item) selectAgent(item, agent);
  }
});
