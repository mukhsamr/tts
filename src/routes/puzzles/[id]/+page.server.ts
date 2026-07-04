import { error } from '@sveltejs/kit';
import { getDb, getPuzzle } from '$lib/server/db';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params, platform }) => {
	const data = await getPuzzle(getDb(platform), params.id);

	if (!data) {
		error(404, 'Puzzle tidak ditemukan');
	}

	return {
		puzzle: data.puzzle,
		entries: data.entries,
		grid: {
			size: data.puzzle.size,
			slots: data.entries
		}
	};
};
