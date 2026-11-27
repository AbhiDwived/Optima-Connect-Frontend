import Image from "next/image";
import Link from "next/link";
import { AiFillLike } from "react-icons/ai";
import { FaCalendar } from "react-icons/fa";
import { getBlogAltText, getBlogImageTitle } from "@/lib/utils/seoImageHelper";
import { getOptimizedImageUrl } from "@/lib/utils/imageUrlHelper";

const BlogCard = ({ blog }: any) => {
  return (
    <div className="w-full rounded-xl bg-white shadow-xl">
      <figure>
        <Image
          src={getOptimizedImageUrl(blog.blog_image, "600") || blog.blog_image}
          width={600}
          height={100}
          alt={getBlogAltText(blog, 'cover')}
          title={getBlogImageTitle(blog, 'cover')}
          className="rounded-xl h-64"
        />
      </figure>
      <div className="p-6">
        <p className="flex items-center justify-center text-accent-orange-dark bg-cyan-100 w-44 rounded-full py-1">
          <FaCalendar className="mr-2" />
          {blog.publish_date}
        </p>
        <h2 className="text-lg font-bold mt-2">
          {blog.title.length > 30
            ? blog.title.slice(0, 30) + "..."
            : blog.title}
        </h2>
        <p className="text-gray-500">
          {blog.description.length > 100
            ? blog.description.slice(0, 60) + "..."
            : blog.description}
          <Link href={`/blog/${blog.slug || blog.id}`} className="text-accent-orange-dark">
            Read More
          </Link>
        </p>
        <div className="flex justify-between items-center mt-5">
          <div className="flex items-center">
            <div className="w-8 mr-1 rounded-full overflow-hidden">
              <Image
                src="https://daisyui.com/images/stock/photo-1534528741775-53994a69daeb.jpg"
                width={100}
                height={100}
                alt={getBlogAltText({ authorName: blog.author_name }, 'author')}
                title={getBlogImageTitle({ authorName: blog.author_name }, 'author')}
              />
            </div>
            <span>{blog.author_name}</span>
          </div>

          <div className="flex items-center">
            <AiFillLike className="text-accent-orange-dark text-xl" /> {blog.total_likes}{" "}
            Likes
          </div>
        </div>
      </div>
    </div>
  );
};

export default BlogCard;
