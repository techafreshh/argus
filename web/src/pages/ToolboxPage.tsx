import { useEffect, useMemo, useState } from "react";
import { getToolbox, type ToolboxSource } from "../api";
import { PageHeader } from "../shell/page-header";

function errText(err: unknown): string {
	return err instanceof Error ? err.message : String(err);
}

function statusClass(status: string): string {
	if (status === "live") return "toolkit-dot toolkit-dot--live";
	if (status === "offline") return "toolkit-dot toolkit-dot--offline";
	return "toolkit-dot toolkit-dot--stale";
}

function SourceRow({ source }: { source: ToolboxSource }) {
	return (
		<li className="toolkit-row" data-testid={`source-${source.id}`}>
			<span className={statusClass(source.status)} aria-label={`source status ${source.status}`} />
			<div className="toolkit-main">
				<span className="toolkit-name">
					<a href={source.url} target="_blank" rel="noreferrer">
						{source.name}
					</a>
				</span>
				<span className="toolkit-coverage">{source.coverage}</span>
			</div>
			<span className="beui-chip">{source.kind}</span>
			<span className="beui-chip">{source.cadence}</span>
			{source.used_by.filter((tool) => tool !== "__freeform__").length > 0 && (
				<span className="toolkit-usedby">
					{source.used_by
						.filter((tool) => tool !== "__freeform__")
						.map((tool) => (
							<span key={tool} className="beui-chip chip-recipe">
								{tool}
							</span>
						))}
				</span>
			)}
			{source.used_by.includes("__freeform__") && (
				<span className="beui-chip chip-recipe">freeform geocoding</span>
			)}
		</li>
	);
}

/** The toolbox: the curated public-data registry ARGUS can reach right now. */
export default function ToolboxPage() {
	const [sources, setSources] = useState<ToolboxSource[] | null>(null);
	const [note, setNote] = useState("");
	const [query, setQuery] = useState("");
	const [kind, setKind] = useState("all");
	const [status, setStatus] = useState("all");

	useEffect(() => {
		let alive = true;
		getToolbox()
			.then((rows) => {
				if (alive) setSources(rows);
			})
			.catch((err) => {
				if (alive) setNote(`Toolbox unavailable — ${errText(err)}`);
			});
		return () => {
			alive = false;
		};
	}, []);

	const kinds = useMemo(
		() => ["all", ...Array.from(new Set((sources ?? []).map((source) => source.kind)))],
		[sources],
	);

	const visible = useMemo(() => {
		const needle = query.trim().toLowerCase();
		return (sources ?? [])
			.filter((source) => kind === "all" || source.kind === kind)
			.filter((source) => status === "all" || source.status === status)
			.filter((source) => {
				if (!needle) return true;
				return `${source.name} ${source.coverage} ${source.kind} ${source.used_by.join(" ")}`
					.toLowerCase()
					.includes(needle);
			});
	}, [sources, kind, status, query]);

	const live = sources?.filter((source) => source.status === "live").length ?? 0;
	const offline = sources?.filter((source) => source.status !== "live").length ?? 0;

	return (
		<div className="page">
			<PageHeader
				title="Toolbox"
				blurb="The curated public-data registry behind the cookbook — probed live, receipts for every use."
			/>
			{note && <p className="note note--error">{note}</p>}

			<div className="stat-row stat-row--compact">
				<div className="stat">
					<span className="stat-label">Reachable</span>
					<span className="stat-figure stat-figure--accent">{live}</span>
					<span className="stat-sub">of {sources?.length ?? "—"} sources</span>
				</div>
				<div className="stat">
					<span className="stat-label">Degraded</span>
					<span className="stat-figure">{offline}</span>
					<span className="stat-sub">offline or stale</span>
				</div>
				<div className="stat">
					<span className="stat-label">Kinds</span>
					<span className="stat-figure">{Math.max(0, kinds.length - 1)}</span>
					<span className="stat-sub">satellite, climate, news…</span>
				</div>
				<div className="stat">
					<span className="stat-label">Showing</span>
					<span className="stat-figure">{visible.length}</span>
					<span className="stat-sub">filtered rows</span>
				</div>
			</div>

			<p className="note" data-testid="toolbox-summary">
				{live} of {sources?.length ?? 0} sources reachable
				{sources && sources.length > 0 ? ` · ${sources.length - live} need attention` : ""}
			</p>

			<div className="toolbox-controls">
				<input
					className="input"
					type="search"
					aria-label="filter sources"
					placeholder="Filter sources by name, coverage or recipe…"
					value={query}
					onChange={(event) => setQuery(event.target.value)}
				/>
				<label className="field">
					<span className="field-label">Kind</span>
					<select
						className="input"
						aria-label="filter by kind"
						value={kind}
						onChange={(event) => setKind(event.target.value)}
					>
						{kinds.map((entry) => (
							<option key={entry} value={entry}>
								{entry === "all" ? "All kinds" : entry}
							</option>
						))}
					</select>
				</label>
				<label className="field">
					<span className="field-label">Status</span>
					<select
						className="input"
						aria-label="filter by status"
						value={status}
						onChange={(event) => setStatus(event.target.value)}
					>
						<option value="all">All status</option>
						<option value="live">Live</option>
						<option value="stale">Stale</option>
						<option value="offline">Offline</option>
					</select>
				</label>
			</div>

			{sources === null && !note && (
				<ul className="toolkit-list" aria-label="toolbox-sources">
					{[0, 1, 2].map((key) => (
						<li key={key} className="skeleton skeleton--row" />
					))}
				</ul>
			)}

			{sources !== null && sources.length === 0 && (
				<div className="empty-state">
					<p className="empty-state__title">No sources registered</p>
					<p className="empty-state__body">
						The toolbox is the planner's public-data registry; add sources with the cookbook.
					</p>
				</div>
			)}

			{sources !== null && sources.length > 0 && visible.length === 0 && (
				<div className="empty-state">
					<p className="empty-state__title">No sources match that filter</p>
					<p className="empty-state__body">Clear the search or widen the kind/status filters.</p>
				</div>
			)}

			<ul className="toolkit-list" aria-label="toolbox-sources">
				{visible.map((source) => (
					<SourceRow key={source.id} source={source} />
				))}
			</ul>
		</div>
	);
}
