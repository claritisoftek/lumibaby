CREATE TABLE content (id INTEGER PRIMARY KEY, version INTEGER NOT NULL, body TEXT NOT NULL);
--> statement-breakpoint
CREATE TABLE orders (id TEXT PRIMARY KEY, created TEXT NOT NULL, status TEXT NOT NULL, email TEXT NOT NULL, customer TEXT NOT NULL, items TEXT NOT NULL, total INTEGER NOT NULL, delivery INTEGER NOT NULL);
--> statement-breakpoint
CREATE TABLE subscribers (email TEXT PRIMARY KEY, created TEXT NOT NULL);
