export type Block = { t: 'p'; text: string } | { t: 'h'; text: string } | { t: 'ul'; items: string[] };

/**
 * Parses CMS body text into blocks. Blocks are rendered with Angular text interpolation — never
 * as HTML — so editor input cannot inject scripts (XSS-safe by construction).
 *   blank line → new paragraph · "## " → heading · "- " → bullet
 */
export function parseBody(body: string): Block[] {
  const blocks: Block[] = [];
  for (const chunk of body.replace(/\r\n/g, '\n').split(/\n{2,}/)) {
    const lines = chunk.split('\n').map((l) => l.trim()).filter(Boolean);
    let para: string[] = [];
    const flush = () => {
      if (para.length) blocks.push({ t: 'p', text: para.join(' ') });
      para = [];
    };
    for (const line of lines) {
      if (line.startsWith('## ')) {
        flush();
        blocks.push({ t: 'h', text: line.slice(3) });
      } else if (line.startsWith('- ')) {
        flush();
        const last = blocks[blocks.length - 1];
        if (last?.t === 'ul') last.items.push(line.slice(2));
        else blocks.push({ t: 'ul', items: [line.slice(2)] });
      } else para.push(line);
    }
    flush();
  }
  return blocks;
}

export const inr = (n: number) => `₹${n.toLocaleString('en-IN')}`;
