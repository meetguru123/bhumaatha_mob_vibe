// Shared by the admin panel and the mobile app — keep both copies identical.
// A small, safe markdown subset for blog posts: headings, paragraphs, lists,
// quotes, images, dividers, and **bold**, *italic*, [links](https://…).

export type Inline =
  | { t: 'text'; v: string }
  | { t: 'bold'; v: Inline[] }
  | { t: 'italic'; v: Inline[] }
  | { t: 'link'; v: Inline[]; href: string };

export type Block =
  | { t: 'h2' | 'h3' | 'p' | 'quote'; v: Inline[] }
  | { t: 'ul' | 'ol'; items: Inline[][] }
  | { t: 'img'; src: string; alt: string }
  | { t: 'hr' };

const SAFE_URL = /^(https?:\/\/|mailto:|\/)/i;

export function parseInline(src: string): Inline[] {
  const out: Inline[] = [];
  let text = '';
  let i = 0;
  const flush = () => {
    if (text) out.push({ t: 'text', v: text });
    text = '';
  };
  while (i < src.length) {
    const rest = src.slice(i);
    let m: RegExpMatchArray | null;
    if ((m = rest.match(/^\*\*(.+?)\*\*/))) {
      flush();
      out.push({ t: 'bold', v: parseInline(m[1]) });
      i += m[0].length;
    } else if ((m = rest.match(/^(\*|_)(\S(?:.*?\S)?)\1(?![*_\w])/))) {
      flush();
      out.push({ t: 'italic', v: parseInline(m[2]) });
      i += m[0].length;
    } else if ((m = rest.match(/^\[([^\]]+)\]\(([^)\s]+)\)/))) {
      flush();
      if (SAFE_URL.test(m[2])) out.push({ t: 'link', v: parseInline(m[1]), href: m[2] });
      else out.push({ t: 'text', v: m[1] });
      i += m[0].length;
    } else {
      text += src[i];
      i += 1;
    }
  }
  flush();
  return out;
}

export function parseMarkdown(md: string): Block[] {
  const lines = (md || '').replace(/\r\n?/g, '\n').split('\n');
  const blocks: Block[] = [];
  let para: string[] = [];
  const endPara = () => {
    if (para.length) blocks.push({ t: 'p', v: parseInline(para.join(' ').trim()) });
    para = [];
  };
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    let m: RegExpMatchArray | null;
    if (!line) {
      endPara();
    } else if ((m = line.match(/^(#{1,3})\s+(.*)$/))) {
      endPara();
      blocks.push({ t: m[1].length === 3 ? 'h3' : 'h2', v: parseInline(m[2]) });
    } else if (/^(-{3,}|\*{3,})$/.test(line)) {
      endPara();
      blocks.push({ t: 'hr' });
    } else if ((m = line.match(/^!\[([^\]]*)\]\(([^)\s]+)\)$/))) {
      endPara();
      if (/^https?:\/\//i.test(m[2])) blocks.push({ t: 'img', alt: m[1], src: m[2] });
    } else if (line.startsWith('>')) {
      endPara();
      const q: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) q.push(lines[i++].trim().replace(/^>\s?/, ''));
      i--;
      blocks.push({ t: 'quote', v: parseInline(q.join(' ')) });
    } else if (/^([-*]|\d+[.)])\s+/.test(line)) {
      endPara();
      const ordered = /^\d/.test(line);
      const items: Inline[][] = [];
      const re = ordered ? /^\d+[.)]\s+/ : /^[-*]\s+/;
      while (i < lines.length && re.test(lines[i].trim())) items.push(parseInline(lines[i++].trim().replace(re, '')));
      i--;
      blocks.push({ t: ordered ? 'ol' : 'ul', items });
    } else {
      para.push(line);
    }
  }
  endPara();
  return blocks;
}

/** Plain text, for excerpts and reading time. */
export function plainText(md: string): string {
  const walk = (xs: Inline[]): string => xs.map((x) => (x.t === 'text' ? x.v : walk(x.v))).join('');
  return parseMarkdown(md)
    .map((b) => ('v' in b ? walk(b.v) : 'items' in b ? b.items.map(walk).join(' ') : ''))
    .filter(Boolean)
    .join('\n\n');
}

export function readingMinutes(md: string): number {
  return Math.max(1, Math.round(plainText(md).split(/\s+/).filter(Boolean).length / 200));
}

/** URL-safe slug (a–z, 0–9, dashes). Titles in Indian scripts fall back to "post-<time>". */
export function slugify(s: string): string {
  const slug = s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
    .replace(/-+$/, '');
  return slug.length >= 3 ? slug : `post-${Date.now().toString(36)}`;
}

export const BLOG_CATEGORIES = ['farming', 'seeds', 'recipes', 'stories', 'events', 'guides', 'news'] as const;
export type BlogCategory = (typeof BLOG_CATEGORIES)[number];
export const BLOG_LANGS = ['en', 'hi', 'kn', 'te'] as const;
export type BlogLang = (typeof BLOG_LANGS)[number];
