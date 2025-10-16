const fs = require('fs').promises;
const path = require('path');

const DATA_DIR = path.join(__dirname, 'data');
const USERS_FILE = path.join(DATA_DIR, 'users.json');
const SESSIONS_FILE = path.join(DATA_DIR, 'sessions.json');

// Initialize data directory and files
async function initStorage() {
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
    
    // Initialize users file
    try {
      await fs.access(USERS_FILE);
    } catch {
      await fs.writeFile(USERS_FILE, JSON.stringify([], null, 2));
    }
    
    // Initialize sessions file
    try {
      await fs.access(SESSIONS_FILE);
    } catch {
      await fs.writeFile(SESSIONS_FILE, JSON.stringify([], null, 2));
    }
  } catch (error) {
    console.error('Error initializing storage:', error);
  }
}

// User operations
async function getUsers() {
  const data = await fs.readFile(USERS_FILE, 'utf8');
  return JSON.parse(data);
}

async function saveUsers(users) {
  await fs.writeFile(USERS_FILE, JSON.stringify(users, null, 2));
}

async function findUserByUsername(username) {
  const users = await getUsers();
  return users.find(u => u.username === username);
}

async function findUserById(id) {
  const users = await getUsers();
  return users.find(u => u.id === id);
}

async function createUser(userData) {
  const users = await getUsers();
  const newUser = {
    id: Date.now().toString(),
    ...userData,
    createdAt: new Date().toISOString()
  };
  users.push(newUser);
  await saveUsers(users);
  return newUser;
}

// Chat session operations
async function getSessions() {
  const data = await fs.readFile(SESSIONS_FILE, 'utf8');
  return JSON.parse(data);
}

async function saveSessions(sessions) {
  await fs.writeFile(SESSIONS_FILE, JSON.stringify(sessions, null, 2));
}

async function getUserSessions(userId) {
  const sessions = await getSessions();
  return sessions.filter(s => s.userId === userId);
}

async function createSession(userId, title = 'New Chat') {
  const sessions = await getSessions();
  const newSession = {
    id: Date.now().toString(),
    userId,
    title,
    messages: [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
  sessions.push(newSession);
  await saveSessions(sessions);
  return newSession;
}

async function getSession(sessionId) {
  const sessions = await getSessions();
  return sessions.find(s => s.id === sessionId);
}

async function updateSession(sessionId, updates) {
  const sessions = await getSessions();
  const index = sessions.findIndex(s => s.id === sessionId);
  if (index !== -1) {
    sessions[index] = {
      ...sessions[index],
      ...updates,
      updatedAt: new Date().toISOString()
    };
    await saveSessions(sessions);
    return sessions[index];
  }
  return null;
}

async function deleteSession(sessionId) {
  const sessions = await getSessions();
  const filtered = sessions.filter(s => s.id !== sessionId);
  await saveSessions(filtered);
}

module.exports = {
  initStorage,
  findUserByUsername,
  findUserById,
  createUser,
  getUserSessions,
  createSession,
  getSession,
  updateSession,
  deleteSession
};
