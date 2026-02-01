const express = require('express');
const cors = require('cors');
const http = require('http');
const { Server } = require('socket.io');
const dotenv = require('dotenv');
const jwt = require('jsonwebtoken');
const connectDB = require('./config/db');
const Message = require('./models/Message');

// Load env vars
dotenv.config();

// Connect to database
connectDB();

const app = express();
const server = http.createServer(app);

// CORS origins from environment
const corsOrigins = process.env.CLIENT_URL
    ? [process.env.CLIENT_URL, 'http://localhost:5173']
    : ['http://localhost:5173', 'http://127.0.0.1:5173'];

const io = new Server(server, {
    cors: {
        origin: corsOrigins,
        methods: ['GET', 'POST'],
        credentials: true
    }
});

// Middleware
app.use(cors({
    origin: corsOrigins,
    credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));


// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/equipment', require('./routes/equipment'));
app.use('/api/bookings', require('./routes/booking'));
app.use('/api/upload', require('./routes/upload'));
app.use('/api/users', require('./routes/users'));
app.use('/api/chat', require('./routes/chat'));

// Health check
app.get('/api/health', (req, res) => {
    res.json({ status: 'OK', message: 'Equipment Rental API is running' });
});

// Socket.io authentication middleware
io.use((socket, next) => {
    const token = socket.handshake.auth.token;
    if (!token) {
        return next(new Error('Authentication error'));
    }
    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        socket.user = decoded;
        next();
    } catch (err) {
        next(new Error('Authentication error'));
    }
});

// Socket.io connection handling
io.on('connection', (socket) => {
    console.log(`User connected: ${socket.user.id}`);

    // Join user's personal room
    const userRoom = `user_${socket.user.id}`;
    socket.join(userRoom);

    // Admin joins all rooms
    if (socket.user.role === 'admin') {
        socket.join('admin_room');
    }

    // Handle joining a specific chat room
    socket.on('join_room', (room) => {
        socket.join(room);
        console.log(`User ${socket.user.id} joined room: ${room}`);
    });

    // Handle sending messages
    socket.on('send_message', async (data) => {
        try {
            const { room, message, image } = data;

            // Save message to database
            const newMessage = await Message.create({
                room,
                sender: socket.user.id,
                senderName: socket.user.name || 'Unknown',
                senderRole: socket.user.role,
                message: message || '',
                image: image || null
            });

            // Emit to room
            io.to(room).emit('receive_message', {
                _id: newMessage._id,
                room,
                sender: socket.user.id,
                senderName: newMessage.senderName,
                senderRole: newMessage.senderRole,
                message: newMessage.message,
                image: newMessage.image,
                createdAt: newMessage.createdAt
            });

            // Notify admins of new message from user
            if (socket.user.role === 'user') {
                io.to('admin_room').emit('new_message_notification', {
                    room,
                    senderName: newMessage.senderName,
                    message: newMessage.message || (newMessage.image ? '📷 รูปภาพ' : '')
                });
            }
        } catch (error) {
            console.error('Error sending message:', error);
            socket.emit('error', { message: 'Failed to send message' });
        }
    });

    // Handle typing indicator
    socket.on('typing', (data) => {
        socket.to(data.room).emit('user_typing', {
            userId: socket.user.id,
            name: socket.user.name
        });
    });

    // Handle stop typing
    socket.on('stop_typing', (data) => {
        socket.to(data.room).emit('user_stop_typing', {
            userId: socket.user.id
        });
    });

    socket.on('disconnect', () => {
        console.log(`User disconnected: ${socket.user.id}`);
    });
});

// Error handler
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({ message: 'Something went wrong!', error: err.message });
});

const PORT = process.env.PORT || 5000;

server.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
