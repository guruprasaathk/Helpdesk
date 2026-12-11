# AI-Powered IT Helpdesk Assistant (MERN + RAG)

A full-stack IT Helpdesk Assistant built with **MongoDB, Express.js, React, and Node.js** featuring **Role-Based Access Control (Admin, IT Support Staff, Employee)**, full **Ticket Lifecycle Management**, **In-App Notifications**, **Knowledge Base Document Indexing (PDF/TXT)**, and an **AI Troubleshooting Assistant powered by Retrieval-Augmented Generation (RAG)**.

---

## Key Features

- **Role-Based Authentication (JWT + bcrypt):**
  - **Admin:** View all tickets, manage users, add IT support staff, assign tickets, monitor staff workload, upload/delete knowledge base guides, and view organization-wide dashboard analytics.
  - **IT Support Staff:** View assigned & unassigned tickets, accept tickets, update ticket statuses (`Open`, `Assigned`, `In Progress`, `Pending`, `Resolved`, `Closed`), add troubleshooting notes, and submit resolutions.
  - **Employee:** Register & log in, chat with the AI Troubleshooting Assistant, create support tickets (with optional file attachments), track ticket progress & resolution history, and receive in-app notifications.
- **AI Troubleshooting Assistant (RAG):**
  - Converts user queries into embeddings and retrieves relevant chunks from uploaded troubleshooting guides.
  - Supports **Mock/Demo Mode** out of the box (no external API keys required) as well as live **Google Gemini**, **OpenAI**, and **Groq** LLMs.
  - Supports **MongoDB Hybrid Vector Search**, **Pinecone**, or **ChromaDB** for vector storage.
  - Strictly cites retrieved knowledge base documents, asks whether the issue was resolved, and offers one-click ticket creation pre-filled with the issue context when unresolved.
- **Knowledge Base Management:**
  - Upload `.pdf` and `.txt` troubleshooting guides; automatically extracts text, splits into overlapping chunks, generates embeddings, and indexes them.

---

## Project Structure

```
d:\Helpdesk\
├── backend/
│   ├── config/          # MongoDB connection and env validation
│   ├── controllers/     # Route controllers (Auth, Tickets, Staff, AI, Knowledge, Dashboard, Notifications)
│   ├── middleware/      # JWT auth, RBAC, Multer file upload, error handling
│   ├── models/          # Mongoose schemas (User, Ticket, KnowledgeDocument, KnowledgeChunk, TicketActivity, Notification)
│   ├── routes/          # Express REST API routers
│   ├── services/        # RAG pipeline, embeddings, vector store, LLM adapters, notifications
│   ├── uploads/         # Uploaded ticket attachments and knowledge guides
│   ├── utils/           # JWT generator, text chunker, similarity scoring, optional demo seed script
│   ├── .env.example     # Environment variable template
│   └── server.js        # Express entry point
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/  # Layout, Sidebar, Notifications bell, ProtectedRoute, Status badges
│   │   ├── context/     # AuthContext
│   │   ├── pages/       # Dashboard, AI Troubleshooter, Tickets, Ticket Details, KB, Staff, Users, Login/Register
│   │   ├── services/    # Axios API client
│   │   ├── App.js       # React Router routes
│   │   └── index.js     # React entry point
│   ├── vercel.json      # SPA rewrite rules for Vercel deployment
│   └── vite.config.js   # Vite + dev API proxy config
├── render.yaml          # Render deployment blueprint for backend
└── .gitignore
```

---

## Prerequisites

- **Node.js** v18+ (tested with Node v24)
- **MongoDB** (Local MongoDB Community Server OR MongoDB Atlas cloud cluster)
- *(Optional)* API key for **Google Gemini**, **OpenAI**, or **Groq** if you want to switch from **Mock/Demo Mode** to **Live AI Mode**

---

## Local Installation & Setup

### 1. Configure Backend Environment

```bash
cd backend
npm install
cp .env.example .env
```

Edit `backend/.env` with your values:

```env
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:5173
MONGO_URI=mongodb://127.0.0.1:27017/it_helpdesk
JWT_SECRET=your_long_random_secret_here
JWT_EXPIRES_IN=7d

# AI Mode: mock | gemini | openai | groq
AI_PROVIDER=mock
AI_MODEL=gemini-2.5-flash

# Embedding Mode: mock | gemini | openai
EMBEDDING_PROVIDER=mock
EMBEDDING_MODEL=text-embedding-004

# Vector DB: mongodb | pinecone | chroma
VECTOR_DB_PROVIDER=mongodb
```

### 2. Optional: Seed Demo Users & Troubleshooting Guides

Make sure MongoDB is running, then run:

```bash
cd backend
npm run seed
```

This creates demo accounts and indexes 5 starter IT troubleshooting guides (Wi-Fi, Slow System, Printer, Login Lockout, Blue Screen):
- **Admin:** `admin@helpdesk.local` / `Admin@123`
- **IT Staff:** `staff@helpdesk.local` / `Password@123`
- **Employee:** `employee@helpdesk.local` / `Password@123`

### 3. Start Backend Server

```bash
cd backend
npm run dev
```

### 4. Configure & Start Frontend

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

Open `http://localhost:5173` in your browser.

---

## How to Obtain & Connect External API Keys

1. **MongoDB Atlas (Cloud Database):**
   - Sign in to https://www.mongodb.com/atlas -> Create a free **M0** cluster -> Add a database user -> Allow network access (`0.0.0.0/0` for cloud hosting) -> Copy the driver connection string into `MONGO_URI` in `backend/.env`.
2. **Google Gemini API (Free tier available):**
   - Visit Google AI Studio (https://aistudio.google.com/apikey) -> Create API Key -> Set `AI_PROVIDER=gemini`, `EMBEDDING_PROVIDER=gemini`, and `GEMINI_API_KEY=...` in `backend/.env`.
3. **OpenAI API:**
   - Visit https://platform.openai.com/api-keys -> Create secret key -> Set `AI_PROVIDER=openai`, `EMBEDDING_PROVIDER=openai`, `AI_MODEL=gpt-4o-mini`, `EMBEDDING_MODEL=text-embedding-3-small`, and `OPENAI_API_KEY=...`.
4. **Groq API (Fast inference):**
   - Visit https://console.groq.com/keys -> Create API Key -> Set `AI_PROVIDER=groq`, `AI_MODEL=llama-3.3-70b-versatile`, `GROQ_API_KEY=...`. Pair `EMBEDDING_PROVIDER` with `mock` or `gemini`/`openai`.
5. **Pinecone (Optional Cloud Vector DB):**
   - Visit https://app.pinecone.io -> Create serverless index matching your embedding dimensions (`768` for Gemini `text-embedding-004`, `1536` for OpenAI `text-embedding-3-small`, `128` for Mock embeddings) -> Set `VECTOR_DB_PROVIDER=pinecone`, `PINECONE_API_KEY=...`, `PINECONE_INDEX_HOST=https://...`.

> **Security Reminder:** Never put API keys in `frontend/.env` or React components. All AI & database secrets remain strictly inside `backend/.env`.

---

## REST API & Postman Testing Guide

Base URL: `http://localhost:5000/api`

1. **Health Check:** `GET /api/health`
2. **Register Employee:** `POST /api/auth/register` (`{ "name", "email", "password", "department" }`)
3. **Login:** `POST /api/auth/login` (`{ "email", "password" }`) -> copy `token` and set `Authorization: Bearer <token>` header in Postman.
4. **Profile:** `GET /api/auth/profile`
5. **Create Ticket:** `POST /api/tickets` (multipart form-data or JSON: `title`, `description`, `category`, `priority`, optional `attachment`)
6. **List / Search / Filter Tickets:** `GET /api/tickets?search=wifi&status=Open&priority=High`
7. **Ticket Details:** `GET /api/tickets/:id`
8. **Update Ticket:** `PUT /api/tickets/:id`
9. **Assign Ticket (Admin/Staff):** `PUT /api/tickets/:id/assign` (`{ "staffId": "..." }`)
10. **Update Ticket Status (Admin/Staff):** `PUT /api/tickets/:id/status` (`{ "status": "Resolved", "resolution": "Reset network adapter" }`)
11. **Delete Ticket:** `DELETE /api/tickets/:id`
12. **Staff Management (Admin):** `GET /api/staff` and `POST /api/staff`
13. **Upload Knowledge Guide (Admin):** `POST /api/knowledge/upload` (form-data `file` [.pdf/.txt], `documentName`, `category`)
14. **List / Delete Knowledge Guides:** `GET /api/knowledge`, `DELETE /api/knowledge/:id`
15. **AI Troubleshooting:** `POST /api/ai/chat` (`{ "message": "My laptop is not connecting to Wi-Fi." }`)
16. **Dashboard Stats:** `GET /api/dashboard/stats`
17. **Notifications:** `GET /api/notifications`, `PUT /api/notifications/:id/read`, `PUT /api/notifications/read-all`

---

## Production Build & Deployment

### Backend (Render / Railway)
1. Push repository to GitHub.
2. Create a Web Service pointing to `backend/` (or use `render.yaml`).
3. Set Build Command: `npm install`, Start Command: `npm start`.
4. Add environment variables (`MONGO_URI`, `JWT_SECRET`, `CLIENT_URL`, `AI_PROVIDER`, etc.) in the platform dashboard.

### Frontend (Vercel / Netlify)
1. Build verification locally:
   ```bash
   cd frontend
   npm run build
   ```
2. On **Vercel**: Import the GitHub repo, set Root Directory to `frontend`, Build Command `npm run build`, Output Directory `dist`, and set environment variable:
   ```env
   VITE_API_URL=https://your-backend-domain.onrender.com/api
   ```
   (`frontend/vercel.json` is already included to support client-side React Router paths.)
3. Update `CLIENT_URL` on your backend host to match your deployed frontend URL for strict production CORS.
