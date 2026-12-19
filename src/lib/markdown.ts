const ESCAPES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };

const inline = (s: string) =>
	s
		.replace(/[&<>"]/g, (c) => ESCAPES[c])
		.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
		.replace(/\*(.+?)\*/g, '<em>$1</em>');

/** The subset the grammar notes use: `## heading`, `- item`, paragraphs, bold, italic. HTML is escaped. */
export function renderMarkdown(source: string): string {
	return source
		.split(/\n{2,}/)
		.map((block) => {
			const lines = block.split('\n');
			if (block.startsWith('## ')) return `<h3>${inline(block.slice(3))}</h3>`;
			if (lines.every((l) => l.startsWith('- ')))
				return `<ul>${lines.map((l) => `<li>${inline(l.slice(2))}</li>`).join('')}</ul>`;
			return `<p>${inline(block)}</p>`;
		})
		.join('');
}
