<script lang="ts">
	import PuzzleBuilder from '$lib/tts/PuzzleBuilder.svelte';
	import type { ActionData } from './$types';

	let { form }: { form: ActionData } = $props();
</script>

<svelte:head>
	<title>Buat Puzzle TTS</title>
</svelte:head>

<PuzzleBuilder {form} heading="TTS Puzzle" nameLabel="Puzzle name" submitLabel="Save Puzzle" />
