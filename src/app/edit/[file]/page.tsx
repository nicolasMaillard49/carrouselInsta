import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { notFound } from 'next/navigation';
import { EditorClient } from './editor-client';

export const dynamic = 'force-dynamic';

export default async function EditPage({ params }: { params: Promise<{ file: string }> }) {
  const { file: rawFile } = await params;
  const file = decodeURIComponent(rawFile);

  if (!file.endsWith('.html') || file.includes('/') || file.includes('\\') || file.includes('..')) {
    notFound();
  }

  let title = file.replace(/\.html$/, '');
  try {
    const html = readFileSync(join(process.cwd(), 'public', 'carousels', file), 'utf8');
    title = (html.match(/<title>([^<]+)<\/title>/i)?.[1] ?? title).trim();
  } catch {
    notFound();
  }

  return <EditorClient file={file} title={title} />;
}

export async function generateMetadata({ params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  return { title: `Éditer · ${decodeURIComponent(file)}` };
}
