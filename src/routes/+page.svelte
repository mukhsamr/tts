<script lang="ts">
	let puzzleCode = $state('');

	function openPuzzle() {
		const code = puzzleCode.trim();
		if (code) location.href = `/puzzles/${code}`;
	}
</script>

<svelte:head>
	<title>TTS Puzzle</title>
</svelte:head>

<main class="home-page">
	<section class="home-shell">
		<div class="hero">
			<h1>TTS<span>PUZZLE</span></h1>
			<p>Build a crossword puzzle. Share the link.</p>
		</div>

		<div class="home-card">
			<a class="btn-primary" href="/puzzles/new">Create Puzzle</a>

			<div class="divider"><span>or open with code</span></div>

			<form class="join-row" onsubmit={(event) => { event.preventDefault(); openPuzzle(); }}>
				<label class="sr-only" for="puzzle">Puzzle code</label>
				<div>
					<input id="puzzle" class="text-input code-input" bind:value={puzzleCode} placeholder="puzzle code" />
					<button class="btn-secondary" disabled={!puzzleCode.trim()}>Open</button>
				</div>
			</form>
		</div>
	</section>
</main>
