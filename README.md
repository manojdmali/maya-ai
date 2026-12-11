# Maya AI 🤖

An intelligent, full-stack conversational AI web application built with TypeScript, Vite, and a Node/Bun backend.

---

## ✨ Features

- **Conversational AI Interface:** Responsive, modern web UI powered by Vite and TypeScript.
- **Full-Stack Architecture:** Dedicated backend server (`server.ts`) for secure API key handling, AI model orchestration, and request routing.
- **Fast Runtime Support:** Compatible with both **Bun** (`bun.lock`) and **Node.js** (`package-lock.json`).
- **Environment-Driven Configuration:** Clean separation of secrets and runtime settings via `.env`.

---

## 🛠️ Tech Stack

- **Frontend:** TypeScript, HTML5, Vite (`src/`, `index.html`, `vite.config.ts`)
- **Backend:** TypeScript (`server.ts`)
- **Runtime & Package Managers:** Bun / Node.js & npm

---

## 📂 Project Structure

```text
maya-ai/
├── public/             # Static assets
├── src/                # Frontend application source code
├── .env.example        # Environment variable template
├── index.html          # Application entry HTML
├── metadata.json       # Application metadata & configuration
├── package.json        # Dependencies and scripts
├── server.ts           # Backend API server
├── tsconfig.json       # TypeScript compiler configuration
└── vite.config.ts      # Vite bundler configuration

```


## 🚀 Getting Started

### Prerequisites

- [Bun](https://bun.sh/) (recommended) **or** [Node.js](https://nodejs.org/) (v18+)

### 1. Clone the Repository

```bash
git clone https://github.com/manojdmali/maya-ai.git
cd maya-ai
```

### 2. Install Dependencies

Using **Bun**:
```bash
bun install
```

Or using **npm**:
```bash
npm install
```

### 3. Configure Environment Variables

Copy the example environment file and add your API keys and configuration:

```bash
cp .env.example .env
```

Update `.env` with your required credentials (e.g., LLM provider API keys, port settings).

### 4. Run the Application

**Development Mode:**
```bash
bun run dev
# or
npm run dev
```

**Production Build:**
```bash
bun run build
# or
npm run build
```

---

## 🤝 Contributing

Contributions, issues, and feature requests are welcome! Feel free to check the [issues page](https://github.com/manojdmali/maya-ai/issues).

---

## 👤 Author

**Manoj Devram Mali**
- GitHub: [@manojdmali](https://github.com/manojdmali)
