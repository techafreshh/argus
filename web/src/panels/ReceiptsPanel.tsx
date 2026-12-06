import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { listReceipts, listWatches, type Receipt, type Watch } from "../api";
import { PageHeader } from "../shell/page-header";
import { Card } from "../beui";
import { hostOf, shortHash, timeAgo } from "@/lib/format";

type SortKey = "tool" | "source" | "hash" | "tokens" | "time";

function sortKeyOf(r: Receipt, key: SortKey): string | number {
	if (key === "tool") return r.tool ?? "";
	if (key === "source") return r.source_url ?? "";
	if (key === "hash") return r.data_hash ?? "";
	if (key === "time") return r.created_at ?? "";
	const t = r.tokens ?? r.token_usage ?? 0;
	return typeof t === "number" ? t : Number(t) || 0;
}

function paramsSummary(params: Record<string, unknown>): string {
	const entries = Object.entries(params ?? {});
	if (entries.length === 0) return "—";
	return entries
		.slice(0, 3)
		.map(([key, value]) => `${key}=${typeof value === "object" ? "…" : String(value)}`)
		.join("  ");
}

function CopyButton({ value, label }: { value: string; label: string }) {
	const [copied, setCopied] = useState(false);
	const copy = async () => {
		try {
			await navigator.clipboard.writeText(value);
			setCopied(true);
			window.setTimeout(() => setCopied(false), 1200);
		} catch {
			/* clipboard denied: the title attr still exposes the value */
		}
	};
	return (
		<button
			type="button"
			className="copy-btn"
			title={value}
			aria-label={`copy ${label}`}
			onClick={() => void copy()}
		>
			{copied ? "copied" : "copy"}
		</button>
	);
}

/** Per-watch receipt trail: pick a watch, then audit every tool call. */
export default function ReceiptsPanel() {
	const navigate = useNavigate();
	const [watches, setWatches] = useState<Watch[] | null>(null);
	const [watchId, setWatchId] = useState(
		() => new URLSearchParams(window.location.search).get("watch") ?? "",
	);
	const [entries, setEntries] = useState<Receipt[] | null>(null);
	const [note, setNote] = useState("");
	const [loading, setLoading] = useState(false);
	const [query, setQuery] = useState("");
	const [sortKey, setSortKey] = useState<SortKey>("time");
	const [sortDir, setSortDir] = useState<1 | -1>(-1);
	const [expanded, setExpanded] = useState<Record<string, boolean>>({});

	const load = useCallback(async (id: string) => {
		if (!id) return;
		setLoading(true);
		setNote("");
		try {
			setEntries(await listReceipts(id));
		} catch (err) {
			setEntries(null);
			setNote(`Receipts unavailable — ${err instanceof Error ? err.message : String(err)}`);
		} finally {
			setLoading(false);
		}
	}, []);

	useEffect(() => {
		let alive = true;
		listWatches()
			.then((rows) => {
				if (!alive) return;
				setWatches(rows);
				if (!watchId && rows.length > 0) setWatchId(rows[0].id);
			})
			.catch((err) => {
				if (alive) {
					setWatches([]);
					setNote(
						`Could not load watches — ${err instanceof Error ? err.message : String(err)}`,
					);
				}
			});
		return () => {
			alive = false;
		};
		// The first watch only seeds the picker; later choices are user-driven.
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, []);

	useEffect(() => {
		if (!watchId) return;
		window.history.replaceState(null, "", `/app/receipts?watch=${encodeURIComponent(watchId)}`);
		void load(watchId);
	}, [watchId, load]);

	const toggleSort = (key: SortKey) => {
		if (key === sortKey) {
			setSortDir((d) => (d === 1 ? -1 : 1));
		} else {
			setSortKey(key);
			setSortDir(key === "time" ? -1 : 1);
		}
	};

	const sorted = useMemo(() => {
		if (!entries) return null;
		const needle = query.trim().toLowerCase();
		const rows = entries.filter((entry) => {
			if (!needle) return true;
			return `${entry.tool} ${entry.source_url} ${entry.data_hash} ${JSON.stringify(entry.params)}`
				.toLowerCase()
				.includes(needle);
		});
		return [...rows].sort((a, b) => {
			const va = sortKeyOf(a, sortKey);
			const vb = sortKeyOf(b, sortKey);
			if (typeof va === "number" && typeof vb === "number") return (va - vb) * sortDir;
			return String(va).localeCompare(String(vb)) * sortDir;
		});
	}, [entries, query, sortKey, sortDir]);

	const arrow = (key: SortKey) => (sortKey === key ? (sortDir === 1 ? " ↑" : " ↓") : "");
	const watch = watches?.find((entry) => entry.id === watchId) ?? null;
	const totalTokens = (entries ?? []).reduce(
		(sum, entry) => sum + Number(entry.tokens ?? entry.token_usage ?? 0),
		0,
	);
	const toolCount = new Set((entries ?? []).map((entry) => entry.tool)).size;

	return (
		<div className="page">
			<PageHeader
				title="Receipts"
				blurb="Claims are audit trails — every tool call logs where its data came from."
			/>

			{note && <p className="note note--error">{note}</p>}

			<Card label="receipts">
				<section aria-label="receipts" className="browse">
					<header className="browse__head">
						<label className="field browse__picker">
							<span className="field-label">Watch</span>
							<select
								className="input"
								aria-label="receipts watch id"
								value={watchId}
								onChange={(event) => setWatchId(event.target.value)}
							>
								{watches === null && <option value="">Loading watches…</option>}
								{watches !== null && watches.length === 0 && (
									<option value="">No watches yet</option>
								)}
								{watches?.map((entry) => (
									<option key={entry.id} value={entry.id}>
										{entry.name} · {entry.template} · {entry.id.slice(0, 8)}
									</option>
								))}
							</select>
						</label>
						<label className="field browse__search">
							<span className="field-label">Filter</span>
							<input
								className="input"
								type="search"
								aria-label="filter receipts"
								placeholder="tool, source, hash, params…"
								value={query}
								onChange={(event) => setQuery(event.target.value)}
							/>
						</label>
						<button
							type="button"
							className="btn btn--quiet"
							disabled={!watchId || loading}
							onClick={() => void load(watchId)}
						>
							{loading ? "Loading…" : "Reload"}
						</button>
					</header>

					{watches !== null && watches.length === 0 ? (
						<div className="empty-state">
							<p className="empty-state__title">No watches yet</p>
							<p className="empty-state__body">
								Receipts appear after the first watch runs. Add one to start the loop.
							</p>
							<button
								type="button"
								className="btn btn--primary"
								onClick={() => navigate("/app/watchlist")}
							>
								Add a watch
							</button>
						</div>
					) : (
						<>
							<div className="stat-row stat-row--compact">
								<div className="stat">
									<span className="stat-label">Receipts</span>
									<span className="stat-figure">{entries?.length ?? "—"}</span>
									<span className="stat-sub">{watch ? watch.name : "pick a watch"}</span>
								</div>
								<div className="stat">
									<span className="stat-label">Tools</span>
									<span className="stat-figure">{entries ? toolCount : "—"}</span>
									<span className="stat-sub">distinct calls</span>
								</div>
								<div className="stat">
									<span className="stat-label">Tokens</span>
									<span className="stat-figure">{entries ? totalTokens : "—"}</span>
									<span className="stat-sub">logged usage</span>
								</div>
								<div className="stat">
									<span className="stat-label">Latest</span>
									<span className="stat-figure stat-figure--small">
										{entries && entries.length > 0
											? timeAgo(
													[...entries]
														.map((entry) => entry.created_at)
														.sort()
														.at(-1),
												)
											: "—"}
									</span>
									<span className="stat-sub">tool call</span>
								</div>
							</div>

							{loading && <div className="skeleton skeleton--table" />}

							{!loading && entries !== null && entries.length === 0 && (
								<div className="empty-state">
									<p className="empty-state__title">No receipts yet</p>
									<p className="empty-state__body">
										Run this watch once and every acquisition lands here with its source,
										parameters and hash.
									</p>
									<button
										type="button"
										className="btn btn--quiet"
										onClick={() => navigate("/app/watchlist")}
									>
										Back to the watchlist
									</button>
								</div>
							)}

							{!loading && sorted !== null && sorted.length > 0 && (
								<div className="table-scroll">
									<table aria-label="table" className="data-table receipt-table">
										<thead>
											<tr>
												<th>
													<button type="button" onClick={() => toggleSort("tool")}>
														Tool{arrow("tool")}
													</button>
												</th>
												<th>
													<button type="button" onClick={() => toggleSort("source")}>
														Source{arrow("source")}
													</button>
												</th>
												<th>Params</th>
												<th>
													<button type="button" onClick={() => toggleSort("hash")}>
														Data hash{arrow("hash")}
													</button>
												</th>
												<th className="num">
													<button type="button" onClick={() => toggleSort("tokens")}>
														Tokens{arrow("tokens")}
													</button>
												</th>
												<th>
													<button type="button" onClick={() => toggleSort("time")}>
														When{arrow("time")}
													</button>
												</th>
												<th aria-label="expand" />
											</tr>
										</thead>
										<tbody>
											{sorted.map((r) => (
												<ReceiptRow
													key={r.id}
													receipt={r}
													expanded={Boolean(expanded[r.id])}
													onToggle={() =>
														setExpanded((prev) => ({ ...prev, [r.id]: !prev[r.id] }))
													}
												/>
											))}
										</tbody>
									</table>
								</div>
							)}
						</>
					)}
				</section>
			</Card>
		</div>
	);
}

function ReceiptRow({
	receipt,
	expanded,
	onToggle,
}: {
	receipt: Receipt;
	expanded: boolean;
	onToggle: () => void;
}) {
	return (
		<>
			<tr
				data-testid={`receipt-${receipt.id}`}
				className="receipt-row"
				onClick={onToggle}
				aria-expanded={expanded}
				tabIndex={0}
				onKeyDown={(event) => {
					if (event.key === "Enter" || event.key === " ") {
						event.preventDefault();
						onToggle();
					}
				}}
			>
				<td>
					<span className="receipt-tool">{receipt.tool}</span>
				</td>
				<td>
					{receipt.source_url ? (
						<a
							href={receipt.source_url}
							target="_blank"
							rel="noreferrer"
							onClick={(event) => event.stopPropagation()}
						>
							{hostOf(receipt.source_url)}
						</a>
					) : (
						<span className="receipt-params">internal</span>
					)}
				</td>
				<td>
					<span className="receipt-params" title={JSON.stringify(receipt.params, null, 2)}>
						{paramsSummary(receipt.params)}
					</span>
				</td>
				<td>
					<span className="font-mono" title={receipt.data_hash}>
						{shortHash(receipt.data_hash)}
					</span>
				</td>
				<td className="num">{receipt.tokens ?? receipt.token_usage}</td>
				<td className="receipt-when">{timeAgo(receipt.created_at)}</td>
				<td>
					<button
						type="button"
						className="row-toggle"
						aria-label={expanded ? "collapse receipt" : "expand receipt"}
						aria-expanded={expanded}
						onClick={(event) => {
							event.stopPropagation();
							onToggle();
						}}
					>
						{expanded ? "−" : "+"}
					</button>
				</td>
			</tr>
			{expanded && (
				<tr className="receipt-detail-row">
					<td colSpan={7}>
						<div className="receipt-detail" data-testid="tool-result">
							<div className="receipt-detail__grid">
								<span className="field-label">Receipt</span>
								<code>{receipt.id}</code>
								<span className="field-label">Watch</span>
								<code>{receipt.watch_id}</code>
								<span className="field-label">Source</span>
								<a href={receipt.source_url} target="_blank" rel="noreferrer">
									{receipt.source_url}
								</a>
								<span className="field-label">Data hash</span>
								<span className="receipt-hash">
									<code>{receipt.data_hash}</code>
									<CopyButton value={receipt.data_hash} label="data hash" />
								</span>
								<span className="field-label">Params</span>
								<pre className="dump">{JSON.stringify(receipt.params, null, 2)}</pre>
							</div>
						</div>
					</td>
				</tr>
			)}
		</>
	);
}
