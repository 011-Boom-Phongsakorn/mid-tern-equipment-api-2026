const Booking = require('../models/Booking');
const Equipment = require('../models/Equipment');

// @desc    Create new booking
// @route   POST /api/bookings
const create = async (req, res) => {
    try {
        const { equipmentId, startDate, endDate, quantity, notes } = req.body;

        // Get equipment and validate
        const equipment = await Equipment.findById(equipmentId);
        if (!equipment) {
            return res.status(404).json({ message: 'Equipment not found' });
        }

        if (!equipment.available) {
            return res.status(400).json({ message: 'Equipment is not available' });
        }

        if (quantity > equipment.stock) {
            return res.status(400).json({ message: 'Not enough stock available' });
        }

        // Calculate total price
        const start = new Date(startDate);
        const end = new Date(endDate);
        const diffTime = Math.abs(end - start);
        const rentalDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
        const totalPrice = equipment.pricePerDay * rentalDays * quantity;

        // Create booking
        const booking = await Booking.create({
            user: req.user._id,
            equipment: equipmentId,
            startDate: start,
            endDate: end,
            quantity,
            totalPrice,
            notes: notes || ''
        });

        // Reduce stock
        equipment.stock -= quantity;
        if (equipment.stock <= 0) {
            equipment.available = false;
        }
        await equipment.save();

        // Populate and return
        const populatedBooking = await Booking.findById(booking._id)
            .populate('equipment', 'name images pricePerDay')
            .populate('user', 'name email');

        res.status(201).json(populatedBooking);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

// @desc    Get current user's bookings
// @route   GET /api/bookings/my
const getUserBookings = async (req, res) => {
    try {
        const bookings = await Booking.find({ user: req.user._id })
            .populate('equipment', 'name images pricePerDay category')
            .sort({ createdAt: -1 });

        res.json(bookings);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

// @desc    Get all bookings (admin)
// @route   GET /api/bookings
const getAllBookings = async (req, res) => {
    try {
        const { status } = req.query;
        let query = {};

        if (status) {
            query.status = status;
        }

        const bookings = await Booking.find(query)
            .populate('equipment', 'name images pricePerDay category')
            .populate('user', 'name email')
            .sort({ createdAt: -1 });

        res.json(bookings);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

// @desc    Update booking status (admin)
// @route   PUT /api/bookings/:id/status
const updateStatus = async (req, res) => {
    try {
        const { status } = req.body;
        const booking = await Booking.findById(req.params.id);

        if (!booking) {
            return res.status(404).json({ message: 'Booking not found' });
        }

        booking.status = status;
        const updatedBooking = await booking.save();

        const populatedBooking = await Booking.findById(updatedBooking._id)
            .populate('equipment', 'name images pricePerDay')
            .populate('user', 'name email');

        res.json(populatedBooking);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

// @desc    Cancel booking (user)
// @route   DELETE /api/bookings/:id
const cancel = async (req, res) => {
    try {
        const booking = await Booking.findById(req.params.id);

        if (!booking) {
            return res.status(404).json({ message: 'Booking not found' });
        }

        // Check ownership (unless admin)
        if (booking.user.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
            return res.status(403).json({ message: 'Not authorized to cancel this booking' });
        }

        // Only allow cancellation if pending
        if (booking.status !== 'pending') {
            return res.status(400).json({ message: 'Cannot cancel a booking that is not pending' });
        }

        booking.status = 'cancelled';
        await booking.save();

        res.json({ message: 'Booking cancelled successfully' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

module.exports = {
    create,
    getUserBookings,
    getAllBookings,
    updateStatus,
    cancel
};
