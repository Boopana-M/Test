//SECTION B: Backend Coding Questions (50 Marks) - 70 Minutes

// Question 1: Create a New Schema & CRUD APIs (15 Marks)

// Create your schema and model here
let categorySchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    unique: true,
    trim: true
  },
  description: {
    type: String,
    trim: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

let categoryModel = mongoose.model("categories", categorySchema);

// Create your APIs below

// 1. POST /categories - Create a category
app.post('/categories', async (req, res) => {
  try {
    const { name, description } = req.body;
    
    // Validation
    if (!name) {
      return res.status(400).json({ error: 'Name is required' });
    }
    
    const category = new categoryModel({ name, description });
    await category.save();
    
    res.status(201).json({ 
      message: 'Category created successfully', 
      category 
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 2. GET /categories - Get all categories
app.get('/categories', async (req, res) => {
  try {
    const categories = await categoryModel.find();
    res.status(200).json({ 
      message: 'Categories fetched successfully',
      categories 
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 3. GET /categories/:id - Get single category by ID
app.get('/categories/:id', async (req, res) => {
  try {
    const category = await categoryModel.findById(req.params.id);
    
    if (!category) {
      return res.status(404).json({ error: 'Category not found' });
    }
    
    res.status(200).json({ 
      message: 'Category fetched successfully',
      category 
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 4. PUT /categories/:id - Update a category
app.put('/categories/:id', async (req, res) => {
  try {
    const { name, description } = req.body;
    
    const category = await categoryModel.findByIdAndUpdate(
      req.params.id,
      { name, description },
      { new: true, runValidators: true }
    );
    
    if (!category) {
      return res.status(404).json({ error: 'Category not found' });
    }
    
    res.status(200).json({ 
      message: 'Category updated successfully',
      category 
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 5. DELETE /categories/:id - Delete a category
app.delete('/categories/:id', async (req, res) => {
  try {
    const category = await categoryModel.findByIdAndDelete(req.params.id);
    
    if (!category) {
      return res.status(404).json({ error: 'Category not found' });
    }
    
    res.status(200).json({ 
      message: 'Category deleted successfully',
      category 
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});



//Question 2
// ============ USER SCHEMA (Updated) ============
let userSchema = new mongoose.Schema({
  username: {
    type: String,
    required: true,
    unique: true
  },
  email: {
    type: String,
    required: true,
    unique: true
  },
  password: {
    type: String,
    required: true
  },
  otp: {
    type: String,
    default: null
  },
  otpExpiry: {
    type: Date,
    default: null
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

let userModel = mongoose.model("users", userSchema);

// ============ PART A: PASSWORD RESET API ============

// 1. POST /forgot-password
app.post('/forgot-password', async (req, res) => {
  try {
    const { email } = req.body;
    
    // Validation
    if (!email) {
      return res.status(400).json({ error: 'Email is required' });
    }
    
    // Find user by email
    const user = await userModel.findOne({ email });
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    // Generate 6-digit OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    
    // Set OTP expiry to 10 minutes from now
    const otpExpiry = new Date(Date.now() + 10 * 60 * 1000);
    
    // Update user with OTP
    user.otp = otp;
    user.otpExpiry = otpExpiry;
    await user.save();
    
    // Send OTP via email using nodemailer
    const nodemailer = require('nodemailer');
    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: process.env.EMAIL_USER,        // Your Gmail
        pass: process.env.EMAIL_PASSWORD     // Your Gmail App Password
      }
    });
    
    const mailOptions = {
      from: process.env.EMAIL_USER,
      to: email,
      subject: 'Password Reset OTP',
      html: `<p>Your OTP for password reset is: <strong>${otp}</strong></p>
             <p>This OTP is valid for 10 minutes.</p>`
    };
    
    transporter.sendMail(mailOptions, (err, info) => {
      if (err) {
        return res.status(500).json({ error: 'Failed to send email: ' + err.message });
      }
      res.status(200).json({ 
        message: 'OTP sent to email successfully',
        email: email 
      });
    });
    
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 2. POST /reset-password
app.post('/reset-password', async (req, res) => {
  try {
    const { email, otp, newPassword } = req.body;
    
    // Validation
    if (!email || !otp || !newPassword) {
      return res.status(400).json({ error: 'Email, OTP, and new password are required' });
    }
    
    if (newPassword.length < 8) {
      return res.status(400).json({ error: 'Password must be at least 8 characters' });
    }
    
    // Find user
    const user = await userModel.findOne({ email });
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    // Check if OTP matches
    if (user.otp !== otp) {
      return res.status(400).json({ error: 'Invalid OTP' });
    }
    
    // Check if OTP has expired
    if (new Date() > user.otpExpiry) {
      return res.status(400).json({ error: 'OTP has expired' });
    }
    
    // Hash new password
    const bcrypt = require('bcrypt');
    const hashedPassword = await bcrypt.hash(newPassword, 10);
    
    // Update password and clear OTP
    user.password = hashedPassword;
    user.otp = null;
    user.otpExpiry = null;
    await user.save();
    
    res.status(200).json({ 
      message: 'Password reset successfully',
      email: email 
    });
    
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

const authenticateToken = (req, res, next) => {
  try {
    // Get token from Authorization header (Bearer token format)
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1]; // Extract token after "Bearer "
    
    // Check if token is missing
    if (!token) {
      return res.status(401).json({ error: 'Token is missing' });
    }
    
    // Verify token using jwt.verify()
    const jwt = require('jsonwebtoken');
    jwt.verify(token, process.env.JWT_SECRET, (err, decoded) => {
      if (err) {
        return res.status(401).json({ error: 'Invalid or expired token' });
      }
      
      // Attach decoded user info to req.user
      req.user = decoded;
      next();
    });
    
  } catch (err) {
    res.status(401).json({ error: err.message });
  }
};


app.delete('/deleteproduct/:id', authenticateToken, async (req, res) => {
  try {
    // User info is available in req.user
    const userId = req.user.userId;
    
    const product = await productModel.findByIdAndDelete(req.params.id);
    
    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }
    
    res.status(200).json({ 
      message: 'Product deleted successfully',
      product 
    });
    
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});



//Question 3: Advanced API Features (10 Marks)
//Part A: Pagination (5 Marks)
// GET /products - Get all products with pagination
app.get('/products', async (req, res) => {
  try {
    // Get query parameters with defaults
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    
    // Validation
    if (page < 1 || limit < 1) {
      return res.status(400).json({ error: 'Page and limit must be positive numbers' });
    }
    
    // Calculate skip value
    const skip = (page - 1) * limit;
    
    // Get total count of products
    const totalProducts = await productModel.countDocuments();
    
    // Fetch products for current page
    const products = await productModel
      .find()
      .skip(skip)
      .limit(limit);
    
    // Calculate total pages
    const totalPages = Math.ceil(totalProducts / limit);
    
    // Validate page number
    if (page > totalPages && totalProducts > 0) {
      return res.status(400).json({ 
        error: `Page ${page} does not exist. Total pages: ${totalPages}` 
      });
    }
    
    res.status(200).json({
      message: 'Products fetched successfully',
      products: products,
      currentPage: page,
      totalPages: totalPages,
      totalProducts: totalProducts,
      hasNextPage: page < totalPages,
      hasPrevPage: page > 1
    });
    
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});


//Part B: Search & Filter (5 Marks)
//product model
const mongoose = require('mongoose');

const productSchema = new mongoose.Schema({
  title: String,
  price: Number,
  description: String
});

module.exports = mongoose.model('Product', productSchema);


//search and filter api route 
const express = require('express');
const router = express.Router();
const Product = require('../models/Product');

router.get('/products/search', async (req, res) => {
  try {
    const { query, minPrice, maxPrice } = req.query;

    let filter = {};
    if (query) {
      filter.title = { $regex: query, $options: 'i' };
    }
    if (minPrice || maxPrice) {
      filter.price = {};
      if (minPrice) filter.price.$gte = Number(minPrice);
      if (maxPrice) filter.price.$lte = Number(maxPrice);
    }

    const products = await Product.find(filter);

    res.status(200).json({
      success: true,
      count: products.length,
      data: products
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

module.exports = router;


//Question 4 
//Validation Middleware Code
const validateSignup = (req, res, next) => {
  const { username, email, password } = req.body;

  // Username validation
  if (!username || username.length < 3 || !/^[a-zA-Z0-9]+$/.test(username)) {
    return res.status(400).json({
      success: false,
      message: "Username must be at least 3 characters and alphanumeric only"
    });
  }

  // Email validation
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!email || !emailRegex.test(email)) {
    return res.status(400).json({
      success: false,
      message: "Invalid email format"
    });
  }

  // Password validation
  if (!password || password.length < 8 || !/\d/.test(password)) {
    return res.status(400).json({
      success: false,
      message: "Password must be at least 8 characters and contain a number"
    });
  }

  next(); // All validations passed
};



//global error handling middleware 
const errorHandler = (err, req, res, next) => {
  const statusCode = err.statusCode || 500;

  // Log error with timestamp
  console.error(`[${new Date().toISOString()}]`, err.message);

  res.status(statusCode).json({
    success: false,
    message:
      process.env.NODE_ENV === 'production'
        ? 'Something went wrong. Please try again later.'
        : err.message
  });
};


//Question 5 
//Auth context 
import { createContext, useContext } from "react";

export const AuthContext = createContext();

export const useAuth = () => useContext(AuthContext);


// protected route component 
import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) {
    return <h3>Loading...</h3>;
  }
  if (!user) {
    return <Navigate to="/signin" replace />;
  }
  return children;
}
export default ProtectedRoute;

//usage in App.jsx
import ProtectedRoute from "./components/ProtectedRoute";
import Products from "./pages/Products";

<Route
  path="/products"
  element={
    <ProtectedRoute>
      <Products />
    </ProtectedRoute>
  }
/>




// Question 6
import React, { useState } from "react";
import axios from "axios";
import { useAuth } from "../context/AuthContext";

function AddProduct() {
  const { user } = useAuth();
  const [title, setTitle] = useState("");
  const [price, setPrice] = useState("");
  const [image, setImage] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");

  if (!user) return <h3>Unauthorized</h3>;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title || !price || !image) {
      setError("All fields are required");
      return;
    }
    if (Number(price) <= 0) {
      setError("Price must be a positive number");
      return;
    }

    try {
      setLoading(true);
      setError("");
      setSuccess("");

      await axios.post(
        "http://localhost:5000/products",
        { title, price, image },
        {
          headers: {
            Authorization: `Bearer ${user.token}`
          }
        }
      );
      setSuccess("Product added successfully");
      setTitle("");
      setPrice("");
      setImage("");

    } catch (err) {
      setError(err.response?.data?.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <h2>Add Product</h2>

      {success && <p style={{ color: "green" }}>{success}</p>}
      {error && <p style={{ color: "red" }}>{error}</p>}

      <form onSubmit={handleSubmit}>
        <input
          type="text"
          placeholder="Title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />

        <input
          type="number"
          placeholder="Price"
          value={price}
          onChange={(e) => setPrice(e.target.value)}
        />

        <input
          type="text"
          placeholder="Image URL"
          value={image}
          onChange={(e) => setImage(e.target.value)}
        />

        <button type="submit" disabled={loading}>
          {loading ? "Adding..." : "Add Product"}
        </button>
      </form>
    </div>
  );
}

export default AddProduct;


//Question 7
// authcontext logout implementation 
import { createContext, useContext, useState } from "react";

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(
    JSON.parse(localStorage.getItem("user")) || null
  );

  const logout = () => {
    localStorage.removeItem("user"); // remove token/user
    setUser(null);                   // update state
  };

  return (
    <AuthContext.Provider value={{ user, setUser, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);



// Logout Button Component 
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

function LogoutButton() {
  const { logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();            
    navigate("/signin");
  };

  return <button onClick={handleLogout}>Logout</button>;
}

export default LogoutButton;



//Usage in Header 
import LogoutButton from "./LogoutButton";

function Header() {
  return (
    <nav>
      <h3>My App</h3>
      <LogoutButton />
    </nav>
  );
}

export default Header;


//header.jsx
import React from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

function Header() {
  const { user, logout } = useAuth();

  return (
    <nav>
      <h3>My App</h3>

      {!user ? (
        <div>
          <Link to="/signin">Sign In</Link> |{" "}
          <Link to="/signup">Sign Up</Link>
        </div>
      ) : (
        <div>
          <span>Welcome, {user.username}</span>{" "}
          <button onClick={logout}>Logout</button>
        </div>
      )}
    </nav>
  );
}
export default Header;












