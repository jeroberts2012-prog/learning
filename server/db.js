'use strict';

const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

const dbPath = process.env.DATABASE_PATH || './data/cleanlaundry.db';

// Ensure the data directory exists
const dir = path.dirname(dbPath);
if (!fs.existsSync(dir)) {
  fs.mkdirSync(dir, { recursive: true });
}

const db = new Database(dbPath);

// Enable WAL mode for safe concurrent reads/writes
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// Initialize schema
db.exec(`
  CREATE TABLE IF NOT EXISTS orders (
    id                  INTEGER PRIMARY KEY AUTOINCREMENT,
    order_number        TEXT    NOT NULL UNIQUE,
    status              TEXT    NOT NULL DEFAULT 'Received',
    drop_off_date       TEXT,
    pick_up_date        TEXT,
    customer_name       TEXT    NOT NULL,
    address             TEXT,
    email               TEXT,
    phone               TEXT,
    detergent           TEXT    NOT NULL,
    fabric_softener     TEXT    NOT NULL,
    payment_type        TEXT    NOT NULL,
    pickup_person       TEXT    NOT NULL DEFAULT 'Self',
    pickup_person_name  TEXT,
    customer_notes      TEXT,
    checkin_attendant   TEXT,
    washfold_attendant  TEXT,
    attendant_notes     TEXT,
    created_at          TEXT    NOT NULL DEFAULT (datetime('now')),
    updated_at          TEXT    NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS order_sequence (
    id    INTEGER PRIMARY KEY CHECK (id = 1),
    last  INTEGER NOT NULL DEFAULT 1000
  );

  INSERT OR IGNORE INTO order_sequence (id, last) VALUES (1, 1000);
`);

// Transactional order number generation
const getNextOrderNumber = db.transaction(() => {
  db.prepare('UPDATE order_sequence SET last = last + 1 WHERE id = 1').run();
  const { last } = db.prepare('SELECT last FROM order_sequence WHERE id = 1').get();
  return String(last).padStart(6, '0');
});

// Prepared statements
const stmts = {
  insertOrder: db.prepare(`
    INSERT INTO orders (
      order_number, drop_off_date, pick_up_date,
      customer_name, address, email, phone,
      detergent, fabric_softener, payment_type,
      pickup_person, pickup_person_name, customer_notes
    ) VALUES (
      @order_number, @drop_off_date, @pick_up_date,
      @customer_name, @address, @email, @phone,
      @detergent, @fabric_softener, @payment_type,
      @pickup_person, @pickup_person_name, @customer_notes
    )
  `),

  listOrders: db.prepare(`
    SELECT id, order_number, status, customer_name, drop_off_date, pick_up_date, created_at
    FROM orders
    ORDER BY id DESC
  `),

  listOrdersByStatus: db.prepare(`
    SELECT id, order_number, status, customer_name, drop_off_date, pick_up_date, created_at
    FROM orders
    WHERE status = ?
    ORDER BY id DESC
  `),

  getOrder: db.prepare(`SELECT * FROM orders WHERE id = ?`),

  updateOrder: db.prepare(`
    UPDATE orders
    SET status             = @status,
        checkin_attendant  = @checkin_attendant,
        washfold_attendant = @washfold_attendant,
        attendant_notes    = @attendant_notes,
        updated_at         = datetime('now')
    WHERE id = @id
  `),
};

module.exports = { db, getNextOrderNumber, stmts };
