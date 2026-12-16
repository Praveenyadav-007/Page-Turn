/**
 * seed-books.js — Downloads covers and seeds 60 real books into bookstore.db
 * Run once: node scripts/seed-books.js
 */

const { DatabaseSync } = require("node:sqlite");
const path = require("path");
const fs = require("fs");

const db = new DatabaseSync(path.join(__dirname, "..", "bookstore.db"));
const imagesDir = path.join(__dirname, "..", "public", "images");
fs.mkdirSync(imagesDir, { recursive: true });

// 60 real books: { title, author, category, price, isbn, slug }
// slug is used as the local filename: images/<slug>.jpg
const ALL_BOOKS = [
  // --- FICTION (15) ---
  { title: "The Midnight Library", author: "Matt Haig", category: "Fiction", price: 14.99, isbn: "9780525559474", slug: "midnight-library" },
  { title: "Klara and the Sun", author: "Kazuo Ishiguro", category: "Fiction", price: 15.25, isbn: "9780571364879", slug: "klara-sun" },
  { title: "The Alchemist", author: "Paulo Coelho", category: "Fiction", price: 13.50, isbn: "9780061122415", slug: "alchemist" },
  { title: "The Kite Runner", author: "Khaled Hosseini", category: "Fiction", price: 14.75, isbn: "9781594631931", slug: "kite-runner" },
  { title: "Life of Pi", author: "Yann Martel", category: "Fiction", price: 13.99, isbn: "9780156027328", slug: "life-of-pi" },
  { title: "The Fault in Our Stars", author: "John Green", category: "Fiction", price: 12.99, isbn: "9780525478812", slug: "fault-in-our-stars" },
  { title: "Normal People", author: "Sally Rooney", category: "Fiction", price: 14.50, isbn: "9780571334650", slug: "normal-people" },
  { title: "All the Light We Cannot See", author: "Anthony Doerr", category: "Fiction", price: 16.50, isbn: "9781476746586", slug: "all-the-light" },
  { title: "Where the Crawdads Sing", author: "Delia Owens", category: "Fiction", price: 15.99, isbn: "9780735224292", slug: "crawdads-sing" },
  { title: "The Great Gatsby", author: "F. Scott Fitzgerald", category: "Fiction", price: 11.99, isbn: "9780743273565", slug: "great-gatsby" },
  { title: "To Kill a Mockingbird", author: "Harper Lee", category: "Fiction", price: 12.50, isbn: "9780061935466", slug: "mockingbird" },
  { title: "Pride and Prejudice", author: "Jane Austen", category: "Fiction", price: 10.99, isbn: "9780141439518", slug: "pride-prejudice" },
  { title: "A Man Called Ove", author: "Fredrik Backman", category: "Fiction", price: 14.25, isbn: "9781476738024", slug: "man-called-ove" },
  { title: "The Road", author: "Cormac McCarthy", category: "Fiction", price: 13.75, isbn: "9780307387899", slug: "the-road" },
  { title: "The Notebook", author: "Nicholas Sparks", category: "Fiction", price: 12.99, isbn: "9780446605236", slug: "the-notebook" },
  // --- SCI-FI (15) ---
  { title: "Project Hail Mary", author: "Andy Weir", category: "Sci-Fi", price: 16.50, isbn: "9780593135204", slug: "project-hail-mary" },
  { title: "Dune", author: "Frank Herbert", category: "Sci-Fi", price: 17.99, isbn: "9780441172719", slug: "dune" },
  { title: "The Martian", author: "Andy Weir", category: "Sci-Fi", price: 15.75, isbn: "9780553418026", slug: "martian" },
  { title: "Ender's Game", author: "Orson Scott Card", category: "Sci-Fi", price: 14.99, isbn: "9780812550702", slug: "enders-game" },
  { title: "The Hitchhiker's Guide to the Galaxy", author: "Douglas Adams", category: "Sci-Fi", price: 13.50, isbn: "9780345391803", slug: "hitchhikers-guide" },
  { title: "1984", author: "George Orwell", category: "Sci-Fi", price: 12.99, isbn: "9780451524935", slug: "1984" },
  { title: "Brave New World", author: "Aldous Huxley", category: "Sci-Fi", price: 12.75, isbn: "9780060850524", slug: "brave-new-world" },
  { title: "Fahrenheit 451", author: "Ray Bradbury", category: "Sci-Fi", price: 13.25, isbn: "9781451673319", slug: "fahrenheit-451" },
  { title: "Foundation", author: "Isaac Asimov", category: "Sci-Fi", price: 14.50, isbn: "9780553293357", slug: "foundation" },
  { title: "The Hunger Games", author: "Suzanne Collins", category: "Sci-Fi", price: 13.99, isbn: "9780439023481", slug: "hunger-games" },
  { title: "Ready Player One", author: "Ernest Cline", category: "Sci-Fi", price: 15.50, isbn: "9780307887436", slug: "ready-player-one" },
  { title: "Snow Crash", author: "Neal Stephenson", category: "Sci-Fi", price: 16.25, isbn: "9780553380958", slug: "snow-crash" },
  { title: "Recursion", author: "Blake Crouch", category: "Sci-Fi", price: 15.99, isbn: "9781524759766", slug: "recursion" },
  { title: "Dark Matter", author: "Blake Crouch", category: "Sci-Fi", price: 15.25, isbn: "9781101904244", slug: "dark-matter" },
  { title: "The Left Hand of Darkness", author: "Ursula K. Le Guin", category: "Sci-Fi", price: 13.99, isbn: "9780441478125", slug: "left-hand-darkness" },
  // --- SELF-HELP (15) ---
  { title: "Atomic Habits", author: "James Clear", category: "Self-Help", price: 18.00, isbn: "9780735211292", slug: "atomic-habits" },
  { title: "Deep Work", author: "Cal Newport", category: "Self-Help", price: 15.99, isbn: "9780349413686", slug: "deep-work" },
  { title: "The Psychology of Money", author: "Morgan Housel", category: "Self-Help", price: 16.99, isbn: "9780857197689", slug: "psychology-money" },
  { title: "Sapiens", author: "Yuval Noah Harari", category: "Self-Help", price: 17.50, isbn: "9780062316097", slug: "sapiens" },
  { title: "The 7 Habits of Highly Effective People", author: "Stephen Covey", category: "Self-Help", price: 17.99, isbn: "9780743269513", slug: "7-habits" },
  { title: "Thinking, Fast and Slow", author: "Daniel Kahneman", category: "Self-Help", price: 17.25, isbn: "9780374533557", slug: "thinking-fast-slow" },
  { title: "Man's Search for Meaning", author: "Viktor Frankl", category: "Self-Help", price: 13.99, isbn: "9780807014295", slug: "mans-search-meaning" },
  { title: "The Power of Now", author: "Eckhart Tolle", category: "Self-Help", price: 15.50, isbn: "9781577314806", slug: "power-of-now" },
  { title: "Rich Dad Poor Dad", author: "Robert Kiyosaki", category: "Self-Help", price: 14.99, isbn: "9781612680194", slug: "rich-dad-poor-dad" },
  { title: "How to Win Friends and Influence People", author: "Dale Carnegie", category: "Self-Help", price: 14.75, isbn: "9780671027032", slug: "how-to-win-friends" },
  { title: "The Subtle Art of Not Giving a F*ck", author: "Mark Manson", category: "Self-Help", price: 16.50, isbn: "9780062457714", slug: "subtle-art" },
  { title: "Start with Why", author: "Simon Sinek", category: "Self-Help", price: 15.99, isbn: "9781591842804", slug: "start-with-why" },
  { title: "Mindset", author: "Carol S. Dweck", category: "Self-Help", price: 15.25, isbn: "9780345472328", slug: "mindset" },
  { title: "Grit", author: "Angela Duckworth", category: "Self-Help", price: 15.75, isbn: "9781501111105", slug: "grit" },
  { title: "The 4-Hour Workweek", author: "Tim Ferriss", category: "Self-Help", price: 16.99, isbn: "9780307465351", slug: "4-hour-workweek" },
  // --- MYSTERY (15) ---
  { title: "The Silent Patient", author: "Alex Michaelides", category: "Mystery", price: 13.75, isbn: "9781250301697", slug: "silent-patient" },
  { title: "The Girl with the Dragon Tattoo", author: "Stieg Larsson", category: "Mystery", price: 14.50, isbn: "9780307454546", slug: "dragon-tattoo" },
  { title: "Gone Girl", author: "Gillian Flynn", category: "Mystery", price: 12.99, isbn: "9780307588371", slug: "gone-girl" },
  { title: "Big Little Lies", author: "Liane Moriarty", category: "Mystery", price: 14.25, isbn: "9780425274866", slug: "big-little-lies" },
  { title: "The Woman in the Window", author: "A.J. Finn", category: "Mystery", price: 14.99, isbn: "9780062678416", slug: "woman-in-window" },
  { title: "Sharp Objects", author: "Gillian Flynn", category: "Mystery", price: 13.50, isbn: "9780307341556", slug: "sharp-objects" },
  { title: "The Da Vinci Code", author: "Dan Brown", category: "Mystery", price: 15.25, isbn: "9780307474278", slug: "da-vinci-code" },
  { title: "And Then There Were None", author: "Agatha Christie", category: "Mystery", price: 12.50, isbn: "9780062073488", slug: "then-there-were-none" },
  { title: "The Girl on the Train", author: "Paula Hawkins", category: "Mystery", price: 13.99, isbn: "9781594634024", slug: "girl-on-train" },
  { title: "Murder on the Orient Express", author: "Agatha Christie", category: "Mystery", price: 12.75, isbn: "9780062073501", slug: "orient-express" },
  { title: "Dark Places", author: "Gillian Flynn", category: "Mystery", price: 13.25, isbn: "9780307341570", slug: "dark-places" },
  { title: "In the Woods", author: "Tana French", category: "Mystery", price: 14.50, isbn: "9780143113492", slug: "in-the-woods" },
  { title: "The Hound of the Baskervilles", author: "Arthur Conan Doyle", category: "Mystery", price: 11.99, isbn: "9780140437867", slug: "hound-baskervilles" },
  { title: "The Thursday Murder Club", author: "Richard Osman", category: "Mystery", price: 15.50, isbn: "9780241425459", slug: "thursday-murder-club" },
  { title: "The No. 1 Ladies' Detective Agency", author: "Alexander McCall Smith", category: "Mystery", price: 13.75, isbn: "9781400034765", slug: "no1-ladies-detective" },
];

// Cover background colors by category
const COVER_COLORS = {
  "Fiction":   ["#e6d7c3", "#f2ded4", "#f6e5c9", "#f0e0d0", "#ead9c8"],
  "Sci-Fi":    ["#d5e3e8", "#dce6f0", "#d8eae5", "#dde8f2", "#d2e5ec"],
  "Self-Help": ["#f3e2c7", "#dce6d5", "#e6ece4", "#e8f0de", "#d8e8d4"],
  "Mystery":   ["#e2d6e0", "#d9dce6", "#dfe1e6", "#dbd5e2", "#e0d8e4"],
};

let colorIdx = { Fiction: 0, "Sci-Fi": 0, "Self-Help": 0, Mystery: 0 };
function nextColor(cat) {
  const arr = COVER_COLORS[cat] || ["#e6d7c3"];
  const c = arr[colorIdx[cat] % arr.length];
  colorIdx[cat]++;
  return c;
}

async function downloadCover(isbn, slug) {
  const localPath = path.join(imagesDir, slug + ".jpg");
  if (fs.existsSync(localPath)) return "images/" + slug + ".jpg";

  const url = `https://covers.openlibrary.org/b/isbn/${isbn}-L.jpg`;
  try {
    const res = await fetch(url);
    const contentType = res.headers.get("content-type") || "";
    if (!res.ok || !contentType.includes("image/jpeg")) return "";
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length < 2000) return ""; // too small = placeholder gif bytes
    fs.writeFileSync(localPath, buf);
    return "images/" + slug + ".jpg";
  } catch {
    return "";
  }
}

async function main() {
  console.log("Clearing existing books and reviews…");
  db.exec("DELETE FROM reviews");
  db.exec("DELETE FROM books");
  db.exec("DELETE FROM sqlite_sequence WHERE name='books'");
  db.exec("DELETE FROM sqlite_sequence WHERE name='reviews'");

  const insert = db.prepare(
    `INSERT INTO books (title, author, category, price, cover_color, cover_image) VALUES (?, ?, ?, ?, ?, ?)`
  );

  let success = 0;
  let noCover = 0;

  for (const book of ALL_BOOKS) {
    process.stdout.write(`  [${success + noCover + 1}/60] ${book.title} … `);
    const coverImage = await downloadCover(book.isbn, book.slug);
    const coverColor = nextColor(book.category);
    insert.run(book.title, book.author, book.category, book.price, coverColor, coverImage);
    if (coverImage) {
      console.log("✓ cover");
      success++;
    } else {
      console.log("⚠ no cover (color box fallback)");
      noCover++;
    }
  }

  const total = db.prepare("SELECT COUNT(*) AS count FROM books").get().count;
  console.log(`\nDone! ${total} books in database (${success} with covers, ${noCover} with color fallback).`);
}

main().catch(console.error);
