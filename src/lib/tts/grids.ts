export type Direction = 'across' | 'down';

export type GridSlot = {
	id: string;
	number: number;
	direction: Direction;
	row: number;
	col: number;
	length: number;
};

export function cellKey(row: number, col: number) {
	return `${row}-${col}`;
}

export function cellSlotIds(slots: GridSlot[], row: number, col: number) {
	return slots
		.filter((slot) => {
			if (slot.direction === 'across') {
				return slot.row === row && col >= slot.col && col < slot.col + slot.length;
			}

			return slot.col === col && row >= slot.row && row < slot.row + slot.length;
		})
		.map((slot) => slot.id);
}

export function isPlayableCell(slots: GridSlot[], row: number, col: number) {
	return cellSlotIds(slots, row, col).length > 0;
}

export function slotCells(slot: GridSlot) {
	return Array.from({ length: slot.length }, (_, index) => ({
		row: slot.direction === 'across' ? slot.row : slot.row + index,
		col: slot.direction === 'across' ? slot.col + index : slot.col
	}));
}
