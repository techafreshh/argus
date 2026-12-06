import { useEffect, useMemo, useState } from "react";
import {
	isAuthError,
	listReceipts,
	type AlertItem,
	type Receipt,
	type Watch,
} from "@/api";
import { GitHubSignInCta } from "@/components/app-shared";
import {
	confidencePct,
	formatConfidence,
	formatEvidence,
	hostOf,
	humanKey,
	isAmbiguous,
	regionLabel,
	shortHash,
	timeAgo,
} from "@/lib/format";

/** One alert, fully explained: confidence against the 85% gate, watch context,
 * evidence rows, the tool-call receipts behind them, and the human decision. */
export function AlertDetail({
	alert,
	watch,
	onApprove,
	onReject,
	onClose,
}: {
	alert: AlertItem;
	watch?: Watch;
	onApprove: (alert: AlertItem) => Promise<void>;
	onReject: (alert: AlertItem) => Promise<void>;
	onClose?: () => void;
}) {
	const [receipts, setReceipts] = useState<Receipt[] | null>(null);
	const [busy, setBusy] = useState<"approve" | "reject" | null>(null);
	const [note, setNote] = useState("");
	const ambiguous = isAmbiguous(alert.confidence);
	const queued = alert.status === "queued";

	useEffect(() => {
		let alive = true;
		setReceipts(null);
		listReceipts(alert.watch_id)
			.then((rows) => {
				if (alive) setReceipts(rows);
			})
			.catch(() => {
				if (alive) setReceipts([]);
			});
		return () => {
			alive = false;
		};
	}, [alert.id, alert.watch_id]);

	const evidence = useMemo(() => Object.entries(alert.evidence ?? {}), [alert.evidence]);

	const decide = async (kind: "approve" | "reject") => {
		setBusy(kind);
		setNote("");
		try {
			await (kind === "approve" ? onApprove(alert) : onReject(alert));
		} catch (err) {
			setNote(
				isAuthError(err)
					? "Sign in with GitHub to decide alerts."
					: err instanceof Error
						? err.message
						: String(err),
			);
		} finally {
			setBusy(null);
		}
	};

	return (
		<article
			className={`alert-detail${ambiguous ? " alert-detail--ambiguous" : ""}`}
			aria-label="alert detail"
			data-testid={`detail-${alert.id}`}
		>
			<header className="alert-detail__head">
				<div>
					<p className="eyebrow">
						{alert.status} · {timeAgo(alert.created_at)}
					</p>
					<h3>{alert.title}</h3>
				</div>
				{onClose && (
					<button type="button" className="btn btn--quiet btn--sm" onClick={onClose}>
						Close
					</button>
				)}
			</header>

			<div className="confidence">
				<div className="confidence__row">
					<span className="confidence__label">
						{ambiguous ? "Ambiguity — below the 85% gate" : "Confidence — clears the gate"}
					</span>
					<span className={`confidence__value${ambiguous ? " confidence__value--low" : ""}`}>
						{formatConfidence(alert.confidence)}
					</span>
				</div>
				<div className="confidence__track" aria-hidden="true">
					<span
						className={`confidence__fill${ambiguous ? " confidence__fill--low" : ""}`}
						style={{ width: `${Math.max(2, confidencePct(alert.confidence))}%` }}
					/>
					<span className="confidence__gate" title="85% verification gate" />
				</div>
				{ambiguous && (
					<p className="confidence__note">
						Precision over recall: this stays an ambiguity card unless independent sources
						raise it over 85%.
					</p>
				)}
			</div>

			<dl className="kv">
				<div className="kv__row">
					<dt>Watch</dt>
					<dd>{watch?.name ?? alert.watch_id}</dd>
				</div>
				{watch && (
					<div className="kv__row">
						<dt>Question</dt>
						<dd>{watch.question}</dd>
					</div>
				)}
				{watch && (
					<div className="kv__row">
						<dt>Region</dt>
						<dd className="font-mono">{regionLabel(watch.region)}</dd>
					</div>
				)}
				<div className="kv__row">
					<dt>Alert</dt>
					<dd className="font-mono">{alert.id}</dd>
				</div>
				{watch?.template && (
					<div className="kv__row">
						<dt>Template</dt>
						<dd>
							<span className="beui-chip">{watch.template}</span>
						</dd>
					</div>
				)}
			</dl>

			<section className="detail-section" aria-label="evidence">
				<h4 className="eyebrow">Evidence</h4>
				{evidence.length === 0 ? (
					<p className="note">No evidence rows on this alert.</p>
				) : (
					<ul className="evidence-list">
						{evidence.map(([key, value]) => (
							<li key={key} className="evidence-list__row">
								<span className="evidence-list__key">{humanKey(key)}</span>
								<span className="evidence-list__value">{formatEvidence(value)}</span>
							</li>
						))}
					</ul>
				)}
			</section>

			<section className="detail-section" aria-label="receipts">
				<h4 className="eyebrow">Receipts</h4>
				{receipts === null ? (
					<p className="note">Loading receipts…</p>
				) : receipts.length === 0 ? (
					<p className="note">No tool receipts recorded for this watch.</p>
				) : (
					<ol className="receipt-list">
						{receipts.map((r) => (
							<li key={r.id} className="receipt-list__row">
								<span className="receipt-list__tool">{r.tool}</span>
								<span className="receipt-list__meta">
									<a href={r.source_url} target="_blank" rel="noreferrer">
										{hostOf(r.source_url)}
									</a>
									<span className="font-mono" title={r.data_hash}>
										{shortHash(r.data_hash)}
									</span>
									<span>{r.tokens ?? r.token_usage} tokens</span>
								</span>
							</li>
						))}
					</ol>
				)}
			</section>

			{note && (
				<p className="note note--error" role="alert">
					{note}
				</p>
			)}
			{isAuthError(note) && <GitHubSignInCta next="/app/alerts" />}

			<footer className="alert-detail__actions">
				<button
					type="button"
					className="btn btn--primary"
					disabled={!queued || busy !== null}
					onClick={() => void decide("approve")}
				>
					{busy === "approve" ? "Approving…" : "Approve & file"}
				</button>
				<button
					type="button"
					className="btn btn--danger"
					disabled={!queued || busy !== null}
					onClick={() => void decide("reject")}
				>
					{busy === "reject" ? "Rejecting…" : "Reject"}
				</button>
				<span className="note">
					{queued ? "Nothing ships without this decision." : `Decided · ${alert.status}`}
				</span>
			</footer>
		</article>
	);
}
