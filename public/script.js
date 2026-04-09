const socket = io();

// DOM Elements
const usernameModal = document.getElementById('username-modal');
const usernameForm = document.getElementById('username-form');
const usernameInput = document.getElementById('username-input');
const usernameError = document.getElementById('username-error');

const appContainer = document.getElementById('app-container');
const displayUsername = document.getElementById('display-username');
const themeToggleBtn = document.getElementById('theme-toggle-btn');

const userSearchInput = document.getElementById('user-search');
const searchResults = document.getElementById('search-results');
const friendsList = document.getElementById('friends-list');

const chatHeaderInfo = document.getElementById('chat-header-info');
const chatPartnerName = document.getElementById('chat-partner-name');
const noChatSelected = document.getElementById('no-chat-selected');

const messagesContainer = document.getElementById('messages-container');
const chatInputArea = document.getElementById('chat-input-area');
const chatForm = document.getElementById('chat-form');
const messageInput = document.getElementById('message-input');
const emojiBtn = document.getElementById('emoji-btn');

const notificationSound = document.getElementById('notification-sound');

// State
let myUsername = '';
let currentChatPartner = null;

// Messages structure: { [partnerName]: [{ sender, text, timestamp }] }
const chatHistory = {};
// List of friends we interacted with
const activeChats = new Set();
// Online users cache
let onlineUsers = [];

// Initialize
function init() {
    // Check Theme
    const currentTheme = localStorage.getItem('chatio_theme') || 'dark';
    if (currentTheme === 'light') {
        document.body.classList.add('light-theme');
    }

    // Check if username is in localStorage
    const savedName = localStorage.getItem('chatio_username');
    if (savedName) {
        attemptLogin(savedName);
    } else {
        usernameInput.focus();
    }
}

// Theme Toggle Listener
themeToggleBtn.addEventListener('click', () => {
    document.body.classList.toggle('light-theme');
    const isLight = document.body.classList.contains('light-theme');
    localStorage.setItem('chatio_theme', isLight ? 'light' : 'dark');
});

// ----------------------------------------------------
// Authentication / Username logic
// ----------------------------------------------------
usernameForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const desiredName = usernameInput.value.trim();
    attemptLogin(desiredName);
});

function attemptLogin(name) {
    if(!name) return;
    
    socket.emit('register', name, (response) => {
        if (response.success) {
            myUsername = name;
            localStorage.setItem('chatio_username', name);
            
            // UI Updates
            usernameModal.classList.add('hidden');
            appContainer.classList.remove('hidden');
            displayUsername.textContent = myUsername;
            
        } else {
            usernameError.textContent = response.message;
            localStorage.removeItem('chatio_username');
        }
    });
}

// ----------------------------------------------------
// Socket Listeners
// ----------------------------------------------------

socket.on('online_users', (users) => {
    onlineUsers = users;
    renderFriendsList();
});

socket.on('receive_message', (messagePayload) => {
    const { sender, text, timestamp } = messagePayload;
    
    // Play sound
    notificationSound.play().catch(e => console.log('Audio error:', e));

    storeMessage(sender, messagePayload);
    
    // Add to active chats if not exist
    activeChats.add(sender);
    
    // Update UI
    if (currentChatPartner === sender) {
        renderMessages(sender);
    } else {
        renderFriendsList(); // re-render to show unread badge (conceptualized)
    }
});

// ----------------------------------------------------
// UI Logic - Side Bar
// ----------------------------------------------------

// Handle Search
let searchTimeout;
userSearchInput.addEventListener('input', (e) => {
    const query = e.target.value.trim();
    clearTimeout(searchTimeout);
    
    if (!query) {
        searchResults.classList.add('hidden');
        return;
    }

    searchTimeout = setTimeout(() => {
        socket.emit('search_users', query, (results) => {
            renderSearchResults(results);
        });
    }, 300);
});

function renderSearchResults(results) {
    searchResults.innerHTML = '';
    
    if (results.length === 0) {
        searchResults.innerHTML = '<div class="search-item" style="color: var(--text-secondary); cursor: default;">No users found</div>';
    } else {
        results.forEach(user => {
            const div = document.createElement('div');
            div.className = 'search-item';
            div.innerHTML = `
                <div class="avatar">${user.charAt(0).toUpperCase()}</div>
                <span>${user}</span>
            `;
            div.addEventListener('click', () => {
                startChatWith(user);
                searchResults.classList.add('hidden');
                userSearchInput.value = '';
            });
            searchResults.appendChild(div);
        });
    }
    searchResults.classList.remove('hidden');
}

// Hide search on document click
document.addEventListener('click', (e) => {
    if (!e.target.closest('.search-container')) {
        searchResults.classList.add('hidden');
    }
});

function renderFriendsList() {
    friendsList.innerHTML = '';
    
    if (activeChats.size === 0) {
        friendsList.innerHTML = '<div class="empty-state">Search for active users to start chatting</div>';
        return;
    }

    // Sort active chats by most recent message (ideally)
    activeChats.forEach(friend => {
        const isOnline = onlineUsers.includes(friend);
        
        const div = document.createElement('div');
        div.className = `friend-item ${currentChatPartner === friend ? 'active' : ''}`;
        
        div.innerHTML = `
            <div class="friend-info">
                <div class="avatar">${friend.charAt(0).toUpperCase()}</div>
                <div>
                    <div>${friend}</div>
                    <div style="font-size: 0.75rem; color: var(--text-secondary); margin-top: 2px;">
                        <span class="status-indicator ${isOnline ? 'online' : 'offline'}" style="width: 8px; height: 8px; margin-right: 4px;"></span>
                        ${isOnline ? 'Online' : 'Offline'}
                    </div>
                </div>
            </div>
        `;
        
        div.addEventListener('click', () => startChatWith(friend));
        friendsList.appendChild(div);
    });
}

function startChatWith(partner) {
    currentChatPartner = partner;
    activeChats.add(partner);
    
    // Update Header
    chatPartnerName.textContent = partner;
    noChatSelected.classList.add('hidden');
    chatHeaderInfo.classList.remove('hidden');
    
    // Show input area
    chatInputArea.classList.remove('hidden');
    
    // Render list to update 'active' class
    renderFriendsList();
    
    // Render Messages
    renderMessages(partner);
    messageInput.focus();
}

// ----------------------------------------------------
// UI Logic - Chat Window
// ----------------------------------------------------

function storeMessage(partner, message) {
    if (!chatHistory[partner]) {
        chatHistory[partner] = [];
    }
    chatHistory[partner].push(message);
}

chatForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const text = messageInput.value.trim();
    
    if (!text || !currentChatPartner) return;
    
    const timestamp = new Date().toISOString();
    
    const payload = {
        recipient: currentChatPartner,
        text: text
    };
    
    // Send to server
    socket.emit('private_message', payload);
    
    // Store locally and render optimistically
    const localMessage = { sender: myUsername, text, timestamp };
    storeMessage(currentChatPartner, localMessage);
    renderMessages(currentChatPartner);
    
    messageInput.value = '';
});

// Format ISO date to readable time
function formatTime(isoString) {
    const raw = new Date(isoString);
    return raw.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function renderMessages(partner) {
    messagesContainer.innerHTML = '';
    
    const messages = chatHistory[partner] || [];
    
    if (messages.length === 0) {
        messagesContainer.innerHTML = `<div class="empty-chat-state">No messages yet. Send a 'Hi!'</div>`;
        return;
    }
    
    messages.forEach(msg => {
        const isMe = msg.sender === myUsername;
        
        const wrapper = document.createElement('div');
        wrapper.className = `message ${isMe ? 'sent' : 'received'}`;
        
        wrapper.innerHTML = `
            <div class="message-content">
                ${escapeHTML(msg.text)}
            </div>
            <div class="message-time">${formatTime(msg.timestamp)}</div>
        `;
        
        messagesContainer.appendChild(wrapper);
    });
    
    // Auto scroll bottom
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
}

// Security: Basic HTML escaper
function escapeHTML(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
}

// Fun Emoji Option (Extra features)
const emojis = ['😀', '😂', '😍', '🔥', '👍', '🎉', '🚀', '👀'];
emojiBtn.addEventListener('click', () => {
    const randomEmoji = emojis[Math.floor(Math.random() * emojis.length)];
    messageInput.value += randomEmoji;
    messageInput.focus();
});

// Start app
init();
