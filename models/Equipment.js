const mongoose = require('mongoose');

const equipmentSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, 'Equipment name is required'],
        trim: true
    },
    description: {
        type: String,
        required: [true, 'Description is required']
    },
    category: {
        type: String,
        required: [true, 'Category is required'],
        enum: ['camera', 'projector', 'camping', 'audio', 'lighting', 'other']
    },
    pricePerDay: {
        type: Number,
        required: [true, 'Price per day is required'],
        min: 0
    },
    images: [{
        type: String
    }],
    stock: {
        type: Number,
        required: true,
        default: 1,
        min: 0
    },
    available: {
        type: Boolean,
        default: true
    },
    specifications: {
        type: Map,
        of: String
    },
    createdBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    }
}, {
    timestamps: true
});

// Index for search
equipmentSchema.index({ name: 'text', description: 'text' });

module.exports = mongoose.model('Equipment', equipmentSchema);
