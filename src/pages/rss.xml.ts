import rss from "@astrojs/rss";
import type { APIContext } from "astro";
import { getPublishedPosts } from "../lib/utils";
import { SITE } from "../data/site";

export async function GET(context: APIContext) {
  const posts = await getPublishedPosts();
  return rss({
    title: `${SITE.name} · Field Notes & AI Lab`,
    description: SITE.description,
    site: context.site ?? SITE.url,
    xmlns: { atom: "http://www.w3.org/2005/Atom" },
    customData: `<language>zh-CN</language><managingEditor>${SITE.handle}</managingEditor>`,
    items: posts.map((post) => ({
      title: post.data.title,
      description: post.data.description,
      pubDate: post.data.pubDate,
      link: `/blog/${post.id}/`,
      categories: [post.data.category, ...post.data.tags],
    })),
  });
}
