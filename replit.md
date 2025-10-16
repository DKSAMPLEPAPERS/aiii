# AI Chatbox - Full-Stack Chat Application

## Overview

A modern, secure AI chatbot application with user authentication and persistent chat history. Built with Express.js backend and vanilla JavaScript frontend, featuring a ChatGPT-style interface with sidebar navigation, session management, and AI-powered conversations using HuggingFace's Mistral-7B-Instruct model.

**Last Updated:** October 16, 2025

## User Preferences

- Preferred communication style: Simple, everyday language

## Recent Changes

### October 16, 2025
- **Authentication System**: Implemented complete user signup/login with bcrypt password hashing
- **Session Management**: Added Express sessions with secure storage
- **Chat History**: Built persistent chat session management (create, save, load, delete)
- **Modern UI**: Redesigned interface with ChatGPT-style sidebar, dark theme, and responsive layout
- **Security Hardening**: 
  - Fixed XSS vulnerabilities using DOM creation with textContent
  - Isolated static file serving to public directory
  - Enforced SESSION_SECRET requirement
  - Added data directory to gitignore
- **File-based Storage**: Implemented JSON-based storage for users and chat sessions

## System Architecture

### Frontend Architecture

**Technology Stack**: Vanilla HTML, CSS, and JavaScript (no frameworks)

**Design Pattern**: Single-page application with modern dark theme UI

**Key Architectural Decisions**:
- **Dark Theme UI**: Modern dark interface (#0f0f0f background, #171717 sidebar) matching ChatGPT/Claude aesthetics
- **Sidebar Navigation**: Left sidebar with chat history, new chat button, and user controls
- **Secure Rendering**: All dynamic content uses DOM creation with textContent to prevent XSS attacks
- **Session Persistence**: Frontend manages current session ID and syncs with backend for conversation persistence
- **Responsive Design**: Flexbox-based layout with sidebar and main chat area for optimal UX

**UI Components**:
- Authentication pages (login/signup) with gradient purple theme
- Sidebar with chat history list, new chat button, and logout
- Main chat area with header (home button, title), message display, and input
- Loading animations with bouncing dots
- Empty state for new conversations

### Backend Architecture

**Technology Stack**: Node.js with Express.js 5.1.0

**Design Pattern**: RESTful API with session-based authentication

**Key Architectural Decisions**:
- **Session-Based Auth**: Express sessions with bcrypt password hashing (10 salt rounds)
- **File-Based Storage**: JSON files in /data directory (outside web root for security)
- **Static File Isolation**: Only /public directory served for static assets
- **Protected Routes**: All chat/session endpoints require authentication via middleware
- **Session Persistence**: Chat conversations saved to file system with user association

**API Endpoints**:

*Authentication*:
- `POST /api/signup` - Create new user account
- `POST /api/login` - Authenticate user
- `POST /api/logout` - End user session
- `GET /api/user` - Get current user info (protected)

*Chat Sessions*:
- `GET /api/sessions` - List user's chat sessions (protected)
- `POST /api/sessions` - Create new chat session (protected)
- `GET /api/sessions/:id` - Get specific session (protected)
- `PUT /api/sessions/:id` - Update session (protected)
- `DELETE /api/sessions/:id` - Delete session (protected)

*AI Chat*:
- `POST /api/chat` - Send message and get AI response (protected)

**Security Measures**:
- Bcrypt password hashing with salt rounds
- Express session middleware with mandatory SESSION_SECRET
- Authentication middleware on all protected routes
- XSS prevention via DOM textContent rendering
- Static file isolation (data directory not web-accessible)
- User-specific data access controls

### AI Model Integration

**Model**: Mistral-7B-Instruct-v0.2 via HuggingFace Inference API

**Configuration**:
- **Max Tokens**: 500 per response
- **Context**: Full conversation history sent with each request
- **Streaming**: Async stream processing for responses
- **Provider**: Auto-selected by HuggingFace

**Conversation Flow**:
1. User sends message via frontend
2. Backend verifies authentication
3. Full conversation history sent to HuggingFace
4. AI response streamed and accumulated
5. Updated conversation saved to session storage
6. Response returned to frontend and displayed

### Storage System

**File-Based Storage**: JSON files in /data directory

**Structure**:
```
/data
├── users.json      # User accounts with hashed passwords
└── sessions.json   # Chat sessions with messages and metadata
```

**User Schema**:
- id: Unique identifier (timestamp-based)
- username: User's login name
- password: Bcrypt hashed password
- createdAt: Account creation timestamp

**Session Schema**:
- id: Unique session identifier
- userId: Associated user ID
- title: Session title (auto-generated from first message)
- messages: Array of conversation messages
- createdAt: Session creation timestamp
- updatedAt: Last activity timestamp

**Security**: Data directory excluded from static file serving and added to gitignore

## External Dependencies

### Third-Party Services

**HuggingFace Inference API**:
- **Purpose**: AI chat completions via Mistral-7B-Instruct
- **Authentication**: HF_TOKEN in Replit Secrets
- **Rate Limits**: Subject to HuggingFace account tier

### NPM Dependencies

**Core Dependencies**:
- `express` (v5.1.0): Web server framework
- `express-session` (latest): Session management
- `bcryptjs` (latest): Password hashing
- `@huggingface/inference` (v4.11.3): HuggingFace AI client
- `@types/node` (v22.13.11): TypeScript type definitions

### Environment Variables

**Required**:
- `HF_TOKEN`: HuggingFace API authentication token
- `SESSION_SECRET`: Secret key for session encryption

**Optional**:
- `PORT`: Server port (defaults to 5000)

### Runtime Requirements

- Node.js version 18 or higher
- Internet connection for HuggingFace API
- Write permissions for /data directory

## Project Structure

```
/
├── public/
│   └── index.html       # Frontend application
├── data/               # Storage (not web-accessible)
│   ├── users.json
│   └── sessions.json
├── index.js            # Express backend server
├── storage.js          # File-based storage module
├── package.json        # Node.js dependencies
├── .gitignore          # Exclude data and node_modules
└── replit.md          # This documentation
```

## Security Features

1. **Authentication**: Bcrypt password hashing with 10 salt rounds
2. **Session Security**: Mandatory SESSION_SECRET, 1-week cookie expiry
3. **XSS Prevention**: DOM creation with textContent for all user data
4. **Access Control**: Authentication middleware on all protected routes
5. **Data Isolation**: User-specific session access, file storage outside web root
6. **Input Validation**: Required field checks on all endpoints

## User Experience

**Authentication Flow**:
1. User visits site → shown login page
2. Can sign up for new account or log in
3. Credentials validated and session created
4. Redirected to main chat interface

**Chat Flow**:
1. Authenticated user sees sidebar with chat history
2. Can create new chat or select existing conversation
3. Type message → AI responds with context awareness
4. Conversation automatically saved to session
5. Can delete chats or navigate between sessions
6. Home button returns to empty state

**UI Features**:
- Dark theme matching modern AI chat apps
- Sidebar for easy navigation between conversations
- Loading indicators during AI processing
- Session titles auto-generated from first message
- Delete confirmation for chat removal
- Logout button in sidebar footer

## Production Deployment Recommendations

1. **Session Store**: Replace MemoryStore with Redis or connect-pg-simple for production
2. **HTTPS**: Enable secure cookies when deployed behind HTTPS
3. **Database**: Consider PostgreSQL for better scalability vs JSON files
4. **Rate Limiting**: Add request rate limiting to prevent abuse
5. **Error Logging**: Implement production-grade error logging
6. **Backups**: Regular backups of /data directory

## Future Enhancements

- PostgreSQL database for production scalability
- Real-time streaming of AI responses to frontend
- Conversation export/import functionality
- User profile management and settings
- Multi-model support (GPT, Claude, etc.)
- Message editing and regeneration
- Conversation search functionality
- Rate limiting and usage analytics
