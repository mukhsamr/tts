import { cellKey, slotCells, type Direction, type GridSlot } from '$lib/tts/grids';

type EntryInput = GridSlot & {
	clue: string;
	answer: string;
};

type RawEntry = {
	id?: unknown;
	direction?: unknown;
	row?: unknown;
	col?: unknown;
	length?: unknown;
	clue?: unknown;
	answer?: unknown;
};

export function normalizeAnswer(value: string) {
	return value.trim().toUpperCase().replace(/\s+/g, '');
}

export function puzzleId() {
	return crypto.randomUUID().replaceAll('-', '').slice(0, 10);
}

function findLetterConflict(entries: EntryInput[]) {
	const letters = new Map<string, { letter: string; row: number; col: number }>();

	for (const entry of entries) {
		if (entry.answer.length !== entry.length) continue;
		for (const [index, cell] of slotCells(entry).entries()) {
			const letter = entry.answer[index];
			const existing = letters.get(cellKey(cell.row, cell.col));
			if (existing && existing.letter !== letter) {
				return `Bentrok di baris ${cell.row + 1} kolom ${cell.col + 1}: ${existing.letter} dan ${letter}`;
			}
			letters.set(cellKey(cell.row, cell.col), { letter, row: cell.row, col: cell.col });
		}
	}

	return '';
}

export function validatePuzzleInput(form: FormData) {
	const title = String(form.get('title') ?? 'Soal TTS').trim() || 'Soal TTS';
	const size = Number(form.get('size') ?? 10);
	const entries: EntryInput[] = [];
	const errors: Record<string, string> = {};
	let rawEntries: RawEntry[] = [];

	if (!Number.isInteger(size) || size < 5 || size > 20) {
		errors.size = 'Ukuran grid harus 5 sampai 20';
	}

	try {
		const parsed = JSON.parse(String(form.get('entries') ?? '[]'));
		rawEntries = Array.isArray(parsed) ? parsed : [];
	} catch {
		errors.entries = 'Data soal tidak valid';
	}

	if (rawEntries.length === 0) {
		errors.entries = 'Buat minimal 1 soal dari grid';
	}

	for (const [index, raw] of rawEntries.entries()) {
		const direction = raw.direction === 'down' ? 'down' : 'across';
		const row = Number(raw.row);
		const col = Number(raw.col);
		const length = Number(raw.length);
		const clue = String(raw.clue ?? '').trim();
		const answer = normalizeAnswer(String(raw.answer ?? ''));
		const key = `entry-${index + 1}`;

		if (!Number.isInteger(row) || !Number.isInteger(col) || !Number.isInteger(length)) {
			errors[key] = 'Posisi soal tidak valid';
			continue;
		}
		if (length < 2) errors[key] = 'Pilih minimal 2 kotak';
		if (row < 0 || col < 0 || row >= size || col >= size) errors[key] = 'Soal di luar grid';
		if (direction === 'across' && col + length > size) errors[key] = 'Soal melewati grid';
		if (direction === 'down' && row + length > size) errors[key] = 'Soal melewati grid';
		if (!clue) errors[key] = 'Pertanyaan wajib diisi';
		if (!/^[A-Z0-9]+$/.test(answer)) errors[key] = 'Jawaban hanya huruf/angka';
		if (answer.length !== length) {
			errors[key] = `Jawaban harus ${length} karakter`;
		}

		entries.push({
			id: String(raw.id ?? `${direction}-${index + 1}`),
			number: index + 1,
			direction: direction as Direction,
			row,
			col,
			length,
			clue,
			answer
		});
	}

	const conflict = findLetterConflict(entries);
	if (conflict) errors.entries = conflict;

	return {
		title,
		size,
		entries,
		errors,
		ok: Object.keys(errors).length === 0
	};
}
