import User from "../models/User.js";
import { generateToken } from "../utils/tokenUtils.js";
import fs from "fs";
import path from "path";

// @desc    Register new user
// @route   POST /api/auth/register
// @access  Public
export const register = async (req, res, next) => {
  try {
    const {
      name,
      email,
      password,
      age,
      gender,
      height,
      currentWeight,
      targetWeight,
    } = req.body;

    // Validation
    if (!name || !email || !password) {
      return res.status(400).json({
        status: "error",
        message: "Please provide name, email and password",
      });
    }

    // Check if user exists
    const userExists = await User.findOne({ email: email.toLowerCase() });
    if (userExists) {
      return res.status(400).json({
        status: "error",
        message: "User already exists with this email",
      });
    }

    // Validate password length
    if (password.length < 6) {
      return res.status(400).json({
        status: "error",
        message: "Password must be at least 6 characters",
      });
    }

    // Create user
    const user = await User.create({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      password,
      age,
      gender,
      height,
      currentWeight,
      targetWeight,
    });

    // Generate token
    const token = generateToken(user._id);

    // Update last login
    await user.updateLastLogin();

    res.status(201).json({
      status: "success",
      message: "User registered successfully",
      data: {
        token,
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          age: user.age,
          gender: user.gender,
          height: user.height,
          currentWeight: user.currentWeight,
          targetWeight: user.targetWeight,
          weightToGain: user.weightToGain,
          profileImage: user.profileImage,
          createdAt: user.createdAt,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Login user
// @route   POST /api/auth/login
// @access  Public
export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    // Validation
    if (!email || !password) {
      return res.status(400).json({
        status: "error",
        message: "Please provide email and password",
      });
    }

    // Check for user (include password for comparison)
    const user = await User.findOne({ email: email.toLowerCase() }).select(
      "+password",
    );
    if (!user) {
      return res.status(401).json({
        status: "error",
        message: "Invalid credentials",
      });
    }

    // Check if user is active
    if (!user.isActive) {
      return res.status(401).json({
        status: "error",
        message: "Account is deactivated. Please contact support.",
      });
    }

    // Check if password matches
    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({
        status: "error",
        message: "Invalid credentials",
      });
    }

    // Generate token
    const token = generateToken(user._id);

    // Update last login
    await user.updateLastLogin();

    res.status(200).json({
      status: "success",
      message: "Login successful",
      data: {
        token,
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          age: user.age,
          gender: user.gender,
          height: user.height,
          currentWeight: user.currentWeight,
          targetWeight: user.targetWeight,
          weightToGain: user.weightToGain,
          activityLevel: user.activityLevel,
          dietaryPreference: user.dietaryPreference,
          healthConditions: user.healthConditions,
          allergies: user.allergies,
          profileImage: user.profileImage,
          lastLogin: user.lastLogin,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get current user profile
// @route   GET /api/auth/me
// @access  Private
export const getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);

    if (!user) {
      return res.status(404).json({
        status: "error",
        message: "User not found",
      });
    }

    res.status(200).json({
      status: "success",
      data: {
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          age: user.age,
          gender: user.gender,
          height: user.height,
          currentWeight: user.currentWeight,
          targetWeight: user.targetWeight,
          weightToGain: user.weightToGain,
          activityLevel: user.activityLevel,
          dietaryPreference: user.dietaryPreference,
          healthConditions: user.healthConditions,
          allergies: user.allergies,
          profileImage: user.profileImage,
          createdAt: user.createdAt,
          updatedAt: user.updatedAt,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update user profile
// @route   PUT /api/auth/profile
// @access  Private
export const updateProfile = async (req, res, next) => {
  try {
    const {
      name,
      age,
      gender,
      height,
      currentWeight,
      targetWeight,
      activityLevel,
      dietaryPreference,
      healthConditions,
      allergies,
    } = req.body;

    // Build update object - only include defined fields
    const updateFields = {};
    if (name !== undefined) updateFields.name = name.trim();
    if (age !== undefined) updateFields.age = age;
    if (gender !== undefined) updateFields.gender = gender;
    if (height !== undefined) updateFields.height = height;
    if (currentWeight !== undefined) updateFields.currentWeight = currentWeight;
    if (targetWeight !== undefined) updateFields.targetWeight = targetWeight;
    if (activityLevel !== undefined) updateFields.activityLevel = activityLevel;
    if (dietaryPreference !== undefined)
      updateFields.dietaryPreference = dietaryPreference;
    if (healthConditions !== undefined)
      updateFields.healthConditions = healthConditions;
    if (allergies !== undefined) updateFields.allergies = allergies;

    const user = await User.findByIdAndUpdate(req.user.id, updateFields, {
      new: true,
      runValidators: true,
    });

    if (!user) {
      return res.status(404).json({
        status: "error",
        message: "User not found",
      });
    }

    res.status(200).json({
      status: "success",
      message: "Profile updated successfully",
      data: {
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          age: user.age,
          gender: user.gender,
          height: user.height,
          currentWeight: user.currentWeight,
          targetWeight: user.targetWeight,
          weightToGain: user.weightToGain,
          activityLevel: user.activityLevel,
          dietaryPreference: user.dietaryPreference,
          healthConditions: user.healthConditions,
          allergies: user.allergies,
          profileImage: user.profileImage,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Change password
// @route   PUT /api/auth/password
// @access  Private
export const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        status: "error",
        message: "Please provide current password and new password",
      });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({
        status: "error",
        message: "New password must be at least 6 characters",
      });
    }

    // Get user with password
    const user = await User.findById(req.user.id).select("+password");

    if (!user) {
      return res.status(404).json({
        status: "error",
        message: "User not found",
      });
    }

    // Check current password
    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) {
      return res.status(401).json({
        status: "error",
        message: "Current password is incorrect",
      });
    }

    // Update password
    user.password = newPassword;
    await user.save();

    res.status(200).json({
      status: "success",
      message: "Password updated successfully",
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Upload profile image
// @route   POST /api/auth/upload-image
// @access  Private
export const uploadProfileImage = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        status: "error",
        message: "Please upload an image",
      });
    }

    const user = await User.findById(req.user.id);

    if (!user) {
      fs.unlinkSync(req.file.path);
      return res.status(404).json({
        status: "error",
        message: "User not found",
      });
    }

    // Delete old image if exists
    if (user.profileImage) {
      const oldImagePath = path.join(process.cwd(), user.profileImage);
      if (fs.existsSync(oldImagePath)) {
        fs.unlinkSync(oldImagePath);
      }
    }

    // IMPORTANT: Path should start with /uploads/
    const imageUrl = `/uploads/profiles/${req.file.filename}`;

    user.profileImage = imageUrl;
    await user.save();

    console.log("Image uploaded successfully:", imageUrl); // DEBUG

    res.status(200).json({
      status: "success",
      message: "Image uploaded successfully",
      data: {
        imageUrl: imageUrl, // Yeh /uploads/profiles/filename.jpg format mein hona chahiye
      },
    });
  } catch (error) {
    if (req.file && req.file.path) {
      fs.unlinkSync(req.file.path);
    }
    next(error);
  }
};

// @desc    Remove profile image
// @route   DELETE /api/auth/remove-image
// @access  Private
export const removeProfileImage = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);

    if (!user) {
      return res.status(404).json({
        status: "error",
        message: "User not found",
      });
    }

    // Delete image file if exists
    if (user.profileImage) {
      const imagePath = path.join(process.cwd(), user.profileImage);
      if (fs.existsSync(imagePath)) {
        fs.unlinkSync(imagePath);
      }
    }

    user.profileImage = undefined;
    await user.save();

    res.status(200).json({
      status: "success",
      message: "Image removed successfully",
    });
  } catch (error) {
    next(error);
  }
};
