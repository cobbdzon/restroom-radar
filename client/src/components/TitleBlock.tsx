import type { ReactNode } from "react";
import styles from "../assets/styles/titleBlock.module.css";

type TitleBlockMeta = {
	label: string;
	value: ReactNode;
};

type TitleBlockProps = {
	sheet: string;
	title: string;
	lede: ReactNode;
	meta?: TitleBlockMeta[];
};

/**
 * Shared page header. The strip and ruled cells carry real sheet metadata so
 * every page reads like a drawing title block instead of a separate hero.
 */
export function TitleBlock({ sheet, title, lede, meta = [] }: TitleBlockProps) {
	return (
		<div className={styles.wrap}>
			<header className={styles.frame}>
				<div className={styles.strip}>
					<span>RR–{sheet}</span>
					<span>Mapúa Intramuros · As-built</span>
					<span>Sheet {sheet} / 05</span>
				</div>
				<div className={styles.body}>
					<div className={styles.titleCell}>
						<h1 id="page-title" tabIndex={-1} className={styles.title}>
							{title}
						</h1>
						<p className={styles.lede}>{lede}</p>
					</div>
					{meta.length > 0 && (
						<dl className={styles.meta}>
							{meta.map((item) => (
								<div key={item.label} className={styles.metaCell}>
									<dt>{item.label}</dt>
									<dd>{item.value}</dd>
								</div>
							))}
						</dl>
					)}
				</div>
			</header>
		</div>
	);
}
