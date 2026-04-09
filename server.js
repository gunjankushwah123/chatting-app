const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

// Serve static files from the 'public' directory
app.use(express.static(path.join(__dirname, 'public')));

// In-memory data structures
// Maps username -> socketId
const users = {};
// Maps socketId -> username
const socketUserMap = {};

io.on('connection', (socket) => {
    console.log('A user connected:', socket.id);

    // Handle user registration with a username
    socket.on('register', (username, callback) => {
        if (!username || username.trim() === '') {
            return callback({ success: false, message: 'Username cannot be empty.' });
        }
        
        const safeUsername = username.trim();
        
        // Prevent duplicate usernames
        if (users[safeUsername]) {
            return callback({ success: false, message: 'Username is already taken. Please choose another.' });
        }

        // Register user
        users[safeUsername] = socket.id;
        socketUserMap[socket.id] = safeUsername;

        console.log(`User registered: ${safeUsername} -> ${socket.id}`);
        
        callback({ success: true });
        
        // Broadcast the updated online users list
        io.emit('online_users', Object.keys(users));
    });

    // Handle searching for users
    socket.on('search_users', (query, callback) => {
        if (!query) {
            return callback([]);
        }
        
        const lowerQuery = query.toLowerCase();
        const matches = Object.keys(users).filter(name => 
            name.toLowerCase().includes(lowerQuery) && name !== socketUserMap[socket.id]
        );
        
        callback(matches);
    });

    // Handle incoming private messages
    socket.on('private_message', (data) => {
        const { recipient, text } = data;
        const sender = socketUserMap[socket.id];

        if (!sender) return; // User not registered
        if (!recipient || !users[recipient]) return; // Recipient not found

        const timestamp = new Date().toISOString();
        
        // Prepare message payload
        const messagePayload = {
            sender,
            text,
            timestamp
        };

        // Send to targeted recipient
        io.to(users[recipient]).emit('receive_message', messagePayload);
        
        // We could also send an acknowledgement to the sender if needed,
        // but typically the client optimistically renders the message.
    });

    // Handle user disconnect
    socket.on('disconnect', () => {
        console.log('User disconnected:', socket.id);
        const username = socketUserMap[socket.id];
        
        if (username) {
            delete users[username];
            delete socketUserMap[socket.id];
            
            // Broadcast the updated online users list
            io.emit('online_users', Object.keys(users));
        }
    });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
    console.log(`Server listening on port ${PORT}`);
});
