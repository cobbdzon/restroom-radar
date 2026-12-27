import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight } from "lucide-react";
import {
	type CSSProperties,
	type FormEvent,
	useEffect,
	useRef,
	useState,
} from "react";
import cardStyles from "../assets/styles/restroomCard.module.css";
import detailStyles from "../assets/styles/restroomDetail.module.css";
import filterStyles from "../assets/styles/filterSidebar.module.css";
import pageStyles from "../assets/styles/page.module.css";
import { TitleBlock } from "../components/TitleBlock";
import { DESIGN_SPEC } from "../design/spec";
import { BUILDING_META } from "../features/restrooms/buildingMeta";
import { PoopMeter } from "../features/restrooms/components/PoopMeter";
import { DimensionRatings } from "../features/restrooms/directory/components/DimensionRatings";
import {
	overallRating,
	scoreTier,
} from "../features/restrooms/directory/directoryLogic";
import { directoryLinkSearch } from "../features/restrooms/directory/searchParams";
import { MOCK_RESTROOMS } from "../features/restrooms/mock";
import {
	DIMENSION_LABELS,
	GENDER_LABELS,
	type RatingDimension,
	RATING_DIMENSIONS,
	type Restroom,
	RESTROOM_TAGS,
	TAG_LABELS,
} from "../features/restrooms/types";

export const Route = createFileRoute("/restroom/$restroomId")({
	component: RestroomOverview,
});

const TAG_ORDER = [...RESTROOM_TAGS].sort((a, b) =>
	TAG_LABELS[a].localeCompare(TAG_LABELS[b]),
);
const POOP_BURST = [1, 2, 3, 4, 5, 6, 7] as const;

const SCORE_TONE_CLASS = {
	high: cardStyles.scoreHigh,
	mid: cardStyles.scoreMid,
	low: cardStyles.scoreLow,
} as const;

type RatingDraft = Record<RatingDimension, number>;

const DEFAULT_DRAFT: RatingDraft = {
	cleanliness: 3,
	smell: 3,
	privacy: 3,
	comfort: 3,
	accessibility: 3,
};

function restroomSubtitle(restroom: Restroom): string {
	const building = BUILDING_META[restroom.building].label;
	const gender = GENDER_LABELS[restroom.gender];
	return `${building}, floor ${restroom.floor} · ${gender} restroom`;
}

function NotFound({ restroomId }: { restroomId: string }) {
	return (
		<main className={pageStyles.page}>
			<TitleBlock
				sheet="05"
				title="Room code not found"
				lede="That room code is not in the sample directory. Pick a building from the directory to keep looking."
				meta={[{ label: "Room code", value: restroomId }]}
			/>
			<div className={pageStyles.layout}>
				<div className={pageStyles.prose}>
					<div className={pageStyles.note}>
						<strong>Check the directory.</strong> Room codes look like MA302
						or WM301, and the directory lists every restroom in the demo.
					</div>
					<div className={pageStyles.actions}>
						<Link
							to="/directory"
							search={directoryLinkSearch()}
							className={pageStyles.primaryAction}
						>
							Open the directory
							<ArrowRight aria-hidden="true" />
						</Link>
					</div>
				</div>
			</div>
		</main>
	);
}

function RestroomOverview() {
	const { restroomId } = Route.useParams();
	const restroom = MOCK_RESTROOMS.find(
		(item) => item.restroomId === restroomId,
	);

	const [scores, setScores] = useState<RatingDraft>(DEFAULT_DRAFT);
	const [displayName, setDisplayName] = useState("");
	const [comment, setComment] = useState("");
	const [toast, setToast] = useState<string | null>(null);
	const [burstKey, setBurstKey] = useState(0);
	const toastTimer = useRef<number | undefined>(undefined);

	useEffect(() => {
		return () => window.clearTimeout(toastTimer.current);
	}, []);

	if (!restroom) {
		return <NotFound restroomId={restroomId} />;
	}

	const building = BUILDING_META[restroom.building];
	const rating = restroom.ratings === null ? null : overallRating(restroom);
	const toneClass = rating === null ? "" : SCORE_TONE_CLASS[scoreTier(rating)];
	const tags = TAG_ORDER.filter((tag) => restroom.tags.includes(tag));
	const { min, max, step } = DESIGN_SPEC.ratingScale;
	const draftRating =
		RATING_DIMENSIONS.reduce((sum, dimension) => sum + scores[dimension], 0) /
		RATING_DIMENSIONS.length;

	const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		setToast("Demo only — this rating was not saved.");
		setBurstKey((key) => key + 1);
		window.clearTimeout(toastTimer.current);
		toastTimer.current = window.setTimeout(() => setToast(null), 5000);
	};

	return (
		<main className={pageStyles.page}>
			<TitleBlock
				sheet="05"
				title={restroom.name}
				lede={restroomSubtitle(restroom)}
				meta={[
					{ label: "Room code", value: restroom.restroomId },
					{ label: "Building", value: building.label },
					{ label: "Floor", value: restroom.floor },
					{ label: "Restroom type", value: GENDER_LABELS[restroom.gender] },
				]}
			/>

			<div className={detailStyles.wrap}>
				<article
					className={detailStyles.overviewCard}
					aria-labelledby="details-title"
				>
					<header className={detailStyles.cardHead}>
						<div>
							<p className={detailStyles.eyebrow}>
								Restroom overview · {restroom.restroomId}
							</p>
							<h2 id="details-title" className={detailStyles.cardTitle}>
								{restroom.name}
							</h2>
						</div>
						<div className={detailStyles.scoreSummary}>
							{rating !== null ? (
								<>
									<div className={detailStyles.scoreLine}>
										<span
											className={`${cardStyles.scoreBox} ${cardStyles.scoreBoxLarge} ${toneClass}`}
											aria-hidden="true"
										>
											<span
												className={cardStyles.scorePoop}
												aria-hidden="true"
											>
												💩
											</span>
											<strong className={cardStyles.scoreValue}>
												{rating.toFixed(1)}
											</strong>
											<span className={cardStyles.scoreOut} aria-hidden="true">
												/5
											</span>
										</span>
										<span
											className={`${cardStyles.scoreReviews} ${cardStyles.scoreReviewsLarge}`}
										>
											{restroom.reviewCount}{" "}
											{restroom.reviewCount === 1 ? "review" : "reviews"}
										</span>
									</div>
									<PoopMeter rating={rating} size="lg" />
								</>
							) : (
								<span className={cardStyles.scoreNew}>New</span>
							)}
						</div>
					</header>

					<div className={detailStyles.cardBody}>
						<section className={detailStyles.block}>
							<h3 className={detailStyles.blockTitle}>Score breakdown</h3>
							{restroom.ratings !== null ? (
								<DimensionRatings ratings={restroom.ratings} />
							) : (
								<p className={detailStyles.emptyCopy}>
									No student ratings yet.
								</p>
							)}
							<p className={detailStyles.sampleNote}>
								<strong>Sample data.</strong> Ratings in this demo are
								placeholders while the review flow is being built.
							</p>
						</section>

						<section className={detailStyles.block}>
							<h3 className={detailStyles.blockTitle}>Amenities &amp; access</h3>
							{tags.length > 0 ? (
								<ul className={cardStyles.tagList} aria-label="Amenities">
									{tags.map((tag) => (
										<li key={tag} className={cardStyles.tag}>
											{TAG_LABELS[tag]}
										</li>
									))}
								</ul>
							) : (
								<p className={detailStyles.emptyCopy}>
									No amenities are listed for this restroom.
								</p>
							)}
							<dl className={`${detailStyles.factsList} ${detailStyles.amenityFacts}`}>
								<div>
									<dt>Stalls</dt>
									<dd>{restroom.stallCount}</dd>
								</div>
								<div>
									<dt>PWD access</dt>
									<dd>{restroom.isPwdAccessible ? "Yes" : "No"}</dd>
								</div>
							</dl>
						</section>
					</div>

					<footer className={detailStyles.cardFoot}>
						<Link
							to="/directory"
							search={directoryLinkSearch()}
							className={detailStyles.backLink}
						>
							<ArrowLeft aria-hidden="true" />
							Back to directory
						</Link>
						<span>{restroom.restroomId} · Mapúa Intramuros</span>
					</footer>
				</article>

				<section
					className={detailStyles.reviewSection}
					aria-labelledby="rate-restroom-title"
				>
					<h2 id="rate-restroom-title">Rate this restroom</h2>
					<p className={detailStyles.reviewLede}>
						Score each part of the visit from {min} to {max}. This is a demo
						form: you can submit it, but the rating will not be stored yet.
					</p>
					<form className={detailStyles.form} onSubmit={handleSubmit}>
						<div className={detailStyles.draftSummary}>
							<div>
								<span className={detailStyles.draftLabel}>
									Live draft overall
								</span>
								<strong className={detailStyles.draftScore}>
									{draftRating.toFixed(1)} / 5
								</strong>
							</div>
							<PoopMeter rating={draftRating} size="lg" />
						</div>

						<fieldset className={detailStyles.fieldset}>
							<legend className={detailStyles.label}>Category scores</legend>
							<div className={detailStyles.ratingList}>
								{RATING_DIMENSIONS.map((dimension) => {
									const id = `rating-${dimension}`;
									const value = scores[dimension];
									const fill = ((value - min) / (max - min)) * 100;
									return (
										<div key={dimension} className={detailStyles.ratingRow}>
											<label
												className={detailStyles.ratingLabel}
												htmlFor={id}
											>
												{DIMENSION_LABELS[dimension]}
											</label>
											<input
												id={id}
												type="range"
												className={filterStyles.slider}
												min={min}
												max={max}
												step={step}
												value={value}
												aria-valuetext={`${value.toFixed(1)} out of ${max}`}
												style={
													{ "--fill": `${fill}%` } as CSSProperties
												}
												onChange={(event) =>
													setScores((previous) => ({
														...previous,
														[dimension]: Number(event.target.value),
													}))
												}
											/>
											<span
												className={detailStyles.ratingValue}
												aria-hidden="true"
											>
												{value.toFixed(1)}
											</span>
										</div>
									);
								})}
							</div>
						</fieldset>

						<div className={detailStyles.field}>
							<label className={detailStyles.label} htmlFor="review-name">
								Display name
							</label>
							<input
								id="review-name"
								type="text"
								className={detailStyles.input}
								value={displayName}
								autoComplete="nickname"
								placeholder="Optional"
								onChange={(event) => setDisplayName(event.target.value)}
							/>
						</div>

						<div className={detailStyles.field}>
							<label className={detailStyles.label} htmlFor="review-comment">
								Comments
							</label>
							<textarea
								id="review-comment"
								className={detailStyles.textarea}
								value={comment}
								placeholder="What stood out at the door?"
								onChange={(event) => setComment(event.target.value)}
							/>
						</div>

						<div className={detailStyles.submitRow}>
							<button type="submit" className={detailStyles.submit}>
								Submit rating
							</button>
							{burstKey > 0 && (
								<div
									key={burstKey}
									className={detailStyles.poopBurst}
									aria-hidden="true"
								>
									{POOP_BURST.map((particle) => (
										<span
											key={particle}
											className={detailStyles.poopParticle}
										>
											💩
										</span>
									))}
								</div>
							)}
						</div>
					</form>
				</section>
			</div>

			<div
				className={`${detailStyles.toast}${toast ? ` ${detailStyles.toastVisible}` : ""}`}
				role="status"
				aria-live="polite"
				aria-atomic="true"
			>
				{toast && (
					<>
						<span>{toast}</span>
						<button
							type="button"
							className={detailStyles.toastDismiss}
							onClick={() => setToast(null)}
						>
							Dismiss
						</button>
					</>
				)}
			</div>
		</main>
	);
}
