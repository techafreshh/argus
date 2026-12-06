/** Shared globe data shapes: one pin per alert, one footprint per watch.
 * Kept separate from both map implementations so neither renderer has to
 * import the other's heavy dependency. */

export interface IncidentPin {
	id: string;
	title: string;
	confidence: number;
	status: string;
	fresh: boolean;
	lng: number;
	lat: number;
}

export interface WatchFootprint {
	id: string;
	label: string;
	polygon: number[][][];
}
