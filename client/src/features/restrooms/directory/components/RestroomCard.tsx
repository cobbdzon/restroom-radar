import { Link } from "@tanstack/react-router";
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
import { PoopMeter } from "../../components/PoopMeter";
import { DimensionRatings } from "./DimensionRatings";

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
						<h2 className={styles.cardTitle}>
							<Link
								to="/restroom/$restroomId"
								params={{ restroomId: restroom.restroomId }}
								className={styles.cardLink}
							>
								{restroom.name}
							</Link>
						</h2>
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

				{rating !== null && <PoopMeter rating={rating} />}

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
