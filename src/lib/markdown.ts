const ESCAPES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };

const emphasis = (s: string) =>
	s.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/(?<![*\w])\*([^*]+)\*(?!\*)/g, '<em>$1</em>');

function inline(s: string): string {
	const codes: string[] = [];
	const text = s
		.replace(/[&<>"]/g, (c) => ESCAPES[c])
		// code spans are set aside so their asterisks stay literal
		.replace(/`([^`]+)`/g, (_, code) => `\u0000${codes.push(code) - 1}\u0000`);
	return emphasis(text).replace(/\u0000(\d+)\u0000/g, (_, i) => `<code>${codes[+i]}</code>`);
}

/** The subset the grammar notes use: headings, lists, tables, paragraphs, bold, italic, code. HTML is escaped. */
export function renderMarkdown(source: string): string {
	const out: string[] = [];
	let list: string[] = [];
	let table: string[][] = [];
	const flush = () => {
		if (list.length) out.push(`<ul>${list.map((l) => `<li>${inline(l)}</li>`).join('')}</ul>`);
		if (table.length) {
			const row = (cells: string[], tag: string) =>
				`<tr>${cells.map((c) => `<${tag}>${inline(c)}</${tag}>`).join('')}</tr>`;
			const [head, ...body] = table;
			out.push(`<table><thead>${row(head, 'th')}</thead><tbody>${body.map((r) => row(r, 'td')).join('')}</tbody></table>`);
		}
		list = [];
		table = [];
	};
	for (const line of source.split('\n')) {
		const heading = /^#{2,3} (.+)/.exec(line);
		if (line.startsWith('- ')) {
			if (table.length) flush();
			list.push(line.slice(2));
		} else if (line.startsWith('|')) {
			if (list.length) flush();
			// the |---|---| divider carries no text
			if (!/^[|\s:-]+$/.test(line)) table.push(line.split('|').slice(1, -1).map((c) => c.trim()));
		} else {
			flush();
			if (heading) out.push(`<h3>${inline(heading[1])}</h3>`);
			else if (line.trim()) out.push(`<p>${inline(line)}</p>`);
		}
	}
	flush();
	return out.join('');
}
