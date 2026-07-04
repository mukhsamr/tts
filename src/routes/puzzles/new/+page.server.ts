import { fail, redirect } from '@sveltejs/kit';
import { createPuzzle, getDb } from '$lib/server/db';
import { puzzleId, validatePuzzleInput } from '$lib/tts/validation';
import type { Actions } from './$types';

export const actions: Actions = {
	default: async ({ request, platform }) => {
		const formData = await request.formData();
		const result = validatePuzzleInput(formData);

		if (!result.ok) {
			return fail(400, {
				errors: result.errors,
				values: Object.fromEntries(formData)
			});
		}

		const id = puzzleId();
		await createPuzzle(getDb(platform), {
			id,
			title: result.title,
			size: result.size,
			entries: result.entries
		});

		redirect(303, `/puzzles/${id}`);
	}
};
