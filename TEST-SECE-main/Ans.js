// ===================================================
// Question 1: Category Schema & CRUD APIs
// ===================================================

const mongoose = require("mongoose");

// Category Schema
const categorySchema = new mongoose.Schema({
  name: { type: String, required: true, unique: true, trim: true },
  description: { type: String, trim: true },
  createdAt: { type: Date, default: Date.now }
});

const categoryModel = mongoose.model("categories", categorySchema);

// POST /categories
app.post("/categories", async (req, res) => {
  try {
    const { name, description } = req.body;
    if (!name) return res.status(400).json({ error: "Name is required" });

    const category = new categoryModel({ name, description });
    await category.save();

    res.status(201).json({ message: "Category created", category });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /categories
app.get("/categories", async (req, res) => {
  const categories = await categoryModel.find();
  res.json(categories);
});

// GET /categories/:id
app.get("/categories/:id", async (req, res) => {
  const category = await categoryModel.findById(req.params.id);
  if (!category) return res.status(404).json({ error: "Not found" });
  res.json(category);
});

// PUT /categories/:id
app.put("/categories/:id", async (req, res) => {
  const category = await categoryModel.findByIdAndUpdate(
    req.params.id,
    req.body,
    { new: true }
  );
  res.json(category);
});

// DELETE /categories/:id
app.delete("/categories/:id", async (req, res) => {
  await categoryModel.findByIdAndDelete(req.params.id);
  res.json({ message: "Deleted successfully" });
});


// ===================================================
// Question 2: User Schema & Password Reset APIs
// ===================================================

const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");

const userSchema = new mongoose.Schema({
  username: String,
  email: String,
  password: String,
  otp: String,
  otpExpiry: Date
});

const userModel = mongoose.model("users", userSchema);

// POST /forgot-password
app.post("/forgot-password", async (req, res) => {
  const user = await userModel.findOne({ email: req.body.email });
  if (!user) return res.status(404).json({ error: "User not found" });

  user.otp = Math.floor(100000 + Math.random() * 900000).toString();
  user.otpExpiry = new Date(Date.now() + 10 * 60000);
  await user.save();

  res.json({ message: "OTP generated" });
});

// POST /reset-password
app.post("/reset-password", async (req, res) => {
  const { email, otp, newPassword } = req.body;
  const user = await userModel.findOne({ email });

  if (!user || user.otp !== otp || new Date() > user.otpExpiry)
    return res.status(400).json({ error: "Invalid OTP" });

  user.password = await bcrypt.hash(newPassword, 10);
  user.otp = null;
  await user.save();

  res.json({ message: "Password reset successful" });
});


// ===================================================
// JWT Authentication Middleware
// ===================================================

const authenticateToken = (req, res, next) => {
  const token = req.headers.authorization?.split(" ")[1];
  if (!token) return res.status(401).json({ error: "Token missing" });

  jwt.verify(token, process.env.JWT_SECRET, (err, decoded) => {
    if (err) return res.status(401).json({ error: "Invalid token" });
    req.user = decoded;
    next();
  });
};


// ===================================================
// Question 3: Pagination + Search & Filter
// ===================================================

// Pagination
app.get("/products", async (req, res) => {
  const page = Number(req.query.page) || 1;
  const limit = Number(req.query.limit) || 10;
  const skip = (page - 1) * limit;

  const products = await productModel.find().skip(skip).limit(limit);
  res.json(products);
});

// Search & Filter
router.get("/products/search", async (req, res) => {
  let filter = {};
  if (req.query.query)
    filter.title = { $regex: req.query.query, $options: "i" };

  res.json(await Product.find(filter));
});


// ===================================================
// Question 4: Validation & Global Error Middleware
// ===================================================

const validateSignup = (req, res, next) => {
  const { username, email, password } = req.body;
  if (!username || username.length < 3)
    return res.status(400).json({ error: "Invalid username" });
  if (!email.includes("@"))
    return res.status(400).json({ error: "Invalid email" });
  if (!password || password.length < 8)
    return res.status(400).json({ error: "Weak password" });
  next();
};

const errorHandler = (err, req, res, next) => {
  res.status(500).json({ error: err.message });
};
