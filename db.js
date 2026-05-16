import sqlite3 from 'sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DB_PATH = path.join(__dirname, 'dizzi.sqlite');

class DizziDatabase {
    constructor(filename) {
        this.db = new sqlite3.Database(filename);
    }

    exec(sql) {
        return new Promise((resolve, reject) => {
            this.db.exec(sql, err => err ? reject(err) : resolve());
        });
    }

    run(sql, params = []) {
        return new Promise((resolve, reject) => {
            this.db.run(sql, params, function onRun(err) {
                if (err) {
                    reject(err);
                    return;
                }
                resolve({ lastID: this.lastID, changes: this.changes });
            });
        });
    }

    get(sql, params = []) {
        return new Promise((resolve, reject) => {
            this.db.get(sql, params, (err, row) => err ? reject(err) : resolve(row));
        });
    }

    all(sql, params = []) {
        return new Promise((resolve, reject) => {
            this.db.all(sql, params, (err, rows) => err ? reject(err) : resolve(rows));
        });
    }

    close() {
        return new Promise((resolve, reject) => {
            this.db.close(err => err ? reject(err) : resolve());
        });
    }
}

export async function initDB() {
    const db = new DizziDatabase(DB_PATH);

    // Events table
    await db.exec(`
        CREATE TABLE IF NOT EXISTS events (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            source TEXT,
            type TEXT,
            data TEXT,
            timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
            recorded_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    `);

    // Workouts & Nutrition (Body Operator)
    await db.exec(`
        CREATE TABLE IF NOT EXISTS workouts (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            exercise TEXT,
            sets INTEGER,
            reps INTEGER,
            weight REAL,
            notes TEXT,
            timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    `);

    await db.exec(`
        CREATE TABLE IF NOT EXISTS nutrition (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            item TEXT,
            amount REAL,
            unit TEXT,
            type TEXT, -- 'protein', 'water', 'calories'
            timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    `);

    // Tasks (Execution Operator)
    await db.exec(`
        CREATE TABLE IF NOT EXISTS tasks (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT,
            status TEXT DEFAULT 'pending', -- 'pending', 'done', 'failed'
            is_critical BOOLEAN DEFAULT 0,
            due_date DATE,
            completed_at DATETIME,
            timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    `);

    // Insights (Behavior Operator)
    await db.exec(`
        CREATE TABLE IF NOT EXISTS insights (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            category TEXT,
            pattern TEXT,
            confidence REAL,
            timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    `);

    // --- ALAKAZAM (Study Expert) TABLES ---
    await db.exec(`
        CREATE TABLE IF NOT EXISTS study_materials (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT,
            type TEXT, -- 'book', 'lecture', 'practical', 'youtube'
            total_size REAL, -- pages, minutes, etc.
            completed_size REAL DEFAULT 0,
            status TEXT DEFAULT 'pending',
            timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    `);

    await db.exec(`
        CREATE TABLE IF NOT EXISTS study_sessions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            topic TEXT,
            material_id INTEGER,
            duration_minutes INTEGER,
            used_ai BOOLEAN DEFAULT 0,
            did_active_recall BOOLEAN DEFAULT 0,
            revision_level INTEGER DEFAULT 0, -- 0=first, 1=24h, 2=7d, 3=21d
            next_revision_due DATETIME,
            timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    `);

    await db.exec(`
        CREATE TABLE IF NOT EXISTS study_schedule (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            event_title TEXT,
            event_type TEXT, -- 'class', 'practical', 'self_study'
            start_time DATETIME,
            end_time DATETIME,
            status TEXT DEFAULT 'scheduled'
        )
    `);

    await db.exec(`
        CREATE TABLE IF NOT EXISTS user_location_logs (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            location TEXT,
            activity TEXT,
            energy_level REAL,
            timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    `);

    // --- FINANCE TRACKER (Module 6) ---
    await db.exec(`
        CREATE TABLE IF NOT EXISTS expenses (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            amount REAL,
            category TEXT, -- 'food', 'transport', 'medical', etc.
            note TEXT,
            timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    `);

    // Configuration / Stats table
    await db.exec(`
        CREATE TABLE IF NOT EXISTS config (
            key TEXT PRIMARY KEY,
            value TEXT
        )
    `);

    // --- GOD MODE TABLES ---
    await db.exec(`
        CREATE TABLE IF NOT EXISTS user_routines (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            date DATE UNIQUE,
            schedule_json TEXT,
            timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    `);

    await db.exec(`
        CREATE TABLE IF NOT EXISTS topic_mastery (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            topic TEXT UNIQUE,
            words_pct REAL DEFAULT 0,
            concepts_pct REAL DEFAULT 0,
            recall_pct REAL DEFAULT 0,
            total_mastery_pct REAL DEFAULT 0,
            last_study_date DATETIME,
            timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    `);

    console.log('[DB] Database initialized at', DB_PATH);
    return db;
}

export async function getDB() {
    return new DizziDatabase(DB_PATH);
}
