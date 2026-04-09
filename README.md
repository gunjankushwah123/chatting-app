# Chatio - Realtime Web Chat

This is a fast, real-time messaging application built with Node.js, Express, and Socket.io. It uses no persistent database dependencies out of the box (runs entirely in-memory) for ultra-fast and simple deployments.

## Features
- Real-time instant messaging using WebSockets.
- Zero-friction "No Login" flow, simply enter a unique username.
- Client-side persistence for remembering themes and usernames.
- Premium Glassmorphism UI with Dark and Light Mode toggle.

## How to Deploy

Because this application relies on WebSockets for real-time messaging, it is highly recommended to deploy to a service that natively supports long-lived connections, such as **Render**, **Railway**, or **Heroku**. 

Serverless environments (like standard Vercel configurations) often close WebSocket connections prematurely, so using a standard Node.js server container is preferred.

### 1. Deploying to Render / Railway (Easiest)
1. Push this repository to GitHub.
2. Sign in to Render or Railway.
3. Create a **New Web Service** and authorize your GitHub repository.
4. The service will automatically detect Node.js because of the `package.json`.
5. **Build Command:** `npm install`
6. **Start Command:** `npm start`
7. Click Deploy! Your application will be live over HTTPS.

### 2. Deploying with Docker
A `Dockerfile` is included in this repository. You can deploy it to any Docker-compatible hosting setup (e.g., AWS Elastic Beanstalk, DigitalOcean Apps, or your own VPS).
```bash
docker build -t chatio-app .
docker run -p 3000:3000 chatio-app
```

## Local Development
1. Install Node.js
2. Run `npm install`
3. Run `npm start`
4. Access at `http://localhost:3000`
