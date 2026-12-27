import { Accessibility } from "lucide-react";
import type { CSSProperties } from "react";
import styles from "../../../../assets/styles/restroomCard.module.css";
import { BUILDING_META } from "../../buildingMeta";
import {
	type Restroom,
	RESTROOM_TAGS,
	TAG_LABELS,
} from "../../types";
import { overallRating, scoreTier } from "../directoryLogic";
import { DimensionRatings } from "./DimensionRatings";

const POOP_METER = [1, 2, 3, 4, 5] as const;
const TAG_ORDER = [...RESTROOM_TAGS].sort((a, b) =>
	TAG_LABELS[a].localeCompare(TAG_LABELS[b]),
);
const SCORE_TONE_CLASS = {
	high: styles.scoreHigh,
	mid: styles.scoreMid,
	low: styles.scoreLow,
} as const;

export function RestroomCard({ restroom }: { restroom: Restroom }) {
	const rating = restroom.ratings === null ? null : overallRating(restroom);
	const tags = TAG_ORDER.filter((tag) => restroom.tags.includes(tag));
	const building = BUILDING_META[restroom.building];

	return (
		<article
			className={styles.card}
			style={{ "--building": building.color } as CSSProperties}
		>
			<div className={styles.plateTop}>
				<span className={styles.plateCode}>{restroom.restroomId}</span>
			</div>

			<div className={styles.cardBody}>
				<div className={styles.cardHead}>
					<div className={styles.identity}>
						<h2 className={styles.cardTitle}>{restroom.name}</h2>
						<p className={styles.cardMeta}>
							<span>
								{restroom.stallCount}{" "}
								{restroom.stallCount === 1 ? "stall" : "stalls"}
							</span>
							<span
								className={
									restroom.isPwdAccessible ? styles.pwd : styles.pwdOff
								}
							>
								<Accessibility aria-hidden="true" />
								{restroom.isPwdAccessible ? "PWD accessible" : "No PWD access"}
							</span>
						</p>
					</div>
					<div className={styles.scoreCol}>
						{rating !== null ? (
							<>
								<span
									className={`${styles.scoreBox} ${SCORE_TONE_CLASS[scoreTier(rating)]}`}
									aria-hidden="true"
								>
									<span className={styles.scorePoop}>💩</span>
									<strong className={styles.scoreValue}>
										{rating.toFixed(1)}
									</strong>
									<span className={styles.scoreOut}>/5</span>
								</span>
								<span className={styles.scoreReviews}>
									{restroom.reviewCount}{" "}
									{restroom.reviewCount === 1 ? "review" : "reviews"}
								</span>
							</>
						) : (
							<span className={styles.scoreNew}>New</span>
						)}
					</div>
				</div>

				{rating !== null && (
					<div
						className={styles.poopMeter}
						role="img"
						aria-label={`Rated ${rating.toFixed(1)} out of 5`}
					>
						{POOP_METER.map((mark) => {
							const fill = Math.max(0, Math.min(1, rating - (mark - 1)));
							return (
								<span
									key={mark}
									className={styles.poopSlot}
									aria-hidden="true"
								>
									<span className={styles.poopDim}>💩</span>
									{fill > 0 && (
										<span
											className={styles.poopFill}
											style={
												{ "--fill": `${(fill * 100).toFixed(1)}%` } as CSSProperties
											}
										>
											💩
										</span>
									)}
								</span>
							);
						})}
					</div>
				)}

				{restroom.ratings !== null ? (
					<DimensionRatings ratings={restroom.ratings} />
				) : (
					<p className={styles.noRatings}>No student ratings yet.</p>
				)}

				{tags.length > 0 && (
					<ul className={styles.tagList} aria-label="Amenities">
						{tags.map((tag) => (
							<li key={tag} className={styles.tag}>
								{TAG_LABELS[tag]}
							</li>
						))}
					</ul>
				)}
			</div>
		</article>
	);
}
