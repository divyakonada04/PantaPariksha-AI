🌾 PantaPariksha AI – AI-Powered Farming Decision Support Platform

PantaPariksha AI is an AI-powered farming decision support platform designed to help farmers access farming-related information through an interactive chat and voice assistant.

The platform supports Telugu and English to make farming guidance more accessible.
---

🌟 Features

- 🌱 Crop Guidance: Farming-related guidance and suggestions.
- 🤖 AI Farming Assistant: Ask farming-related questions and receive AI-powered responses.
- 💬 Chat Interface: Interact with the farming assistant through text.
- 🎤 Voice Assistant: Ask questions using voice input.
- 🔊 Text-to-Speech: Listen to assistant responses.
- 🌐 Multilingual Support
- 📱 Responsive Design: Accessible through different screen sizes.
---

🛠️ Tech Stack

- Frontend: React, CSS
- Backend: Node.js, Express.js
- Database: MongoDB
- AI: Google Gemini API
- Speech Recognition: Browser SpeechRecognition API
- Text-to-Speech: Built-in Google TTS integration
- Containerization: Docker, Docker Compose
- Web Server: Nginx
---

📁 Project Structure

PantaPariksha-AI/
│
├── backend/
│   ├── src/
│   ├── Dockerfile
│   ├── .env.example
│   └── package.json
│
├── frontend/
│   ├── src/
│   ├── Dockerfile
│   ├── nginx.conf
│   └── package.json
│
├── docker-compose.yml
└── README.md

📋 Prerequisites

Install the following before running the project:

- "Git" (https://git-scm.com/)
- "Node.js" (https://nodejs.org/)
- "Docker Desktop" (https://www.docker.com/products/docker-desktop/)

For the Docker setup, Docker Desktop must be installed and running.
---

🚀 Run the Project Using Docker

Docker Compose starts the frontend, backend and MongoDB together. You don't need to install MongoDB separately when using this setup.

Step 1: Clone the Repository

Open a terminal or command prompt and run:

git clone https://github.com/divyakonada04/PantaPariksha-AI

Navigate into the project folder:

cd PantaPariksha-AI

Step 2: Configure Environment Variables

Navigate to the backend environment configuration.

If the repository contains "backend/.env.example", create your ".env" file from it.

Windows Command Prompt:

copy backend\.env.example backend\.env

Open "backend/.env" and configure the required environment variables.

Add your Gemini API key if AI-powered responses require it.

Never upload your actual API keys or secrets to GitHub.

Step 3: Build and Start the Application

Run this command from the project root directory:

docker compose up --build

Docker Compose will:

- Build the frontend and backend Docker images.
- Start the MongoDB container.
- Start the backend server.
- Start the frontend web server.
- Connect the services through the Docker network.

Wait until the containers finish starting.

Step 4: Open the Application

Open your browser and visit:

Web Application:

http://localhost:8080

Backend Health Check:

http://localhost:8080/api/health

You can now explore PantaPariksha AI.

Step 5: Stop the Application

To stop the running containers, open the terminal in the project folder and run:

docker compose down

This stops and removes the containers. MongoDB data is preserved in the Docker volume.

To stop the application and remove the stored MongoDB volume as well:

docker compose down -v

Warning: The "-v" command removes the persisted MongoDB data.

---

🐳 Run Backend Separately Using Docker

This method builds and runs only the backend Docker container.

Step 1: Navigate to the Backend Folder

cd backend

Step 2: Build the Docker Image

docker build -t pantapariksha-backend .

Step 3: Run the Docker Container

docker run -p 5000:5000 pantapariksha-backend

The backend server will be available at:

http://localhost:5000

This standalone setup runs the backend container only. Database and environment configuration may be required for database-dependent and AI features.

---

💻 Run the Project Locally Without Docker

Prerequisites

- Node.js
- MongoDB
- Gemini API key, if required for AI responses

Step 1: Clone the Repository

git clone https://github.com/divyakonada04/PantaPariksha-AI
cd PantaPariksha-AI

Step 2: Configure the Backend

Navigate to the backend folder:

cd backend

Install dependencies:

npm install

Create a ".env" file and configure the required environment variables, including MongoDB connection details and Gemini API key if required.

Step 3: Start the Backend

npm run dev

Step 4: Start the Frontend

Open another terminal in the project root.

Navigate to the frontend folder:

cd frontend

Install dependencies:

npm install

Start the frontend:

npm run dev

Open the local URL displayed by Vite in the terminal.

---

🔐 Environment Variables

The backend uses environment variables for configuration.

Variable| Description
"PORT"| Backend server port
"MONGODB_URI"| MongoDB connection string
"GEMINI_API_KEY"| API key for Gemini AI

Configure these variables in the backend ".env" file as required by the application.
---

🐳 Docker Services

Service| Description
Frontend| React application served through Nginx
Backend| Node.js and Express API
MongoDB| Database for storing application data

Docker Compose manages the communication between these services.
---

🎯 Project Goal

The goal of PantaPariksha AI is to make farming-related information more accessible through an AI-powered, voice-friendly and multilingual platform.
---

👥 Team Members

This project was developed collaboratively by:

- Divya Konada 
- Harika Bantupalli
---

👩‍💻 Developed With

Built with the aim of combining Artificial Intelligence and technology to support smarter farming decisions.

PantaPariksha AI – Smarter decisions for better farming. 🌾

