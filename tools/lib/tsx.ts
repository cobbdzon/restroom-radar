import ts from "typescript";

export function parseTsx(source: string, fileName = "file.tsx"): ts.SourceFile {
	return ts.createSourceFile(
		fileName,
		source,
		ts.ScriptTarget.Latest,
		true,
		fileName.endsWith(".tsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
	);
}

export function walk(node: ts.Node, visit: (node: ts.Node) => void): void {
	visit(node);
	ts.forEachChild(node, (child) => walk(child, visit));
}

export function getJsxAttr(
	node: ts.JsxOpeningLikeElement,
	name: string,
): ts.JsxAttribute | undefined {
	return node.attributes.properties.find(
		(attribute): attribute is ts.JsxAttribute =>
			ts.isJsxAttribute(attribute) && attribute.name.getText() === name,
	);
}

export function jsxAttrString(
	attr: ts.JsxAttribute | undefined,
): string | null {
	if (!attr) {
		return null;
	}
	const init = attr.initializer;
	if (!init) {
		return "true";
	}
	if (ts.isStringLiteral(init)) {
		return init.text;
	}
	if (ts.isJsxExpression(init) && init.expression) {
		const expression = init.expression;
		if (
			ts.isStringLiteral(expression) ||
			ts.isNoSubstitutionTemplateLiteral(expression)
		) {
			return expression.text;
		}
		if (expression.kind === ts.SyntaxKind.TrueKeyword) {
			return "true";
		}
		if (expression.kind === ts.SyntaxKind.FalseKeyword) {
			return "false";
		}
	}
	return null;
}

export function jsxAttrPresent(
	node: ts.JsxOpeningLikeElement,
	name: string,
): boolean {
	return getJsxAttr(node, name) !== undefined;
}

export function jsxElementName(node: ts.JsxOpeningLikeElement): string {
	const tag = node.tagName;
	if (ts.isIdentifier(tag)) {
		return tag.text;
	}
	return tag.getText(node.getSourceFile());
}

function expressionHasTextLike(expression: ts.Expression): boolean {
	if (
		ts.isStringLiteral(expression) ||
		ts.isNoSubstitutionTemplateLiteral(expression) ||
		ts.isTemplateExpression(expression)
	) {
		return true;
	}
	if (ts.isParenthesizedExpression(expression)) {
		return expressionHasTextLike(expression.expression);
	}
	if (ts.isConditionalExpression(expression)) {
		return (
			expressionHasTextLike(expression.whenTrue) ||
			expressionHasTextLike(expression.whenFalse)
		);
	}
	if (ts.isJsxElement(expression) || ts.isJsxSelfClosingElement(expression)) {
		return false;
	}
	if (ts.isIdentifier(expression)) {
		return true;
	}
	if (
		ts.isPropertyAccessExpression(expression) ||
		ts.isElementAccessExpression(expression) ||
		ts.isCallExpression(expression) ||
		ts.isBinaryExpression(expression)
	) {
		return true;
	}
	return false;
}

export function hasTextLikeChild(node: ts.JsxElement): boolean {
	for (const child of node.children) {
		if (ts.isJsxText(child) && child.text.trim().length > 0) {
			return true;
		}
		if (ts.isJsxExpression(child)) {
			if (child.expression && expressionHasTextLike(child.expression)) {
				return true;
			}
		}
		if (ts.isJsxElement(child) && hasTextLikeChild(child)) {
			return true;
		}
	}
	return false;
}

export function jsxElements(
	sourceFile: ts.SourceFile,
): Array<ts.JsxElement | ts.JsxSelfClosingElement> {
	const elements: Array<ts.JsxElement | ts.JsxSelfClosingElement> = [];
	walk(sourceFile, (node) => {
		if (ts.isJsxElement(node) || ts.isJsxSelfClosingElement(node)) {
			elements.push(node);
		}
	});
	return elements;
}

export function openingElement(
	element: ts.JsxElement | ts.JsxSelfClosingElement,
): ts.JsxOpeningLikeElement {
	return ts.isJsxElement(element) ? element.openingElement : element;
}

export function hasAncestor(
	node: ts.Node,
	predicate: (node: ts.Node) => boolean,
): boolean {
	let current: ts.Node | undefined = node.parent;
	while (current) {
		if (predicate(current)) {
			return true;
		}
		current = current.parent;
	}
	return false;
}
