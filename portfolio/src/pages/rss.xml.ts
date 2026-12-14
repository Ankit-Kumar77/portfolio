import rss from '@astrojs/rss';
import { published } from '../data/posts';
import { profile } from '../data/profile';
import type { APIContext } from 'astro';

export async function GET({ site, url }: APIContext) {
  return rss({
    title: profile.name + ' | Blog',
    description: 'New articles from ' + profile.name + ' on software development, DevOps and site reliability.',
    site: new URL('/blog/', site ?? url.origin),
    items: (await published()).map(({id,data})=>({
      title:data.title, description:data.description, pubDate:data.date,
      link:'/blog/'+id+'/', categories:data.tags,
    })),
  });
}
