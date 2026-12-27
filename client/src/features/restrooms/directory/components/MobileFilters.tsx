import { Filter, X } from "lucide-react";
import type { DialogHTMLAttributes } from "react";
import { useCallback, useEffect, useRef, useState } from "react";
import styles from "../../../../assets/styles/directory.module.css";
import { resetFilters } from "../directoryLogic";
import { FilterPanel, type FilterPanelProps } from "./FilterPanel";

export function MobileFilters(props: FilterPanelProps) {
	const dialogRef = useRef<HTMLDialogElement>(null);
	const [open, setOpen] = useState(false);

	const openDrawer = useCallback(() => {
		if (dialogRef.current && !dialogRef.current.open) {
			dialogRef.current.showModal();
			setOpen(true);
		}
	}, []);

	const closeDrawer = useCallback(() => {
		dialogRef.current?.close();
	}, []);

	// Fallback light-dismiss for browsers without <dialog closedby>.
	useEffect(() => {
		const dialog = dialogRef.current;
		if (!dialog || "closedBy" in HTMLDialogElement.prototype) {
			return;
		}
		const onClick = (event: MouseEvent) => {
			if (event.target !== dialog) {
				return;
			}
			const rect = dialog.getBoundingClientRect();
			const isDialogContent =
				rect.top <= event.clientY &&
				event.clientY <= rect.top + rect.height &&
				rect.left <= event.clientX &&
				event.clientX <= rect.left + rect.width;
			if (!isDialogContent) {
				dialog.close();
			}
		};
		dialog.addEventListener("click", onClick);
		return () => dialog.removeEventListener("click", onClick);
	}, []);

	return (
		<>
			<button
				type="button"
				className={styles.fab}
				aria-haspopup="dialog"
				aria-expanded={open}
				onClick={openDrawer}
			>
				<Filter aria-hidden="true" />
				Filters
			</button>
			<dialog
				ref={dialogRef}
				className={styles.drawer}
				aria-labelledby="filters-drawer-title"
				onClose={() => setOpen(false)}
				{...({ closedby: "any" } as unknown as DialogHTMLAttributes<HTMLDialogElement>)}
			>
				<header className={styles.drawerHeader}>
					<h2 id="filters-drawer-title" className={styles.drawerTitle}>
						Filters
					</h2>
					<button
						type="button"
						className={styles.drawerClose}
						aria-label="Close filters"
						onClick={closeDrawer}
					>
						<X aria-hidden="true" />
					</button>
				</header>
				<div className={styles.drawerBody}>
					<FilterPanel {...props} variant="drawer" />
				</div>
				<footer className={styles.drawerFooter}>
					<button
						type="button"
						className={`${styles.drawerFooterButton} ${styles.drawerFooterSecondary}`}
						onClick={() => props.onChange(resetFilters())}
					>
						Clear all
					</button>
					<button
						type="button"
						className={`${styles.drawerFooterButton} ${styles.drawerFooterPrimary}`}
						onClick={closeDrawer}
					>
						Done
					</button>
				</footer>
			</dialog>
		</>
	);
}
