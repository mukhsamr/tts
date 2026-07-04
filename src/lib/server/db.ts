import type { GridSlot } from '$lib/tts/grids';

export type Puzzle = {
	id: string;
	title: string;
	size: number;
	status: 'draft' | 'started';
	created_at: string;
};

export type PuzzleEntry = GridSlot & {
	answer: string;
	clue: string;
};

export function getDb(platform: App.Platform | undefined) {
	if (!platform?.env.DB) {
		throw new Error('D1 binding DB is not available');
	}

	return platform.env.DB;
}

export async function getPuzzle(db: D1Database, id: string) {
	const puzzle = await db
		.prepare('SELECT id, title, size, status, created_at FROM puzzles WHERE id = ? AND status = ?')
		.bind(id, 'started')
		.first<Puzzle>();

	if (!puzzle) return null;

	const entries = await db
		.prepare(
			'SELECT slot_id AS id, direction, row, col, length, answer, clue FROM puzzle_entries WHERE puzzle_id = ? ORDER BY row, col, slot_id'
		)
		.bind(id)
		.all<PuzzleEntry>();

	return {
		puzzle,
		entries: entries.results
	};
}

export async function createPuzzle(
	db: D1Database,
	input: { id: string; title: string; size: number; entries: PuzzleEntry[] }
) {
	const puzzleInsert = db
		.prepare('INSERT INTO puzzles (id, title, size, status) VALUES (?, ?, ?, ?)')
		.bind(input.id, input.title, input.size, 'started');
	const entryInserts = input.entries.map((entry) =>
		db
			.prepare(
				'INSERT INTO puzzle_entries (puzzle_id, slot_id, direction, row, col, length, answer, clue) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
			)
			.bind(input.id, entry.id, entry.direction, entry.row, entry.col, entry.length, entry.answer, entry.clue)
	);

	await db.batch([puzzleInsert, ...entryInserts]);
}
