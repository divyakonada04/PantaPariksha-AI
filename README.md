🌾 PantaPariksha AI

AI-Powered Farming Decision Support Platform

PantaPariksha AI is an AI-powered farming decision support platform designed to help farmers and aspiring agricultural entrepreneurs make informed farming decisions. It provides farming-related guidance, AI-powered assistance and voice interaction in Telugu and English through a user-friendly web application.

---

📌 About the Project

Agriculture involves several important decisions, including crop selection, farming practices and managing farming-related challenges. Access to useful information at the right time can help farmers make better-informed decisions.

PantaPariksha AI aims to make farming-related information more accessible through AI-powered assistance, conversational interaction and voice-based responses.

---

✨ Features

- 🌱 Crop Planning: Explore farming-related planning and crop guidance.
- 🤖 AI Farming Assistant: Get assistance with agriculture-related queries.
- 💬 AI Chat: Interact with the farming assistant through text.
- 🎙️ Voice Interaction: Ask questions using voice input.
- 🔊 Text-to-Speech: Listen to assistant responses.
- 🌐 Telugu & English Support: Voice assistance in Telugu and English.
- 📱 Responsive Interface: User-friendly web application.

---

🛠️ Tech Stack

Technology| Purpose
React| Frontend development
Node.js| Backend runtime
Express.js| Backend API
MongoDB| Database
Google Gemini API| AI integration
Text-to-Speech| Voice response generation
Docker| Containerization

---

📂 Project Structure

wisper/
├── backend/
│   ├── src/
│   ├── Dockerfile
│   ├── .dockerignore
│   └── .env.example
│
├── frontend/
│   ├── src/
│   ├── Dockerfile
│   ├── nginx.conf
│   └── .dockerignore
│
├── docker-compose.yml
├── .gitignore
└── README.md

---

⚙️ Prerequisites

Install the following tools before running the project:

- "Node.js" (https://nodejs.org/)
- "MongoDB" (https://www.mongodb.com/)
- "Git" (https://git-scm.com/)
- "Docker Desktop" (https://www.docker.com/products/docker-desktop/) (for Docker execution)

---

🚀 Running the Project Locally

1. Clone the repository

git clone = https://github.com/divyakonada04/PantaPariksha-AI

2. Navigate to the project directory

cd wisper

3. Start the Backend

cd backend
npm install
npm run dev

The backend runs on:

http://localhost:5000

4. Start the Frontend

Open a separate terminal:

cd frontend
npm install
npm run dev

The frontend runs on the development server URL displayed in the terminal, typically:

http://localhost:5173

---

🐳 Running the Backend Using Docker

1. Navigate to the backend directory

cd backend

2. Build the Docker image

docker build -t pantapariksha-backend .

3. Run the Docker container

docker run -p 5000:5000 pantapariksha-backend

The backend server will be accessible at:

http://localhost:5000

4. Backend Health Check

Check the backend health endpoint:

http://localhost:5000/api/health

---

🐳 Docker Application Testing

The project backend can be containerized using Docker to run in an isolated environment.

Docker helps package the backend application and its dependencies into a container for easier execution and testing.

The frontend can also be accessed through its configured Docker container when the frontend container is running.

- Frontend: http://localhost:8080
- Backend: http://localhost:5000
- Backend Health Check: http://localhost:5000/api/health

---

🌾 Project Goal

The goal of PantaPariksha AI is to make farming-related information and decision support more accessible through AI-powered technology, voice interaction and a user-friendly platform.

---
👥 Team Members

This project was developed collaboratively by:

- Divya Konada
- Harika Bantupalli

---

👩‍💻 Developed With

Built with the aim of combining Artificial Intelligence and technology to support smarter farming decisions.

PantaPariksha AI – Smarter decisions for better farming. 🌾
