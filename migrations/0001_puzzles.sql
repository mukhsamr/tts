CREATE TABLE IF NOT EXISTS puzzles (
	id TEXT PRIMARY KEY,
	title TEXT NOT NULL,
	size INTEGER NOT NULL,
	status TEXT NOT NULL CHECK (status IN ('draft', 'started')),
	created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS puzzle_entries (
	puzzle_id TEXT NOT NULL,
	slot_id TEXT NOT NULL,
	direction TEXT NOT NULL CHECK (direction IN ('across', 'down')),
	row INTEGER NOT NULL,
	col INTEGER NOT NULL,
	length INTEGER NOT NULL,
	answer TEXT NOT NULL,
	clue TEXT NOT NULL,
	PRIMARY KEY (puzzle_id, slot_id),
	FOREIGN KEY (puzzle_id) REFERENCES puzzles(id) ON DELETE CASCADE
);
