const express = require('express');
const session = require('express-session');
const bcrypt = require('bcryptjs');
const { HfInference } = require('@huggingface/inference');
const path = require('path');
const storage = require('./storage');

const app = express();
const PORT = 5000;

// Initialize storage
storage.initStorage();

// Initialize HuggingFace client
const hf = new HfInference(process.env.HF_TOKEN);

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Session middleware
if (!process.env.SESSION_SECRET) {
  console.error('SESSION_SECRET environment variable is required');
  process.exit(1);
}

app.use(session({
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: {
    secure: false,
    maxAge: 7 * 24 * 60 * 60 * 1000 // 1 week
  }
}));

// Serve static files only from public directory
app.use(express.static('public'));

// Authentication middleware
function requireAuth(req, res, next) {
  if (req.session && req.session.userId) {
    return next();
  }
  res.status(401).json({ error: 'Unauthorized' });
}

// Auth routes
app.post('/api/signup', async (req, res) => {
  try {
    const { username, password } = req.body;
    
    if (!username || !password) {
      return res.status(400).json({ error: 'Username and password required' });
    }
    
    const existingUser = await storage.findUserByUsername(username);
    if (existingUser) {
      return res.status(400).json({ error: 'Username already exists' });
    }
    
    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await storage.createUser({
      username,
      password: hashedPassword
    });
    
    req.session.userId = user.id;
    res.json({ 
      user: { 
        id: user.id, 
        username: user.username 
      } 
    });
  } catch (error) {
    console.error('Signup error:', error);
    res.status(500).json({ error: 'Failed to create account' });
  }
});

app.post('/api/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    
    if (!username || !password) {
      return res.status(400).json({ error: 'Username and password required' });
    }
    
    const user = await storage.findUserByUsername(username);
    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    
    const validPassword = await bcrypt.compare(password, user.password);
    if (!validPassword) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    
    req.session.userId = user.id;
    res.json({ 
      user: { 
        id: user.id, 
        username: user.username 
      } 
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Login failed' });
  }
});

app.post('/api/logout', (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      return res.status(500).json({ error: 'Logout failed' });
    }
    res.json({ message: 'Logged out successfully' });
  });
});

app.get('/api/user', requireAuth, async (req, res) => {
  try {
    const user = await storage.findUserById(req.session.userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    res.json({ 
      user: { 
        id: user.id, 
        username: user.username 
      } 
    });
  } catch (error) {
    console.error('User fetch error:', error);
    res.status(500).json({ error: 'Failed to fetch user' });
  }
});

// Chat session routes
app.get('/api/sessions', requireAuth, async (req, res) => {
  try {
    const sessions = await storage.getUserSessions(req.session.userId);
    res.json({ sessions });
  } catch (error) {
    console.error('Sessions fetch error:', error);
    res.status(500).json({ error: 'Failed to fetch sessions' });
  }
});

app.post('/api/sessions', requireAuth, async (req, res) => {
  try {
    const { title } = req.body;
    const session = await storage.createSession(
      req.session.userId, 
      title || 'New Chat'
    );
    res.json({ session });
  } catch (error) {
    console.error('Session create error:', error);
    res.status(500).json({ error: 'Failed to create session' });
  }
});

app.get('/api/sessions/:id', requireAuth, async (req, res) => {
  try {
    const session = await storage.getSession(req.params.id);
    if (!session || session.userId !== req.session.userId) {
      return res.status(404).json({ error: 'Session not found' });
    }
    res.json({ session });
  } catch (error) {
    console.error('Session fetch error:', error);
    res.status(500).json({ error: 'Failed to fetch session' });
  }
});

app.put('/api/sessions/:id', requireAuth, async (req, res) => {
  try {
    const session = await storage.getSession(req.params.id);
    if (!session || session.userId !== req.session.userId) {
      return res.status(404).json({ error: 'Session not found' });
    }
    
    const updated = await storage.updateSession(req.params.id, req.body);
    res.json({ session: updated });
  } catch (error) {
    console.error('Session update error:', error);
    res.status(500).json({ error: 'Failed to update session' });
  }
});

app.delete('/api/sessions/:id', requireAuth, async (req, res) => {
  try {
    const session = await storage.getSession(req.params.id);
    if (!session || session.userId !== req.session.userId) {
      return res.status(404).json({ error: 'Session not found' });
    }
    
    await storage.deleteSession(req.params.id);
    res.json({ message: 'Session deleted' });
  } catch (error) {
    console.error('Session delete error:', error);
    res.status(500).json({ error: 'Failed to delete session' });
  }
});

// Chat endpoint
app.post('/api/chat', requireAuth, async (req, res) => {
  try {
    const { messages, sessionId } = req.body;
    
    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ error: 'Messages array is required' });
    }

    if (!process.env.HF_TOKEN) {
      return res.status(500).json({ error: 'HuggingFace token not configured' });
    }

    // Use HuggingFace's chat completion model
    let fullResponse = '';
    
    const stream = hf.chatCompletionStream({
      model: "mistralai/Mistral-7B-Instruct-v0.2",
      messages: messages,
      max_tokens: 500,
    });

    for await (const chunk of stream) {
      if (chunk.choices && chunk.choices.length > 0) {
        const content = chunk.choices[0].delta.content;
        if (content) {
          fullResponse += content;
        }
      }
    }

    // Save the updated conversation to the session
    if (sessionId) {
      const updatedMessages = [
        ...messages,
        { role: 'assistant', content: fullResponse }
      ];
      
      await storage.updateSession(sessionId, { 
        messages: updatedMessages,
        title: messages[0]?.content?.substring(0, 50) || 'New Chat'
      });
    }

    res.json({ response: fullResponse });
  } catch (error) {
    console.error('Chat error:', error);
    res.status(500).json({ error: 'Failed to get response from AI model' });
  }
});

// Serve the HTML file
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`AI Chatbox server running on port ${PORT}`);
});
