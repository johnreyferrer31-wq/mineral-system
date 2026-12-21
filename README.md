# AquaPure – Mineral Water Refilling Station Management System

> **Tagline:** *Clean Water, Delivered to Your Door!*

A full-stack web-based ordering and management system for a mineral water refilling station built with **React.js + Vite + Tailwind CSS**, **Firebase Authentication**, and **Cloud Firestore** (with legacy PHP/MySQL reference files also preserved in `backend/` and `database/`).

---

## Firebase Setup Instructions

### 1. Create a Firebase Project
1. Go to [Firebase Console](https://console.firebase.google.com/) and create a new project (e.g., `aquapure-station`).
2. Enable **Authentication** → **Sign-in method** → **Email/Password**.
3. Enable **Firestore Database** → **Create database** (start in test mode or paste the rules from [firestore.rules](file:///c:/Users/LENOVO/OneDrive/Desktop/water%20station%20system/firestore.rules)).

### 2. Add Your Firebase Config to `frontend/.env`
1. In Firebase Console, go to **Project Settings** → **Your Apps** → **Web App (`</>`)** and copy the `firebaseConfig` values.
2. Copy `frontend/.env.example` to `frontend/.env` and paste your credentials:
   ```env
   VITE_FIREBASE_API_KEY=your_api_key
   VITE_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
   VITE_FIREBASE_PROJECT_ID=your_project_id
   VITE_FIREBASE_STORAGE_BUCKET=your_project.firebasestorage.app
   VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
   VITE_FIREBASE_APP_ID=your_app_id
   ```

### 3. Run the App
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173` in your browser. On first load, AquaPure automatically seeds sample mineral water products, promotional codes (`AQUA10`, `WELCOME20`, `BULK50`), and default station settings into Firestore.

### 4. Create an Administrator Account
1. Register a user account normally at `/register`.
2. In **Firebase Console → Firestore Database → `users` collection**, open your user document and change `role` from `"customer"` to `"admin"`.
3. Refresh the page — you now have full access to `/admin`.
