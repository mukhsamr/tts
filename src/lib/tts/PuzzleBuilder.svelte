<script lang="ts">
	import { untrack } from 'svelte';
	import { cellKey, isPlayableCell, slotCells, type Direction, type GridSlot } from '$lib/tts/grids';

	type Entry = GridSlot & {
		clue: string;
		answer: string;
	};

	type Cell = {
		row: number;
		col: number;
	};

	type Conflict = Cell & {
		existing: string;
		incoming: string;
	};

	let {
		form,
		heading = 'TTS Builder',
		nameLabel = 'Puzzle name',
		submitLabel = 'Save Puzzle'
	}: {
		form?: any;
		heading?: string;
		nameLabel?: string;
		submitLabel?: string;
	} = $props();

	const initialValues = untrack(() => form?.values ?? {});

	let title = $state(String(initialValues.title ?? 'Soal TTS'));
	let size = $state(Number(initialValues.size ?? 10));
	let entries = $state<Entry[]>([]);
	let dragStart = $state<Cell | null>(null);
	let dragEnd = $state<Cell | null>(null);
	let pending = $state<(GridSlot & { cells: Cell[] }) | null>(null);
	let clue = $state('');
	let answer = $state('');
	let gridElement: HTMLDivElement | null = $state(null);

	const selectedCells = $derived(dragStart && dragEnd ? lineCells(dragStart, dragEnd) : []);
	const normalizedAnswer = $derived(answer.trim().toUpperCase().replace(/\s+/g, ''));
	const letterMap = $derived(buildLetterMap(entries));
	const conflicts = $derived(findConflicts());
	const conflictMessage = $derived(
		conflicts[0]
			? `Bentrok di baris ${conflicts[0].row + 1} kolom ${conflicts[0].col + 1}: sudah ${conflicts[0].existing}, jawaban baru ${conflicts[0].incoming}.`
			: ''
	);
	const entriesJson = $derived(JSON.stringify(entries));
	const canAdd = $derived(
		pending !== null &&
			clue.trim().length > 0 &&
			/^[A-Za-z0-9]+$/.test(normalizedAnswer) &&
			normalizedAnswer.length === pending.length &&
			conflicts.length === 0
	);
	const canStart = $derived(entries.length > 0);

	function clampSize(value: number) {
		return Math.min(20, Math.max(5, Math.trunc(value || 10)));
	}

	function resizeGrid(value: number) {
		size = clampSize(value);
		entries = [];
		clearDraft();
	}

	function lineCells(start: Cell, end: Cell) {
		const rowDelta = Math.abs(end.row - start.row);
		const colDelta = Math.abs(end.col - start.col);
		const direction: Direction = colDelta >= rowDelta ? 'across' : 'down';
		const from = direction === 'across' ? Math.min(start.col, end.col) : Math.min(start.row, end.row);
		const to = direction === 'across' ? Math.max(start.col, end.col) : Math.max(start.row, end.row);

		return Array.from({ length: to - from + 1 }, (_, index) => ({
			row: direction === 'across' ? start.row : from + index,
			col: direction === 'across' ? from + index : start.col
		}));
	}

	function buildLetterMap(items: Entry[]) {
		const map = new Map<string, string>();
		for (const entry of items) {
			for (const [index, cell] of slotCells(entry).entries()) {
				map.set(cellKey(cell.row, cell.col), entry.answer[index] ?? '');
			}
		}
		return map;
	}

	function findConflicts() {
		if (!pending) return [];
		const next: Conflict[] = [];
		for (const [index, cell] of pending.cells.entries()) {
			const incoming = normalizedAnswer[index];
			const existing = letterMap.get(cellKey(cell.row, cell.col));
			if (incoming && existing && incoming !== existing) {
				next.push({ ...cell, existing, incoming });
			}
		}
		return next;
	}

	function beginDrag(row: number, col: number, event: PointerEvent) {
		(event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId);
		dragStart = { row, col };
		dragEnd = { row, col };
		pending = null;
	}

	function moveDrag(row: number, col: number) {
		if (dragStart) dragEnd = { row, col };
	}

	function movePointer(event: PointerEvent) {
		if (!dragStart || !gridElement) return;
		const rect = gridElement.getBoundingClientRect();
		const cellSize = rect.width / size;
		const row = Math.min(size - 1, Math.max(0, Math.floor((event.clientY - rect.top) / cellSize)));
		const col = Math.min(size - 1, Math.max(0, Math.floor((event.clientX - rect.left) / cellSize)));
		dragEnd = { row, col };
	}

	function finishDrag() {
		if (!dragStart || !dragEnd) return;
		const cells = lineCells(dragStart, dragEnd);
		if (cells.length < 2) {
			clearDraft();
			return;
		}

		const direction: Direction = cells[0].row === cells.at(-1)?.row ? 'across' : 'down';
		pending = {
			id: `slot-${Date.now()}`,
			number: entries.length + 1,
			direction,
			row: cells[0].row,
			col: cells[0].col,
			length: cells.length,
			cells
		};
		clue = '';
		answer = '';
		dragStart = null;
		dragEnd = null;
	}

	function clearDraft() {
		dragStart = null;
		dragEnd = null;
		pending = null;
		clue = '';
		answer = '';
	}

	function addEntry() {
		if (!pending || !canAdd) return;
		entries = [
			...entries,
			{
				id: pending.id,
				number: entries.length + 1,
				direction: pending.direction,
				row: pending.row,
				col: pending.col,
				length: pending.length,
				clue: clue.trim(),
				answer: normalizedAnswer
			}
		];
		clearDraft();
	}

	function removeEntry(id: string) {
		entries = entries
			.filter((entry) => entry.id !== id)
			.map((entry, index) => ({ ...entry, number: index + 1 }));
	}

	function cellSelected(row: number, col: number) {
		return selectedCells.some((cell) => cell.row === row && cell.col === col) || pending?.cells.some((cell) => cell.row === row && cell.col === col);
	}

	function cellConflict(row: number, col: number) {
		return conflicts.some((cell) => cell.row === row && cell.col === col);
	}

	function cellLetter(row: number, col: number) {
		const draftIndex = pending?.cells.findIndex((cell) => cell.row === row && cell.col === col) ?? -1;
		if (draftIndex >= 0 && normalizedAnswer[draftIndex]) return normalizedAnswer[draftIndex];
		return letterMap.get(cellKey(row, col)) ?? '';
	}

	function cellNumber(row: number, col: number) {
		return entries.find((entry) => entry.row === row && entry.col === col)?.number ?? '';
	}
</script>

<main class="page-shell">
	<section class="builder-layout">
		<header class="topbar">
			<a class="back-link" href="/">← Back</a>
			<h1>{heading}</h1>
		</header>

		<form method="POST" class="editor-card">
			<input type="hidden" name="entries" value={entriesJson} />

			<div class="puzzle-settings">
				<label>
					<span>{nameLabel}</span>
					<input class="text-input" name="title" bind:value={title} maxlength="60" />
				</label>
				<label>
					<span>Grid size</span>
					<input
						class="text-input number-input"
						name="size"
						type="number"
						min="5"
						max="20"
						value={size}
						onchange={(event) => resizeGrid(Number(event.currentTarget.value))}
					/>
				</label>
			</div>

			{#if form?.errors?.entries}
				<p class="error-msg">{form.errors.entries}</p>
			{/if}
			{#if form?.errors?.size}
				<p class="error-msg">{form.errors.size}</p>
			{/if}

			<div class="workbench">
				<section class="grid-stage" aria-label="Grid editor">
					<div
						bind:this={gridElement}
						class="crossword-grid"
						style={`--grid-size: ${size}`}
						onpointerleave={finishDrag}
						onpointermove={movePointer}
						onpointerup={finishDrag}
						role="application"
					>
						{#each Array.from({ length: size }) as _, row}
							{#each Array.from({ length: size }) as _, col}
								{@const used = isPlayableCell(entries, row, col) || Boolean(pending?.cells.some((cell) => cell.row === row && cell.col === col))}
								<button
									type="button"
									class="grid-cell"
									class:used
									class:selected={cellSelected(row, col)}
									class:conflict={cellConflict(row, col)}
									onpointerdown={(event) => beginDrag(row, col, event)}
									onpointerenter={() => moveDrag(row, col)}
								>
									<span class="cell-number">{cellNumber(row, col)}</span>
									<strong class="cell-letter">{cellLetter(row, col)}</strong>
								</button>
							{/each}
						{/each}
					</div>
				</section>

				<aside class="side-panel">
					{#if pending}
						<div class="draft-box">
							<h2>Slot {pending.length} kotak</h2>
							<p>{pending.direction === 'across' ? 'Mendatar' : 'Menurun'}, baris {pending.row + 1}, kolom {pending.col + 1}</p>
							<label>
								<span>Pertanyaan</span>
								<input class="text-input" bind:value={clue} />
							</label>
							<label>
								<span>Jawaban ({pending.length})</span>
								<input
									class="text-input answer-input"
									bind:value={answer}
									maxlength={pending.length}
									oninput={(event) => (answer = event.currentTarget.value.toUpperCase())}
								/>
							</label>
							{#if conflictMessage}
								<p class="warning-msg">{conflictMessage}</p>
							{/if}
							<div class="actions">
								<button class="btn-secondary" type="button" onclick={clearDraft}>Cancel</button>
								<button class="btn-primary" type="button" onclick={addEntry} disabled={!canAdd}>Add</button>
							</div>
						</div>
					{:else}
						<div class="hint-box">
							<h2>Drag grid</h2>
							<p>Tarik garis mendatar atau menurun untuk membuat slot soal.</p>
						</div>
					{/if}

					<div class="entries-box">
						<h2>Soal ({entries.length})</h2>
						{#if entries.length === 0}
							<p class="muted">Belum ada soal.</p>
						{:else}
							<ol>
								{#each entries as entry}
									<li>
										<div>
											<strong>{entry.number}. {entry.direction === 'across' ? 'Mendatar' : 'Menurun'}</strong>
											<span>{entry.answer} · {entry.clue}</span>
										</div>
										<button type="button" class="remove-btn" onclick={() => removeEntry(entry.id)}>Remove</button>
									</li>
								{/each}
							</ol>
						{/if}
					</div>

					<button class="btn-primary start-btn" disabled={!canStart}>{submitLabel}</button>
				</aside>
			</div>
		</form>
	</section>
</main>
