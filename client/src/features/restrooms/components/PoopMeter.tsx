import type { CSSProperties } from "react";
import styles from "../../../assets/styles/restroomCard.module.css";

const POOP_METER = [1, 2, 3, 4, 5] as const;

export function PoopMeter({
	rating,
	size = "md",
}: {
	rating: number;
	size?: "md" | "lg";
}) {
	const clamped = Math.max(0, Math.min(5, rating));
	return (
		<div
			className={`${styles.poopMeter}${size === "lg" ? ` ${styles.poopMeterLarge}` : ""}`}
			role="img"
			aria-label={`Rated ${rating.toFixed(1)} out of 5`}
		>
			{POOP_METER.map((mark) => {
				const fill = Math.max(0, Math.min(1, clamped - (mark - 1)));
				return (
					<span key={mark} className={styles.poopSlot} aria-hidden="true">
						<span className={styles.poopDim}>💩</span>
						{fill > 0 && (
							<span
								className={styles.poopFill}
								style={{ "--fill": `${(fill * 100).toFixed(1)}%` } as CSSProperties}
							>
								💩
							</span>
						)}
					</span>
				);
			})}
		</div>
	);
}
