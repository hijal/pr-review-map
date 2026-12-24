type Box = Pick<DOMRect, 'left' | 'right' | 'top' | 'bottom'>;

const COLUMN_GAP = 56;
const BEND = COLUMN_GAP / 2;
const ADJACENT_GAP = 28;

export function linePath(from: Box, to: Box, canvas: Box, laneOffset = 0) {
	const sameColumn = from.left < to.right && to.left < from.right;
	if (sameColumn) {
		const centerX = (from.left + from.right) / 2 - canvas.left;
		if (to.top >= from.bottom && to.top - from.bottom <= ADJACENT_GAP) {
			return `M ${centerX} ${from.bottom - canvas.top} V ${to.top - canvas.top}`;
		}
		if (from.top >= to.bottom && from.top - to.bottom <= ADJACENT_GAP) {
			return `M ${centerX} ${from.top - canvas.top} V ${to.bottom - canvas.top}`;
		}
	}

	const startY = from.top + (from.bottom - from.top) * 0.65 - canvas.top;
	const endY = to.top + (to.bottom - to.top) * 0.35 - canvas.top;

	const forward = sameColumn || from.right <= to.left;
	const startX = (forward ? from.right : from.left) - canvas.left;
	const endX = (sameColumn ? to.right : forward ? to.left : to.right) - canvas.left;

	const startBend = startX + (forward ? BEND : -BEND);
	const endBend = endX + (forward && !sameColumn ? -BEND : BEND);

	if (!sameColumn && Math.abs(endX - startX) > COLUMN_GAP * 1.5) {
		// Goes under the boxes in between, so it doesn't look connected to them
		const bottom = canvas.bottom - canvas.top - 2 - laneOffset;
		return `M ${startX} ${startY} H ${startBend} V ${bottom} H ${endBend} V ${endY} H ${endX}`;
	}
	return `M ${startX} ${startY} C ${startBend} ${startY}, ${endBend} ${endY}, ${endX} ${endY}`;
}

export function isLongLine(from: Box, to: Box) {
	const sameColumn = from.left < to.right && to.left < from.right;
	const forward = sameColumn || from.right <= to.left;
	const startX = forward ? from.right : from.left;
	const endX = sameColumn ? to.right : forward ? to.left : to.right;
	return !sameColumn && Math.abs(endX - startX) > COLUMN_GAP * 1.5;
}
