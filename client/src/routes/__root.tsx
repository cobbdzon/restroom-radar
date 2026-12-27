import { createRootRoute, Outlet, useLocation } from "@tanstack/react-router";
import { TanStackRouterDevtools } from "@tanstack/react-router-devtools";
import { useEffect } from "react";
import SiteFooter from "../components/SiteFooter";
import TopBar from "../components/TopBar";
import { applyRouteSeo } from "../lib/seo";

function RootComponent() {
	const { pathname } = useLocation();

	useEffect(() => {
		applyRouteSeo(pathname);
	}, [pathname]);

	return (
		<>
			<a href="#page-title" className="skip-link">
				Skip to main content
			</a>
			<TopBar />
			<Outlet />
			<SiteFooter />
			<TanStackRouterDevtools />
		</>
	);
}

export const Route = createRootRoute({
	component: RootComponent,
});
