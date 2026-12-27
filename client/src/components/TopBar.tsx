import { Link, useLocation } from "@tanstack/react-router";
import { Menu, Moon, Radar, Sun, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import styles from "../assets/styles/TopBar.module.css";

const NAV_LINKS = [
	{ to: "/directory", label: "Directory", index: "01" },
	{ to: "/about", label: "About", index: "02" },
	{ to: "/contact", label: "Contact", index: "03" },
] as const;

type Theme = "light" | "dark";

const THEME_STORAGE_KEY = "theme";

function systemTheme(): Theme {
	return window.matchMedia("(prefers-color-scheme: dark)").matches
		? "dark"
		: "light";
}

function storedTheme(): Theme | null {
	try {
		const saved = localStorage.getItem(THEME_STORAGE_KEY);
		return saved === "light" || saved === "dark" ? saved : null;
	} catch {
		return null;
	}
}

/** The inline script in index.html applies a saved theme before first paint. */
function applyTheme(theme: Theme | null) {
	const meta = document.querySelector<HTMLMetaElement>(
		'meta[name="color-scheme"]',
	);
	meta?.setAttribute("content", theme ?? "light dark");
}

function currentTheme(): Theme {
	const meta = document.querySelector<HTMLMetaElement>(
		'meta[name="color-scheme"]',
	);
	const applied = meta?.getAttribute("content");
	if (applied === "light" || applied === "dark") {
		return applied;
	}
	return systemTheme();
}

function TopBar() {
	const { pathname } = useLocation();
	const [open, setOpen] = useState(false);
	const [theme, setTheme] = useState<Theme>(currentTheme);
	const prevPathname = useRef(pathname);
	const menuButtonRef = useRef<HTMLButtonElement>(null);

	const closeMenu = useCallback(() => {
		setOpen(false);
		menuButtonRef.current?.focus();
	}, []);

	// Close when the route changes (e.g. picking a link from the menu).
	useEffect(() => {
		if (prevPathname.current !== pathname) {
			prevPathname.current = pathname;
			setOpen(false);
		}
	}, [pathname]);

	useEffect(() => {
		if (!open) {
			return;
		}
		const onKeyDown = (event: KeyboardEvent) => {
			if (event.key === "Escape") {
				closeMenu();
			}
		};
		window.addEventListener("keydown", onKeyDown);
		return () => window.removeEventListener("keydown", onKeyDown);
	}, [open, closeMenu]);

	useEffect(() => {
		const mq = window.matchMedia("(min-width: 64rem)");
		const onChange = () => {
			if (mq.matches) {
				setOpen(false);
			}
		};
		onChange();
		mq.addEventListener("change", onChange);
		return () => mq.removeEventListener("change", onChange);
	}, []);

	// Follow the OS theme until someone picks one with the toggle.
	useEffect(() => {
		const mq = window.matchMedia("(prefers-color-scheme: dark)");
		const onChange = () => {
			if (storedTheme() === null) {
				setTheme(systemTheme());
			}
		};
		mq.addEventListener("change", onChange);
		return () => mq.removeEventListener("change", onChange);
	}, []);

	// Keep another tab's theme override in sync.
	useEffect(() => {
		const onStorage = (event: StorageEvent) => {
			if (event.key !== THEME_STORAGE_KEY) {
				return;
			}
			const next =
				event.newValue === "light" || event.newValue === "dark"
					? event.newValue
					: null;
			applyTheme(next);
			setTheme(next ?? systemTheme());
		};
		window.addEventListener("storage", onStorage);
		return () => window.removeEventListener("storage", onStorage);
	}, []);

	const toggleTheme = () => {
		const target: Theme = currentTheme() === "dark" ? "light" : "dark";
		const system = systemTheme();
		try {
			if (target === system) {
				localStorage.removeItem(THEME_STORAGE_KEY);
				applyTheme(null);
			} else {
				localStorage.setItem(THEME_STORAGE_KEY, target);
				applyTheme(target);
			}
		} catch {
			applyTheme(target);
		}
		setTheme(target);
	};

	const themeAction =
		theme === "dark" ? "Switch to light mode" : "Switch to dark mode";

	const renderLinks = () =>
		NAV_LINKS.map((link) => {
			const isActive = pathname === link.to;
			return (
				<Link
					key={link.to}
					to={link.to}
					className={`${styles.navLink}${isActive ? ` ${styles.active}` : ""}`}
					aria-current={isActive ? "page" : undefined}
				>
					<span className={styles.navIndex} aria-hidden="true">
						{link.index}
					</span>
					{link.label}
				</Link>
			);
		});

	return (
		<div className={styles.topbar}>
			<Link to="/" className={styles.logoLink}>
				<span className={styles.logoMark} aria-hidden="true">
					<Radar />
				</span>
				<span className={styles.logoWord}>
					<span className={styles.logoName}>Restroom Radar</span>
					<span className={styles.logoPlace}>Mapúa Intramuros · RR–01</span>
				</span>
			</Link>
			<div className={styles.controls}>
				<nav className={styles.right} aria-label="Primary">
					{renderLinks()}
				</nav>
				<button
					type="button"
					className={styles.themeToggle}
					aria-label={themeAction}
					title={themeAction}
					onClick={toggleTheme}
				>
					{theme === "dark" ? (
						<Sun aria-hidden="true" />
					) : (
						<Moon aria-hidden="true" />
					)}
				</button>
				<button
					ref={menuButtonRef}
					type="button"
					className={styles.hamburger}
					aria-expanded={open}
					aria-controls="primary-nav"
					aria-label={open ? "Close menu" : "Open menu"}
					onClick={() => (open ? closeMenu() : setOpen(true))}
				>
					{open ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
				</button>
			</div>
			{open && (
				<>
					<button
						type="button"
						className={styles.backdrop}
						aria-label="Close menu"
						onClick={closeMenu}
					/>
					<nav
						id="primary-nav"
						className={styles.mobileNav}
						aria-label="Primary"
					>
						{renderLinks()}
					</nav>
				</>
			)}
		</div>
	);
}

export default TopBar;
