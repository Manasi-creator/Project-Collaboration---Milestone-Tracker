# Project Collaboration and Milestone Tracker

This repository contains a full-stack project for managing collaborations, milestones, tasks, teams, and attachments. It includes a Node.js backend and a modern frontend.

## Prerequisites
- Node.js (v18+ recommended)
- npm (comes with Node.js)
- MySQL Server

## Setup Instructions

### 1. Clone the Repository
```
git clone <your-repo-url>
cd Project Collaboration and Milestone Tracker
```

### 2. Database Setup
- Create a MySQL database (e.g., `project_collab_db`).
- Import the schema:
  1. Open MySQL command line or a GUI (like phpMyAdmin).
  2. Run:
     ```
     mysql -u <username> -p <database_name> < backend/db/schema.sql
     ```

### 3. Environment Variables
- Copy `.env.example` to `.env` in the `backend/` folder.
- Fill in your database credentials and other secrets.

#### Email Service
The backend includes an email service for notifications (e.g., password reset, project updates). Configure your email credentials in `.env`:
```
EMAIL_USER=your_email@example.com
EMAIL_PASS=your_email_password
```
Supported providers: Gmail, Outlook, etc. For Gmail, you may need to enable "App Passwords" or "Less secure app access" in your account settings.

### 4. Install Dependencies
- Backend:
  ```
  cd backend
  npm install
  ```
- Frontend:
  ```
  cd ../frontend
  npm install
  ```

### 5. Running the Project
- Start the backend server:
  ```
  cd backend
  npm start
  ```
- Start the frontend:
  ```
  cd ../frontend
  npm run dev
  ```

### 6. Accessing the App
- Frontend: http://localhost:5173 (or as shown in terminal)
- Backend API: http://localhost:3000 (default)

## Notes
- Make sure MySQL is running and accessible.
- Update `.env` with correct DB credentials.
- For any issues, check logs or open an issue on GitHub.

---

## Folder Structure
- `backend/` - Node.js Express API
- `frontend/` - React + Vite frontend

## Contributing
Pull requests and suggestions are welcome!

## License
Specify your license here.
