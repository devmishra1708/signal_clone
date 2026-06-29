# Signal Clone — Secure Messaging Platform

A full-stack Signal Messenger clone built for the SDE Fullstack Assignment. Replicates Signal's design, UX, and core messaging workflows with real-time WebSocket messaging, mocked authentication, and SQLite persistence.

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Next.js 14, TypeScript, Tailwind CSS |
| Backend | Python, FastAPI |
| Database | SQLite (SQLAlchemy ORM) |
| Real-time | WebSockets |
| Auth | JWT (mocked OTP verification) |

## Project Structure

```
signal-clone-main/
├── backend/          # FastAPI REST + WebSocket server
│   ├── app/
│   │   ├── main.py           # App entry point
│   │   ├── models.py         # SQLAlchemy models
│   │   ├── schemas.py        # Pydantic schemas
│   │   ├── auth.py           # JWT authentication
│   │   ├── services.py       # Business logic
│   │   ├── websocket.py      # Real-time messaging
│   │   ├── seed.py           # Database seed data
│   │   └── routers/          # API route handlers
│   └── requirements.txt
├── frontend/         # Next.js client
│   └── src/
│       ├── app/              # Pages (login, register, chat, settings)
│       ├── components/       # UI components
│       ├── context/          # Auth context
│       └── lib/              # API client, WebSocket, utils
└── README.md
```

## Quick Start

### Prerequisites

- Python 3.10+
- Node.js 18+
- npm

### 1. Backend Setup

```bash
cd backend
python -m venv venv
source venv/bin/activate   # Windows: venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

The API runs at `http://localhost:8000`. Interactive docs at `http://localhost:8000/docs`.

On first startup, the database is created and seeded automatically with demo users and conversations.

### 2. Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:3000` in your browser.

### Demo Accounts

| Username | Password | Phone |
|----------|----------|-------|
| alice | password123 | +15550010001 |
| bob | password123 | +15550010002 |
| carol | password123 | +15550010003 |
| david | password123 | +15550010004 |
| emma | password123 | +15550010005 |

**Mock OTP for registration:** `123456`

## Features

### Core (Implemented)

- **Authentication** — Register with phone/username, mocked OTP (123456), JWT sessions
- **Contacts** — Add contacts by phone or username, search users
- **Conversation List** — Sorted by recent activity, unread badges, last message preview, search
- **1-on-1 Messaging** — Real-time text via WebSocket, timestamps, typing indicators, delivery/read receipts
- **Group Messaging** — Create groups, send/receive messages, view members, admin add/remove members
- **Signal UI** — Two-pane layout, message bubbles, modals, toasts, settings placeholders
- **Online Presence** — Mocked online/offline indicators via WebSocket
- **Seed Data** — 5 users, contacts, direct chats, group chat with messages

### Placeholders (Coming Soon)

- Voice / Video calls
- Stories
- Linked devices
- End-to-end encryption (simulated badge only)
- Attachments

## Architecture Overview

```
┌─────────────────┐     REST (HTTP)      ┌─────────────────┐
│   Next.js App   │◄────────────────────►│   FastAPI API   │
│   (Port 3000)   │                        │   (Port 8000)   │
│                 │     WebSocket (/ws)    │                 │
│                 │◄──────────────────────►│  ConnectionMgr  │
└─────────────────┘                        └────────┬────────┘
                                                    │
                                              ┌─────▼─────┐
                                              │  SQLite   │
                                              │  signal_  │
                                              │  clone.db │
                                              └───────────┘
```

**Real-time flow:**
1. Client connects to `/ws?token=<JWT>`
2. Messages sent via WebSocket `send_message` event
3. Server persists to SQLite, broadcasts `new_message` to conversation participants
4. Typing, read receipts, and presence updates propagate in real time

## Database Schema

```
users
├── id (PK)
├── phone (unique, nullable)
├── username (unique, nullable)
├── password_hash
├── display_name
├── avatar_url
├── bio
├── is_online
├── last_seen
└── created_at

contacts
├── id (PK)
├── user_id (FK → users)
├── contact_user_id (FK → users)
├── nickname
└── created_at
    UNIQUE(user_id, contact_user_id)

conversations
├── id (PK)
├── type (direct | group)
├── name (nullable, for groups)
├── avatar_url
├── created_at
└── updated_at

conversation_participants
├── id (PK)
├── conversation_id (FK → conversations)
├── user_id (FK → users)
├── role (admin | member)
├── joined_at
└── last_read_at
    UNIQUE(conversation_id, user_id)

messages
├── id (PK)
├── conversation_id (FK → conversations)
├── sender_id (FK → users)
├── content
├── status (sending | sent | delivered | read)
├── reply_to_id (FK → messages, nullable)
└── created_at

message_read_receipts
├── id (PK)
├── message_id (FK → messages)
├── user_id (FK → users)
└── read_at
    UNIQUE(message_id, user_id)
```

## API Overview

### Authentication
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Register new user |
| POST | `/api/auth/login` | Login |
| GET | `/api/auth/me` | Current user |
| POST | `/api/auth/logout` | Logout |

### Users
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/users/search?q=` | Search users |
| GET | `/api/users/{id}` | Get user profile |
| PATCH | `/api/users/me` | Update profile |

### Contacts
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/contacts` | List contacts |
| POST | `/api/contacts` | Add contact |
| DELETE | `/api/contacts/{id}` | Remove contact |

### Conversations
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/conversations` | List conversations |
| GET | `/api/conversations/{id}` | Get conversation |
| POST | `/api/conversations/direct` | Start direct chat |
| POST | `/api/conversations/group` | Create group |
| POST | `/api/conversations/{id}/members` | Add group member |
| DELETE | `/api/conversations/{id}/members/{user_id}` | Remove member |

### Messages
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/conversations/{id}/messages` | Get message history |
| POST | `/api/conversations/{id}/messages` | Send message (REST fallback) |
| POST | `/api/conversations/{id}/read` | Mark conversation read |

### WebSocket
Connect to `ws://localhost:8000/ws?token=<JWT>`

| Event (client → server) | Description |
|-------------------------|-------------|
| `send_message` | Send a message |
| `typing` | Typing indicator |
| `read` | Mark conversation read |

| Event (server → client) | Description |
|-------------------------|-------------|
| `new_message` | Incoming message |
| `message_sent` | Own message confirmed |
| `message_status` | Delivery/read status update |
| `typing` | Someone is typing |
| `messages_read` | Messages read by recipient |
| `presence` | User online/offline |

## Assumptions

1. **Encryption is mocked** — No real E2E crypto; messages stored as plain text in SQLite
2. **OTP verification is fixed** — Always use `123456` as the verification code
3. **Phone numbers are strings** — No real SMS integration
4. **Avatars** — Generated via DiceBear API based on username/display name
5. **Session persistence** — JWT stored in localStorage (7-day expiry)
6. **Single device per user** — Linked devices is a placeholder
7. **Admin role** — Group creator is admin; only admins can add/remove other members

## Deployment

### Backend (Railway / Render)

```bash
# Start command
uvicorn app.main:app --host 0.0.0.0 --port $PORT
```

Set `SECRET_KEY` environment variable in production.

### Frontend (Vercel)

Set environment variable:
```
NEXT_PUBLIC_API_URL=https://your-backend-url.railway.app
```

Deploy the `frontend/` directory.

## Development Notes

- Delete `backend/signal_clone.db` to reset and re-seed the database
- API docs available at `/docs` (Swagger UI)
- CORS is enabled for all origins in development

## License

Built as an original assignment submission. Not affiliated with Signal Messenger.
