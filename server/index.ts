import express from "express";
import cors from "cors";
import { Pool } from "pg";
import jwt from "jsonwebtoken";
import crypto from "crypto";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const port = process.env.PORT || 5005;
const JWT_SECRET = "admin-secret-key-123"; // In production, use env

// Database connection
const pool = new Pool({
    connectionString: process.env.ADMIN_DATABASE_URL,
    ssl: { rejectUnauthorized: false }
});

app.use(cors());
app.use(express.json());

// Auth Middleware
const authenticateToken = (req: any, res: any, next: any) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) return res.sendStatus(401);

    jwt.verify(token, JWT_SECRET, (err: any, agent: any) => {
        if (err) return res.sendStatus(403);
        req.agent = agent;
        next();
    });
};

// --- AUTH ENDPOINTS ---

app.post("/api/auth/login", async (req, res) => {
    const { email, password } = req.body;
    try {
        const result = await pool.query("SELECT * FROM agents WHERE email = $1", [email]);
        const agent = result.rows[0];

        if (!agent) {
            return res.status(401).json({ error: "Invalid credentials" });
        }

        const passwordHash = crypto.createHash('sha256').update(password).digest('hex');
        if (agent.password_hash !== passwordHash) {
            return res.status(401).json({ error: "Invalid credentials" });
        }

        const token = jwt.sign({ id: agent.id, email: agent.email, role: agent.role }, JWT_SECRET, { expiresIn: '7d' });

        res.json({
            token,
            agent: {
                id: agent.id,
                email: agent.email,
                role: agent.role,
                permissions: agent.permissions || {}
            }
        });
    } catch (err: any) {
        res.status(500).json({ error: err.message });
    }
});

app.get("/api/auth/me", authenticateToken, async (req: any, res) => {
    try {
        const result = await pool.query("SELECT id, email, role, permissions FROM agents WHERE id = $1", [req.agent.id]);
        res.json({ data: result.rows[0] });
    } catch (err: any) {
        res.status(500).json({ error: err.message });
    }
});

// --- DATA ENDPOINTS ---

app.get("/api/users", authenticateToken, async (req, res) => {
    const { search, status } = req.query;
    try {
        let query = "SELECT * FROM user_profiles WHERE 1=1";
        const values = [];
        let idx = 1;

        if (status) {
            query += ` AND status = $${idx++}`;
            values.push(status);
        }
        if (search) {
            query += ` AND (username ILIKE $${idx} OR email ILIKE $${idx})`;
            values.push(`%${search}%`);
            idx++;
        }

        const result = await pool.query(query, values);
        res.json({ data: { data: result.rows } });
    } catch (err: any) {
        res.status(500).json({ error: err.message });
    }
});

app.get("/api/transactions/deposits", authenticateToken, async (req, res) => {
    try {
        const result = await pool.query("SELECT * FROM admin_transactions WHERE type = 'deposit' ORDER BY created_at DESC");
        res.json({ data: { data: result.rows } });
    } catch (err: any) {
        res.status(500).json({ error: err.message });
    }
});

app.get("/api/transactions/withdrawals", authenticateToken, async (req, res) => {
    try {
        const result = await pool.query("SELECT * FROM admin_transactions WHERE type = 'withdrawal' ORDER BY created_at DESC");
        res.json({ data: { data: result.rows } });
    } catch (err: any) {
        res.status(500).json({ error: err.message });
    }
});

app.listen(port, () => {
    console.log(`Admin backend running on port ${port}`);
});
