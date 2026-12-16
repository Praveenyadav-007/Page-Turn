const { DatabaseSync } = require("node:sqlite");
const path = require("path");

// Open (or automatically create) the SQLite database file
const db = new DatabaseSync(path.join(__dirname, "bookstore.db"));

// 1. Create the "books", "orders", and "reviews" tables if they don't exist yet
db.exec(`
  CREATE TABLE IF NOT EXISTS books (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    author TEXT NOT NULL,
    category TEXT NOT NULL,
    price REAL NOT NULL,
    cover_color TEXT NOT NULL,
    cover_image TEXT NOT NULL,
    stock INTEGER NOT NULL DEFAULT 25,
    description TEXT NOT NULL DEFAULT '',
    original_price REAL NOT NULL DEFAULT 0,
    sample_excerpt TEXT NOT NULL DEFAULT ''
  );

  CREATE TABLE IF NOT EXISTS orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    items TEXT NOT NULL,
    total REAL NOT NULL,
    payment_method TEXT NOT NULL DEFAULT 'Card',
    payment_status TEXT NOT NULL DEFAULT 'Paid',
    transaction_id TEXT NOT NULL DEFAULT '',
    user_id INTEGER,
    customer_name TEXT NOT NULL DEFAULT '',
    customer_phone TEXT NOT NULL DEFAULT '',
    shipping_address TEXT NOT NULL DEFAULT '',
    discount_code TEXT NOT NULL DEFAULT '',
    discount_amount REAL NOT NULL DEFAULT 0,
    order_status TEXT NOT NULL DEFAULT 'Placed',
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS reviews (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    book_id INTEGER NOT NULL,
    reviewer_name TEXT NOT NULL,
    rating INTEGER NOT NULL CHECK(rating BETWEEN 1 AND 5),
    comment TEXT NOT NULL,
    created_at TEXT NOT NULL,
    FOREIGN KEY (book_id) REFERENCES books(id)
  );

  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT NOT NULL UNIQUE,
    email TEXT NOT NULL UNIQUE,
    phone TEXT,
    password_hash TEXT NOT NULL DEFAULT '',
    auth_provider TEXT NOT NULL DEFAULT 'local',
    google_id TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL
  );

  CREATE UNIQUE INDEX IF NOT EXISTS idx_users_phone_nonempty
    ON users(phone) WHERE phone IS NOT NULL AND phone != '';

  CREATE TABLE IF NOT EXISTS sessions (
    token TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL,
    created_at TEXT NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS wishlists (
    user_id INTEGER NOT NULL,
    book_id INTEGER NOT NULL,
    created_at TEXT NOT NULL,
    PRIMARY KEY (user_id, book_id),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (book_id) REFERENCES books(id) ON DELETE CASCADE
  );
`);

// Migrate existing "users" table if it was created before Google auth support
const userCols = db.prepare("PRAGMA table_info(users)").all().map((c) => c.name);
if (!userCols.includes("auth_provider")) {
  // SQLite requires foreign_keys OFF outside a transaction when rebuilding a parent table
  db.exec("PRAGMA foreign_keys = OFF;");
  try {
    db.exec(`
      BEGIN TRANSACTION;
      DROP TABLE IF EXISTS users_new;
      CREATE TABLE users_new (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT NOT NULL UNIQUE,
        email TEXT NOT NULL UNIQUE,
        phone TEXT,
        password_hash TEXT NOT NULL DEFAULT '',
        auth_provider TEXT NOT NULL DEFAULT 'local',
        google_id TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL
      );
      INSERT INTO users_new (id, username, email, phone, password_hash, created_at)
        SELECT id, username, email, phone, password_hash, created_at FROM users;
      DROP TABLE users;
      ALTER TABLE users_new RENAME TO users;
      CREATE UNIQUE INDEX IF NOT EXISTS idx_users_phone_nonempty
        ON users(phone) WHERE phone IS NOT NULL AND phone != '';
      COMMIT;
    `);
  } catch (err) {
    try {
      db.exec("ROLLBACK;");
    } catch {}
    throw err;
  } finally {
    db.exec("PRAGMA foreign_keys = ON;");
  }
}

// 2. Ensure existing "books" and "orders" tables have all columns (for older databases)
function ensureColumn(tableName, columnName, definitionSql) {
  const cols = db.prepare(`PRAGMA table_info(${tableName})`).all().map((c) => c.name);
  if (!cols.includes(columnName)) {
    db.exec(`ALTER TABLE ${tableName} ADD COLUMN ${columnName} ${definitionSql}`);
  }
}

ensureColumn("books", "stock", "INTEGER NOT NULL DEFAULT 25");
ensureColumn("books", "description", "TEXT NOT NULL DEFAULT ''");
ensureColumn("books", "original_price", "REAL NOT NULL DEFAULT 0");
ensureColumn("books", "sample_excerpt", "TEXT NOT NULL DEFAULT ''");

// Seed sample promotional markdowns on a few books if none have original_price yet
const dealCount = db.prepare("SELECT COUNT(*) AS count FROM books WHERE original_price > price").get();
if (dealCount.count === 0) {
  db.exec(`
    UPDATE books
    SET original_price = ROUND(price * 1.2, 0)
    WHERE id IN (SELECT id FROM books ORDER BY id LIMIT 10);
  `);
}

ensureColumn("orders", "payment_method", "TEXT NOT NULL DEFAULT 'Card'");
ensureColumn("orders", "payment_status", "TEXT NOT NULL DEFAULT 'Paid'");
ensureColumn("orders", "transaction_id", "TEXT NOT NULL DEFAULT ''");
db.exec("UPDATE orders SET transaction_id = 'TXN-LEGACY-' || id WHERE transaction_id = ''");
ensureColumn("orders", "user_id", "INTEGER");
ensureColumn("orders", "customer_name", "TEXT NOT NULL DEFAULT ''");
ensureColumn("orders", "customer_phone", "TEXT NOT NULL DEFAULT ''");
ensureColumn("orders", "shipping_address", "TEXT NOT NULL DEFAULT ''");
ensureColumn("orders", "discount_code", "TEXT NOT NULL DEFAULT ''");
ensureColumn("orders", "discount_amount", "REAL NOT NULL DEFAULT 0");
ensureColumn("orders", "order_status", "TEXT NOT NULL DEFAULT 'Placed'");

// 3. Seed initial books only if the "books" table is empty
const row = db.prepare("SELECT COUNT(*) AS count FROM books").get();

if (row.count === 0) {
  const initialBooks = [
    ["The Midnight Library", "Matt Haig", "Fiction", 14.99, "#e6d7c3", "images/midnight-library.jpg"],
    ["Project Hail Mary", "Andy Weir", "Sci-Fi", 16.50, "#d5e3e8", "images/project-hail-mary.jpg"],
    ["Atomic Habits", "James Clear", "Self-Help", 18.00, "#f3e2c7", "images/atomic-habits.jpg"],
    ["The Silent Patient", "Alex Michaelides", "Mystery", 13.75, "#e2d6e0", "images/silent-patient.jpg"],
    ["Klara and the Sun", "Kazuo Ishiguro", "Fiction", 15.25, "#f2ded4", "images/klara-sun.jpg"],
    ["Dune", "Frank Herbert", "Sci-Fi", 17.99, "#ebd7bd", "images/dune.jpg"],
    ["Deep Work", "Cal Newport", "Self-Help", 15.99, "#dce6d5", "images/deep-work.jpg"],
    ["Gone Girl", "Gillian Flynn", "Mystery", 12.99, "#d9dce6", "images/gone-girl.jpg"],
    ["The Alchemist", "Paulo Coelho", "Fiction", 13.50, "#f6e5c9", "images/alchemist.jpg"],
    ["The Martian", "Andy Weir", "Sci-Fi", 15.75, "#ecd6cb", "images/martian.jpg"],
    ["The Psychology of Money", "Morgan Housel", "Self-Help", 16.99, "#e6ece4", "images/psychology-money.jpg"],
    ["The Girl with the Dragon Tattoo", "Stieg Larsson", "Mystery", 14.50, "#dfe1e6", "images/dragon-tattoo.jpg"]
  ];

  const insertBook = db.prepare(`
    INSERT INTO books (title, author, category, price, cover_color, cover_image)
    VALUES (?, ?, ?, ?, ?, ?)
  `);

  for (const book of initialBooks) {
    insertBook.run(...book);
  }

  console.log(`Seeded ${initialBooks.length} books into bookstore.db`);
}

module.exports = db;
