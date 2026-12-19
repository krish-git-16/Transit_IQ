
const db = require("../config/db");
const bcrypt = require("bcryptjs");

// Register a new user
const registerUser = async (req, res) => {
  try {
    const { username, email, password } = req.body;

    // Validate input
    if (!username || !email || !password) {
      return res.status(400).json({
        success: false,
        message: "Username, email and password are required.",
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 8 characters long.",
      });
    }

    // Check whether email already exists
    db.query(
      "SELECT user_id FROM users WHERE email = ?",
      [email.trim()],
      async (err, results) => {
        if (err) {
          console.error("Registration database error:", err.message);
          return res.status(500).json({
            success: false,
            message: "Database error.",
          });
        }

        if (results.length > 0) {
          return res.status(409).json({
            success: false,
            message: "Email is already registered.",
          });
        }

        try {
          // Hash password
          const passwordHash = await bcrypt.hash(password, 10);

          // Insert new user
          db.query(
            `INSERT INTO users (username, email, password_hash)
             VALUES (?, ?, ?)`,
            [username.trim(), email.trim(), passwordHash],
            (insertError, result) => {
              if (insertError) {
                console.error("User insertion error:", insertError.message);

                return res.status(500).json({
                  success: false,
                  message: "Unable to register user.",
                });
              }

              return res.status(201).json({
                success: true,
                message: "User registered successfully.",
                data: {
                  userId: result.insertId,
                  username: username.trim(),
                  email: email.trim(),
                },
              });
            }
          );
        } catch (hashError) {
          console.error("Password hashing error:", hashError.message);

          return res.status(500).json({
            success: false,
            message: "Password processing failed.",
          });
        }
      }
    );
  } catch (error) {
    console.error("Registration error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Registration failed.",
    });
  }
};

const jwt = require("jsonwebtoken");

// Login existing user
const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required.",
      });
    }

    db.query(
      "SELECT * FROM users WHERE email = ?",
      [email.trim()],
      async (err, results) => {
        if (err) {
          return res.status(500).json({
            success: false,
            message: "Database error.",
          });
        }

        if (results.length === 0) {
          return res.status(401).json({
            success: false,
            message: "Invalid email or password.",
          });
        }

        const user = results[0];

        const isMatch = await bcrypt.compare(
          password,
          user.password_hash
        );

        if (!isMatch) {
          return res.status(401).json({
            success: false,
            message: "Invalid email or password.",
          });
        }

        const token = jwt.sign(
          {
            userId: user.user_id,
          },
          process.env.JWT_SECRET,
          {
            expiresIn: "1d",
          }
        );

        return res.status(200).json({
          success: true,
          message: "Login successful.",
          data: {
            userId: user.user_id,
            username: user.username,
            email: user.email,
            token,
          },
        });
      }
    );
  } catch (error) {
    console.error("Login error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Login failed.",
    });
  }
};


module.exports = { registerUser, loginUser };
