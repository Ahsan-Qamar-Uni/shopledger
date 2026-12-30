const User = require('../models/User');
const { escapeRegex } = require('../utils/regex');

/**
 * @desc    Register a new user
 * @route   POST /api/auth/register
 * @access  Public
 */
const register = async (req, res, next) => {
  try {
    const { name, email, password, shopName } = req.body;

    const normalizedEmail = email.toLowerCase().trim();

    // Check if user already exists
    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'A user with this email address already exists',
        error: {}
      });
    }

    // Cashiers are matched to their owner by shop name, so each shop name can be registered only once
    const normalizedShopName = shopName.trim();
    const existingShop = await User.exists({
      shopName: new RegExp(`^${escapeRegex(normalizedShopName)}$`, 'i')
    });
    if (existingShop) {
      return res.status(400).json({
        success: false,
        message: 'This shop name is already registered. Please choose a different name',
        error: {}
      });
    }

    // Public registration always creates a Shop Owner; cashiers are added by their owner
    const user = await User.create({
      name,
      email: normalizedEmail,
      passwordHash: password,
      shopName: normalizedShopName,
      role: 'Owner'
    });

    // Generate token
    const token = user.getSignedJwtToken();

    res.status(201).json({
      success: true,
      message: 'User registered successfully',
      token,
      role: user.role,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        shopName: user.shopName,
        role: user.role
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Login user & get JWT token
 * @route   POST /api/auth/login
 * @access  Public
 */
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const normalizedEmail = email.toLowerCase().trim();

    // Check for user
    const user = await User.findOne({ email: normalizedEmail });
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials',
        error: {}
      });
    }

    // Check password match
    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials',
        error: {}
      });
    }

    // Generate token
    const token = user.getSignedJwtToken();

    res.status(200).json({
      success: true,
      message: 'Logged in successfully',
      token,
      role: user.role,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        shopName: user.shopName,
        role: user.role
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get current logged in user (Protected test route)
 * @route   GET /api/auth/me
 * @access  Private
 */
const getMe = async (req, res, next) => {
  try {
    res.status(200).json({
      success: true,
      user: {
        id: req.user._id,
        name: req.user.name,
        email: req.user.email,
        shopName: req.user.shopName,
        role: req.user.role
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Register a new cashier under the current owner's shop
 * @route   POST /api/auth/register-cashier (or POST /api/register-cashier)
 * @access  Private (Owner only)
 */
const registerCashier = async (req, res, next) => {
  try {
    const { name, email, password } = req.body;

    const normalizedEmail = email.toLowerCase().trim();

    // Check if user already exists
    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'A user with this email address already exists',
        error: {}
      });
    }

    // Create cashier with fixed role 'Cashier', always in the calling owner's shop
    const cashier = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      passwordHash: password,
      shopName: req.user.shopName,
      role: 'Cashier'
    });

    res.status(201).json({
      success: true,
      message: 'Cashier registered successfully',
      role: cashier.role,
      data: {
        id: cashier._id,
        name: cashier.name,
        email: cashier.email,
        shopName: cashier.shopName,
        role: cashier.role
      },
      user: {
        id: cashier._id,
        name: cashier.name,
        email: cashier.email,
        shopName: cashier.shopName,
        role: cashier.role
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all cashiers under owner shop
 * @route   GET /api/auth/cashiers
 * @access  Private (Owner only)
 */
const getCashiers = async (req, res, next) => {
  try {
    const cashiers = await User.find({
      shopName: req.user.shopName,
      role: 'Cashier'
    })
      .select('-passwordHash')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: cashiers.length,
      cashiers
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  register,
  login,
  getMe,
  registerCashier,
  getCashiers
};
