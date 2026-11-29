"use client";

import { useForm } from "react-hook-form";
import { useState } from "react";
import { toast } from "react-hot-toast";
import { Upload, X } from "lucide-react";
import { uploadImageToS3 } from "@/lib/utils/s3Upload";
import Image from "next/image";

type FormValues = {
  id: string;
  title: string;
  description: string;
  publish_date: string;
  author_name: string;
  blog_image: string;
  total_likes: string;
};

const CreateBlogForm = () => {
  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
  } = useForm<FormValues>();

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>("");
  const [uploading, setUploading] = useState(false);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (!file.type.startsWith('image/')) {
        toast.error("Please select an image file");
        return;
      }
      setSelectedFile(file);
      setPreviewUrl(URL.createObjectURL(file));
    }
  };

  const uploadImage = async (): Promise<string | null> => {
    if (!selectedFile) return null;

    setUploading(true);
    try {
      const imageUrl = await uploadImageToS3(selectedFile, 'blog-images');
      toast.success("Image uploaded successfully!");
      return imageUrl;
    } catch (error) {
      toast.error("Failed to upload image");
      return null;
    } finally {
      setUploading(false);
    }
  };

  const onSubmit = async (data: FormValues) => {
    if (selectedFile) {
      const uploadedUrl = await uploadImage();
      if (!uploadedUrl) {
        toast.error("Please upload an image before submitting");
        return;
      }
      data.blog_image = uploadedUrl;
    }

    console.log("Blog data:", data);
    toast.success("Blog post created successfully!");
  };

  const inputClass =
    "w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-navy-500 focus:outline-none";
  const labelClass = "block text-sm font-medium text-gray-700 mb-1";

  return (
    <div className="my-10">
      <h1 className="text-center text-4xl">
        Post Your <span className="text-[#F39C12]">Blog</span>
      </h1>

      <div className="min-h-screen flex items-center justify-center">
        <div className="w-full sm:w-[50%] shadow-xl bg-white rounded-lg">
          <form onSubmit={handleSubmit(onSubmit)} className="p-6 flex flex-col gap-4">
            <div>
              <label className={labelClass}>Title</label>
              <input
                type="text"
                {...register("title")}
                placeholder="Title"
                className={inputClass}
                required
              />
            </div>
            <div>
              <label className={labelClass}>Description</label>
              <textarea
                {...register("description")}
                placeholder="Description"
                className={`${inputClass} min-h-[100px]`}
                required
              />
            </div>
            <div>
              <label className={labelClass}>Publish Date</label>
              <input
                {...register("publish_date")}
                type="date"
                className={inputClass}
                required
              />
            </div>
            <div>
              <label className={labelClass}>Author Name</label>
              <input
                type="text"
                {...register("author_name")}
                placeholder="Author Name"
                className={inputClass}
                required
              />
            </div>
            <div>
              <label className={labelClass}>Blog Image</label>
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <label className="flex-1 cursor-pointer">
                    <div className="w-full p-3 border-2 border-dashed border-gray-300 rounded-md hover:border-navy-500 transition-colors flex items-center justify-center gap-2 bg-gray-50">
                      <Upload className="w-5 h-5 text-gray-400" />
                      <span className="text-sm text-gray-600">
                        {selectedFile ? selectedFile.name : "Choose blog image"}
                      </span>
                    </div>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleFileSelect}
                      className="hidden"
                      required
                    />
                  </label>
                  {selectedFile && (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedFile(null);
                        setPreviewUrl("");
                      }}
                      className="p-2 text-red-600 hover:bg-red-50 rounded-md"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  )}
                </div>
                {previewUrl && (
                  <div className="relative w-full h-48 bg-gray-100 rounded-md overflow-hidden">
                    <Image
                      src={previewUrl}
                      alt="Blog Preview"
                      fill
                      sizes="(max-width: 640px) 100vw, 640px"
                      className="object-cover"
                      unoptimized
                    />
                  </div>
                )}
              </div>
            </div>
            <div className="mt-6">
              <button
                type="submit"
                className="inline-flex items-center justify-center rounded-md border border-[#F39C12] px-4 py-2 text-sm font-medium text-[#F39C12] transition-colors hover:bg-[#F39C12] hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
                disabled={uploading}
              >
                {uploading ? "Uploading..." : "Post"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default CreateBlogForm;
