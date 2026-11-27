import { SITE_URL, buildUrlsetXml, fetchBlogPosts, formatLastmod, xmlResponse } from "@/app/lib/sitemapUtils";
import { getBlogImageTitle } from "@/lib/utils/seoImageHelper";
import { getOptimizedImageUrl } from "@/lib/utils/imageUrlHelper";

export const dynamic = "force-dynamic";

export async function GET() {
	const posts = await fetchBlogPosts();

	const urls = posts.map((post) => {
		const title = post.title || post.slug.replace(/-/g, " ");
		const images = post.featuredImage && (post.featuredImage.startsWith("http") || post.featuredImage.startsWith("/"))
			? [
					{
						loc: getOptimizedImageUrl(post.featuredImage) || post.featuredImage,
						title: getBlogImageTitle(post, "sitemap"),
						caption: `Read ${title} on Optima Connect Blog`,
					},
			  ]
			: [];

		return {
			loc: `${SITE_URL}/blog/${post.slug}`,
			lastmod: formatLastmod(post.updatedAt),
			changefreq: "daily" as const,
			priority: 0.7,
			images,
		};
	});

	return xmlResponse(buildUrlsetXml(urls));
}
