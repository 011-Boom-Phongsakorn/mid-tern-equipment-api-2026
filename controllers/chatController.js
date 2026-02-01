const Message = require('../models/Message');

// @desc    Get chat rooms (admin - see all user rooms)
// @route   GET /api/chat/rooms
const getRooms = async (req, res) => {
    try {
        // Get distinct rooms with last message
        const rooms = await Message.aggregate([
            {
                $group: {
                    _id: '$room',
                    lastMessage: { $last: '$message' },
                    lastMessageTime: { $last: '$createdAt' },
                    unreadCount: {
                        $sum: {
                            $cond: [
                                { $and: [{ $eq: ['$read', false] }, { $eq: ['$senderRole', 'user'] }] },
                                1,
                                0
                            ]
                        }
                    }
                }
            },
            { $sort: { lastMessageTime: -1 } }
        ]);

        // Populate user info
        const User = require('../models/User');
        const populatedRooms = await Promise.all(
            rooms.map(async (room) => {
                const userId = room._id.replace('user_', '');
                const user = await User.findById(userId).select('name email');
                return {
                    ...room,
                    user: user || { name: 'Unknown', email: '' }
                };
            })
        );

        res.json(populatedRooms);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

// @desc    Get messages for a room
// @route   GET /api/chat/:room
const getMessages = async (req, res) => {
    try {
        const { room } = req.params;
        const messages = await Message.find({ room })
            .sort({ createdAt: 1 })
            .limit(100);

        res.json(messages);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

// @desc    Mark messages as read
// @route   PUT /api/chat/:room/read
const markAsRead = async (req, res) => {
    try {
        const { room } = req.params;
        await Message.updateMany(
            { room, read: false },
            { $set: { read: true } }
        );
        res.json({ message: 'Messages marked as read' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

module.exports = {
    getRooms,
    getMessages,
    markAsRead
};
