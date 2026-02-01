const Equipment = require('../models/Equipment');

// @desc    Get all equipment with filtering
// @route   GET /api/equipment
const getAll = async (req, res) => {
    try {
        const { category, search, minPrice, maxPrice, available } = req.query;

        // Build query
        let query = {};

        if (category) {
            query.category = category;
        }

        if (search) {
            query.$text = { $search: search };
        }

        if (minPrice || maxPrice) {
            query.pricePerDay = {};
            if (minPrice) query.pricePerDay.$gte = Number(minPrice);
            if (maxPrice) query.pricePerDay.$lte = Number(maxPrice);
        }

        if (available !== undefined) {
            query.available = available === 'true';
        }

        const equipment = await Equipment.find(query)
            .populate('createdBy', 'name email')
            .sort({ createdAt: -1 });

        res.json(equipment);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

// @desc    Get single equipment by ID
// @route   GET /api/equipment/:id
const getById = async (req, res) => {
    try {
        const equipment = await Equipment.findById(req.params.id)
            .populate('createdBy', 'name email');

        if (equipment) {
            res.json(equipment);
        } else {
            res.status(404).json({ message: 'Equipment not found' });
        }
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

// @desc    Create new equipment
// @route   POST /api/equipment
const create = async (req, res) => {
    try {
        const { name, description, category, pricePerDay, images, stock, specifications } = req.body;

        const equipment = await Equipment.create({
            name,
            description,
            category,
            pricePerDay,
            images: images || [],
            stock: stock || 1,
            specifications: specifications || {},
            createdBy: req.user._id
        });

        res.status(201).json(equipment);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

// @desc    Update equipment
// @route   PUT /api/equipment/:id
const update = async (req, res) => {
    try {
        const equipment = await Equipment.findById(req.params.id);

        if (!equipment) {
            return res.status(404).json({ message: 'Equipment not found' });
        }

        // Update fields
        const { name, description, category, pricePerDay, images, stock, available, specifications } = req.body;

        equipment.name = name || equipment.name;
        equipment.description = description || equipment.description;
        equipment.category = category || equipment.category;
        equipment.pricePerDay = pricePerDay || equipment.pricePerDay;
        equipment.images = images || equipment.images;
        equipment.stock = stock !== undefined ? stock : equipment.stock;
        equipment.available = available !== undefined ? available : equipment.available;
        equipment.specifications = specifications || equipment.specifications;

        const updatedEquipment = await equipment.save();
        res.json(updatedEquipment);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

// @desc    Delete equipment
// @route   DELETE /api/equipment/:id
const remove = async (req, res) => {
    try {
        const equipment = await Equipment.findById(req.params.id);

        if (!equipment) {
            return res.status(404).json({ message: 'Equipment not found' });
        }

        await equipment.deleteOne();
        res.json({ message: 'Equipment removed' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

module.exports = {
    getAll,
    getById,
    create,
    update,
    remove
};
