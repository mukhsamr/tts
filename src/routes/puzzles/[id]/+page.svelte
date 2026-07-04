<script lang="ts">
	import PuzzlePlayer from '$lib/tts/PuzzlePlayer.svelte';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
</script>

<svelte:head>
	<title>{data.puzzle.title} | TTS</title>
</svelte:head>

<PuzzlePlayer {data} />
