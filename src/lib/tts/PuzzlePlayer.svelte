<script lang="ts">
	import { cellKey, isPlayableCell, slotCells } from '$lib/tts/grids';

	let { data }: { data: any } = $props();

	let cells = $state<Record<string, string>>({});
	let activeEntryId = $state<string | null>(null);
	let copied = $state(false);
	let notice = $state<{ entryId: string; message: string; ok: boolean } | null>(null);
	let checkToast = $state<{ id: number; message: string; ok: boolean } | null>(null);
	let checkToastTimer: ReturnType<typeof setTimeout> | undefined;
	let revealedKeys = $state<Record<string, boolean>>({});
	let cellFeedback = $state<Record<string, 'correct' | 'wrong'>>({});
	let cellFeedbackTimer: ReturnType<typeof setTimeout> | undefined;
	let inputRefs: Record<string, HTMLInputElement> = {};

	const numberedEntries = $derived(data.entries.map((entry: any, index: number) => ({ ...entry, number: index + 1 })));
	const entriesById = $derived(Object.fromEntries(numberedEntries.map((entry: any) => [entry.id, entry])));
	const shareUrl = $derived(typeof window === 'undefined' ? `/puzzles/${data.puzzle.id}` : window.location.href);
	const across = $derived(numberedEntries.filter((entry: any) => entry.direction === 'across'));
	const down = $derived(numberedEntries.filter((entry: any) => entry.direction === 'down'));
	const activeEntry = $derived(activeEntryId ? entriesById[activeEntryId] : null);
	const activeKeys = $derived(activeEntry ? slotCells(activeEntry).map((cell) => cellKey(cell.row, cell.col)) : []);

	function setCell(row: number, col: number, value: string) {
		const key = cellKey(row, col);
		if (revealedKeys[key]) return;
		const typed = value.toUpperCase().replace(/[^A-Z0-9]/g, '').split('');
		const index = activeKeys.indexOf(key);

		if (!typed.length) {
			cells[key] = '';
			return;
		}

		if (index < 0) {
			cells[key] = typed[typed.length - 1] ?? '';
			return;
		}

		for (const [offset, character] of typed.entries()) {
			const targetKey = activeKeys[index + offset];
			if (!targetKey) break;
			if (revealedKeys[targetKey]) continue;
			cells[targetKey] = character;
		}

		const nextKey = activeKeys[Math.min(index + typed.length, activeKeys.length - 1)];
		if (nextKey) inputRefs[nextKey]?.focus();
	}

	function entryAnswer(entryId: string) {
		const entry = entriesById[entryId];
		if (!entry) return '';
		return slotCells(entry)
			.map((cell) => cells[cellKey(cell.row, cell.col)] ?? '')
			.join('');
	}

	function isEntryCorrect(entryId: string) {
		const entry = entriesById[entryId];
		return Boolean(entry && entryAnswer(entryId) === entry.answer);
	}

	function activateEntry(entryId: string) {
		activeEntryId = entryId;
	}

	function activateCell(row: number, col: number) {
		const key = cellKey(row, col);
		const entries = numberedEntries.filter((item: any) => slotCells(item).some((cell) => cell.row === row && cell.col === col));
		const entry = entries.find((item: any) => item.id === activeEntryId) ?? entries[0];
		if (!entry) return;
		activateEntry(entry.id);
		setTimeout(() => inputRefs[key]?.focus(), 0);
	}

	function focusNextCell(currentKey: string) {
		const index = activeKeys.indexOf(currentKey);
		if (index < 0) return;
		const nextKey = activeKeys.slice(index + 1).find((key) => !revealedKeys[key]);
		if (nextKey) inputRefs[nextKey]?.focus();
	}

	function focusPreviousCell(currentKey: string) {
		const index = activeKeys.indexOf(currentKey);
		if (index <= 0) return;
		const previousKey = activeKeys.slice(0, index).reverse().find((key) => !revealedKeys[key]);
		if (previousKey) inputRefs[previousKey]?.focus();
	}

	function typeCell(row: number, col: number, event: KeyboardEvent) {
		const key = cellKey(row, col);
		if (revealedKeys[key]) return;

		if (event.key === 'Backspace') {
			event.preventDefault();
			if (cells[key]) {
				cells[key] = '';
			} else {
				const previousKey = activeKeys[activeKeys.indexOf(key) - 1];
				if (previousKey) {
					cells[previousKey] = '';
					focusPreviousCell(key);
				}
			}
			return;
		}

		if (event.key.length !== 1 || !/^[a-z0-9]$/i.test(event.key)) return;

		event.preventDefault();
		cells[key] = event.key.toUpperCase();
		focusNextCell(key);
	}

	function checkEntry(entry: any) {
		activateEntry(entry.id);
		const ok = isEntryCorrect(entry.id);
		notice = { entryId: entry.id, ok, message: ok ? 'Jawaban benar' : 'Jawaban belum benar' };
		showCellFeedback(entry, ok ? 'correct' : 'wrong');
		showCheckToast(ok);
		playCheckSound(ok);
	}

	function showCellFeedback(entry: any, state: 'correct' | 'wrong') {
		if (cellFeedbackTimer) clearTimeout(cellFeedbackTimer);
		for (const cell of slotCells(entry)) {
			cellFeedback[cellKey(cell.row, cell.col)] = state;
		}
		cellFeedbackTimer = setTimeout(() => {
			for (const cell of slotCells(entry)) {
				delete cellFeedback[cellKey(cell.row, cell.col)];
			}
		}, 850);
	}

	function showCheckToast(ok: boolean) {
		checkToast = {
			id: Date.now(),
			ok,
			message: ok ? 'Jawaban benar' : 'Jawaban salah'
		};
		if (checkToastTimer) clearTimeout(checkToastTimer);
		checkToastTimer = setTimeout(() => (checkToast = null), 1800);
	}

	function playCheckSound(ok: boolean) {
		if (typeof window === 'undefined') return;
		const AudioContextClass = window.AudioContext ?? (window as any).webkitAudioContext;
		if (!AudioContextClass) return;

		try {
			const context = new AudioContextClass();
			const gain = context.createGain();
			const notes = ok ? [523.25, 659.25, 783.99] : [180, 120];
			const duration = ok ? 0.09 : 0.12;

			gain.gain.setValueAtTime(0.001, context.currentTime);
			gain.gain.exponentialRampToValueAtTime(0.08, context.currentTime + 0.01);
			gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + notes.length * duration + 0.08);
			gain.connect(context.destination);

			for (const [index, frequency] of notes.entries()) {
				const oscillator = context.createOscillator();
				const start = context.currentTime + index * duration;
				oscillator.type = ok ? 'triangle' : 'square';
				oscillator.frequency.setValueAtTime(frequency, start);
				oscillator.connect(gain);
				oscillator.start(start);
				oscillator.stop(start + duration);
			}

			setTimeout(() => void context.close(), (notes.length * duration + 0.2) * 1000);
		} catch {
			return;
		}
	}

	function revealEntry(entry: any) {
		activateEntry(entry.id);
		for (const [index, cell] of slotCells(entry).entries()) {
			const key = cellKey(cell.row, cell.col);
			cells[key] = entry.answer[index] ?? '';
			revealedKeys[key] = true;
		}
		notice = { entryId: entry.id, ok: true, message: 'Jawaban ditampilkan' };
	}

	async function copyLink() {
		await navigator.clipboard?.writeText(shareUrl);
		copied = true;
		setTimeout(() => (copied = false), 1500);
	}

	function cellNumber(row: number, col: number) {
		return numberedEntries.find((entry: any) => entry.row === row && entry.col === col)?.number ?? '';
	}

	function isActiveCell(row: number, col: number) {
		return activeKeys.includes(cellKey(row, col));
	}

	function isRevealedCell(row: number, col: number) {
		return Boolean(revealedKeys[cellKey(row, col)]);
	}

	function feedbackState(row: number, col: number) {
		return cellFeedback[cellKey(row, col)];
	}

	function cellKeydown(event: KeyboardEvent, row: number, col: number) {
		if (event.key !== 'Enter' && event.key !== ' ') return;
		event.preventDefault();
		activateCell(row, col);
	}
</script>

<main class="page-shell">
	{#if checkToast}
		{#key checkToast.id}
			<div class="check-toast" class:ok={checkToast.ok} class:error={!checkToast.ok} role="status" aria-live="polite">
				{checkToast.message}
			</div>
		{/key}
	{/if}

	<section class="play-layout">
		<header class="topbar">
			<a class="back-link" href="/">← Back</a>
			<h1>{data.puzzle.title}</h1>
			<button class="btn-secondary" type="button" onclick={copyLink}>{copied ? 'Copied' : 'Copy link'}</button>
		</header>

		<div class="play-card">
			<section class="grid-stage" aria-label="Papan TTS">
				<div class="crossword-grid playable-grid" style={`--grid-size: ${data.puzzle.size}`}>
					{#each Array.from({ length: data.puzzle.size }) as _, row}
						{#each Array.from({ length: data.puzzle.size }) as _, col}
							{@const used = isPlayableCell(numberedEntries, row, col)}
							{#if used}
								<div
									class="grid-cell used"
									class:selected={isActiveCell(row, col)}
									class:revealed={isRevealedCell(row, col)}
									class:feedback-correct={feedbackState(row, col) === 'correct'}
									class:feedback-wrong={feedbackState(row, col) === 'wrong'}
									role="button"
									tabindex="0"
									onclick={() => activateCell(row, col)}
									onkeydown={(event) => cellKeydown(event, row, col)}
								>
									<span class="cell-number">{cellNumber(row, col)}</span>
									<input
										bind:this={inputRefs[cellKey(row, col)]}
										class="cell-input"
										class:active={isActiveCell(row, col)}
										class:revealed-letter={isRevealedCell(row, col)}
										aria-label={`Baris ${row + 1}, kolom ${col + 1}`}
										value={cells[cellKey(row, col)] ?? ''}
										disabled={!isActiveCell(row, col) || isRevealedCell(row, col)}
										maxlength="1"
										onclick={(event) => event.stopPropagation()}
										onkeydown={(event) => typeCell(row, col, event)}
										oninput={(event) => setCell(row, col, event.currentTarget.value)}
									/>
								</div>
							{:else}
								<div class="grid-cell blocked"></div>
							{/if}
						{/each}
					{/each}
				</div>
			</section>

			<aside class="side-panel clues-panel">
				<div>
					<h2>Mendatar</h2>
					<ol>
						{#each across as entry}
							{@const entryNotice = notice?.entryId === entry.id ? notice : null}
							<li class:active-clue={activeEntryId === entry.id}>
								<div class="clue-select">
									<strong>{entry.number}.</strong> {entry.clue}
								</div>
								<div class="clue-actions">
									<button class="mini-btn" type="button" onclick={() => checkEntry(entry)}>Check</button>
									<button class="mini-btn" type="button" onclick={() => revealEntry(entry)}>Reveal</button>
								</div>
								{#if entryNotice}
									<p class="answer-notice" class:ok={entryNotice.ok}>{entryNotice.message}</p>
								{/if}
							</li>
						{/each}
					</ol>
				</div>
				<div>
					<h2>Menurun</h2>
					<ol>
						{#each down as entry}
							{@const entryNotice = notice?.entryId === entry.id ? notice : null}
							<li class:active-clue={activeEntryId === entry.id}>
								<div class="clue-select">
									<strong>{entry.number}.</strong> {entry.clue}
								</div>
								<div class="clue-actions">
									<button class="mini-btn" type="button" onclick={() => checkEntry(entry)}>Check</button>
									<button class="mini-btn" type="button" onclick={() => revealEntry(entry)}>Reveal</button>
								</div>
								{#if entryNotice}
									<p class="answer-notice" class:ok={entryNotice.ok}>{entryNotice.message}</p>
								{/if}
							</li>
						{/each}
					</ol>
				</div>
			</aside>
		</div>
	</section>
</main>
