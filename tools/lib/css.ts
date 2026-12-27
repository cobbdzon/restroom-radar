export type CssRule = {
	selector: string;
	declarations: Record<string, string>;
};

export function stripCssComments(css: string): string {
	return css.replace(/\/\*[\s\S]*?\*\//g, "");
}

function parseDeclarations(body: string): Record<string, string> {
	const declarations: Record<string, string> = {};
	for (const part of body.split(";")) {
		const colon = part.indexOf(":");
		if (colon === -1) {
			continue;
		}
		const key = part.slice(0, colon).trim();
		const value = part
			.slice(colon + 1)
			.trim()
			.replace(/\s+/g, " ");
		if (key) {
			declarations[key] = value;
		}
	}
	return declarations;
}

/**
 * Small CSS block reader sufficient for the repo's plain CSS modules. Nested
 * blocks (`&`, media queries) become separate rules with their local selector.
 */
export function parseCssRules(css: string): CssRule[] {
	const source = stripCssComments(css);
	const rules: CssRule[] = [];
	type Frame = { selector: string; body: string };
	const stack: Frame[] = [];
	let buffer = "";

	const flush = () => {
		const frame = stack.pop();
		if (!frame) {
			return;
		}
		const selector = frame.selector.trim();
		if (!selector || selector.startsWith("@keyframes")) {
			return;
		}
		const declarations = parseDeclarations(frame.body);
		if (Object.keys(declarations).length > 0) {
			rules.push({ selector, declarations });
		}
	};

	for (const char of source) {
		if (char === "{") {
			stack.push({ selector: buffer.trim(), body: "" });
			buffer = "";
		} else if (char === "}") {
			const frame = stack[stack.length - 1];
			if (frame && buffer.trim()) {
				frame.body += `${buffer};`;
			}
			buffer = "";
			flush();
		} else if (char === ";") {
			const frame = stack[stack.length - 1];
			if (frame && buffer.trim()) {
				frame.body += `${buffer};`;
			}
			buffer = "";
		} else {
			buffer += char;
		}
	}
	while (stack.length > 0) {
		flush();
	}
	return rules;
}

export function declarationsFor(
	rules: CssRule[],
	selector: string,
): Record<string, string> | undefined {
	return rules.find((rule) => rule.selector === selector)?.declarations;
}

export function allDeclarations(
	rules: CssRule[],
	property: string,
): Array<{ selector: string; value: string }> {
	const matches: Array<{ selector: string; value: string }> = [];
	for (const rule of rules) {
		const value = rule.declarations[property];
		if (value !== undefined) {
			matches.push({ selector: rule.selector, value });
		}
	}
	return matches;
}
