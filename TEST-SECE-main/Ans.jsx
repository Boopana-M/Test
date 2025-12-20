// ===================================================
// Question 5: Auth Context & Protected Route
// ===================================================

import { createContext, useContext, useState } from "react";
import { Navigate } from "react-router-dom";

export const AuthContext = createContext();
export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(
    JSON.parse(localStorage.getItem("user")) || null
  );

  const logout = () => {
    localStorage.removeItem("user");
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, setUser, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export function ProtectedRoute({ children }) {
  const { user } = useAuth();
  return user ? children : <Navigate to="/signin" />;
}


// ===================================================
// Question 6: Add Product Component
// ===================================================

import React, { useState } from "react";
import axios from "axios";
import { useAuth } from "../context/AuthContext";

function AddProduct() {
  const { user } = useAuth();
  const [title, setTitle] = useState("");
  const [price, setPrice] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    await axios.post(
      "/products",
      { title, price },
      { headers: { Authorization: `Bearer ${user.token}` } }
    );
  };

  return (
    <form onSubmit={handleSubmit}>
      <input placeholder="Title" onChange={e => setTitle(e.target.value)} />
      <input placeholder="Price" onChange={e => setPrice(e.target.value)} />
      <button>Add Product</button>
    </form>
  );
}

export default AddProduct;


// ===================================================
// Question 7: Logout & Header
// ===================================================

import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

function Header() {
  const { user, logout } = useAuth();

  return (
    <nav>
      <h3>My App</h3>
      {!user ? (
        <>
          <Link to="/signin">Sign In</Link> |{" "}
          <Link to="/signup">Sign Up</Link>
        </>
      ) : (
        <>
          <span>{user.username}</span>
          <button onClick={logout}>Logout</button>
        </>
      )}
    </nav>
  );
}

export default Header;
