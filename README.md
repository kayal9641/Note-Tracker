# SMMHSS Note tracker

A full-stack notebook distribution and stock management system for schools.

## Features
- Real-time inventory tracking
- Automated backups and restoration
- Transaction history and reporting
- Firebase integrated (Firestore & Auth)

## Prerequisites
- [Node.js](https://nodejs.org/) (Version 18 or higher)
- [npm](https://www.npmjs.com/)
- A Firebase project (for local development, you should use your own credentials)

## Getting Started (Run in VS Code)

### 1. Download or Clone
Extract the ZIP file or clone the repository to your local machine.

### 2. Open in VS Code
Open the project folder in Visual Studio Code.

### 3. Install Dependencies
Open the terminal in VS Code (Ctrl+`) and run:
```bash
npm install
```

### 4. Configure Environment Variables
1. Create a `.env` file in the root directory.
2. Copy the contents of `.env.example` into `.env`.
3. Fill in your `GROQ_API_KEY` (if using AI features) and `APP_URL` (usually `http://localhost:3000`).

### 5. Configure Firebase
Ensure `firebase-applet-config.json` is present in the root directory. This file contains your Firebase project configuration. If you are using your own Firebase project, update this file with your project's credentials.

### 6. Run the Application
In the terminal, run:
```bash
npm run dev
```
The application will be available at `http://localhost:3000`.

## Scripts
- `npm run dev`: Starts the development server (Express + Vite).
- `npm run build`: Builds the client-side files for production.
- `npm run lint`: Checks for TypeScript errors.
- `npm run clean`: Removes the `dist` folder.
