/** Shared formatters for the ops room: every surface reads the same numbers
 * the same way, so a value on the globe matches its row in the queue. */

/** Confidence arrives as 0–1 or 0–100 depending on the producer. */
export function confidencePct(value: number): number {
	if (!Number.isFinite(value)) return 0;
	return Math.round(value <= 1 ? value * 100 : value);
}

export function formatConfidence(value: number): string {
	return `${confidencePct(value)}%`;
}

/** The PRD's verification rail: below 85% is an ambiguity card, not an alert. */
export function isAmbiguous(value: number): boolean {
	return confidencePct(value) < 85;
}

export function formatNumber(value: number, digits = 0): string {
	if (!Number.isFinite(value)) return "—";
	return value.toLocaleString("en-US", {
		minimumFractionDigits: digits,
		maximumFractionDigits: digits,
	});
}

export function formatDecimal(value: number, digits = 2): string {
	if (!Number.isFinite(value)) return "—";
	return value.toFixed(digits);
}

/** Compact, human-readable value for evidence rows. */
export function formatEvidence(value: unknown): string {
	if (value === null || value === undefined) return "—";
	if (typeof value === "number") {
		return Number.isInteger(value) ? formatNumber(value) : formatDecimal(value, 2);
	}
	if (typeof value === "boolean") return value ? "yes" : "no";
	if (typeof value === "string") return value;
	if (Array.isArray(value)) return value.map(formatEvidence).join(" · ");
	if (typeof value === "object") {
		return Object.entries(value as Record<string, unknown>)
			.map(([k, v]) => `${humanKey(k)} ${formatEvidence(v)}`)
			.join(" · ");
	}
	return String(value);
}

/** `z_score` → `Z score`, `receipt_id` → `Receipt id`. */
export function humanKey(key: string): string {
	const words = key.replace(/[_-]+/g, " ").trim();
	return words.charAt(0).toUpperCase() + words.slice(1);
}

export function shortHash(hash: string, length = 10): string {
	if (!hash) return "—";
	return hash.length <= length ? hash : `${hash.slice(0, length)}…`;
}

export function shortId(id: string, length = 8): string {
	return shortHash(id, length);
}

/** `12s ago`, `4m ago`, `3h ago`, `2d ago`; absolute date past a week. */
export function timeAgo(iso: string | null | undefined): string {
	if (!iso) return "—";
	const then = new Date(iso).getTime();
	if (Number.isNaN(then)) return iso;
	const seconds = Math.round((Date.now() - then) / 1000);
	if (seconds < 0) return "just now";
	if (seconds < 60) return `${seconds}s ago`;
	const minutes = Math.round(seconds / 60);
	if (minutes < 60) return `${minutes}m ago`;
	const hours = Math.round(minutes / 60);
	if (hours < 24) return `${hours}h ago`;
	const days = Math.round(hours / 24);
	if (days < 7) return `${days}d ago`;
	return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export function hostOf(url: string): string {
	if (!url) return "internal";
	try {
		return new URL(url, window.location.origin).host;
	} catch {
		return url;
	}
}

/** Bbox centroid for a watch region; null when the shape is not a bbox. */
export function regionCentroid(region: unknown): [number, number] | null {
	if (typeof region !== "object" || region === null) return null;
	const coords = (region as { coords?: unknown }).coords;
	if (!Array.isArray(coords) || coords.length !== 4) return null;
	const [minLon, minLat, maxLon, maxLat] = coords.map(Number);
	if ([minLon, minLat, maxLon, maxLat].some((n) => !Number.isFinite(n))) return null;
	return [(minLon + maxLon) / 2, (minLat + maxLat) / 2];
}

/** `[24, -12.5, 30, -8]` → `24.0, -12.5 → 30.0, -8.0`. */
export function regionLabel(region: unknown): string {
	if (typeof region !== "object" || region === null) return "—";
	const coords = (region as { coords?: unknown }).coords;
	if (!Array.isArray(coords) || coords.length !== 4) return "—";
	const nums = coords.map(Number);
	if (nums.some((n) => !Number.isFinite(n))) return "—";
	const [a, b, c, d] = nums;
	return `${a.toFixed(1)}, ${b.toFixed(1)} → ${c.toFixed(1)}, ${d.toFixed(1)}`;
}
