import { getCollection, type CollectionEntry } from 'astro:content';

export async function published() {
  const posts = await getCollection('posts', ({data})=>!data.draft);
  return posts.sort((a,b)=>b.data.date.getTime()-a.data.date.getTime());
}

export function metadata(post: CollectionEntry<'posts'>) {
  const words = post.body?.trim().split(/\s+/).length ?? 0;
  return post.data.date.toISOString().slice(0,10) + ' · ' + Math.max(1,Math.ceil(words/220)) + ' min read';
}
