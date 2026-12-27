import { createRootRoute, HeadContent, Outlet } from "@tanstack/react-router";
import { TanStackRouterDevtools } from "@tanstack/react-router-devtools";
import SiteFooter from "../components/SiteFooter";
import TopBar from "../components/TopBar";

export const Route = createRootRoute({
	head: () => ({
		meta: [
			{ charSet: "utf-8" },
			{ name: "viewport", content: "width=device-width, initial-scale=1.0" },
			{ title: "Restroom Radar" },
		],
		links: [{ rel: "icon", href: "/radar.svg" }],
	}),
	component: () => (
		<>
			<HeadContent />
			<a href="#page-title" className="skip-link">
				Skip to main content
			</a>
			<TopBar />
			<Outlet />
			<SiteFooter />
			<TanStackRouterDevtools />
		</>
	),
});
