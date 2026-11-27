"use client";

import { useRef, useState } from "react";
import { Editor } from "@tinymce/tinymce-react";
import { uploadImageToS3 } from "@/lib/utils/s3Upload";
import { FileText, Loader2, UploadCloud, Image as ImageIcon } from "lucide-react";

interface BlogEditorProps {
  value: string;
  onChange: (value: string) => void;
}

async function convertDocxToHtml(file: File, onProgress?: (msg: string) => void): Promise<string> {
  onProgress?.("Loading Word document processor...");
  const [{ default: mammoth }, arrayBuffer] = await Promise.all([
    import("mammoth"),
    file.arrayBuffer(),
  ]);

  onProgress?.("Extracting and uploading images to S3...");
  const options = {
    styleMap: [
      "p[style-name='Heading 1'] => h2:fresh",
      "p[style-name='Heading 2'] => h3:fresh",
      "p[style-name='Heading 3'] => h4:fresh",
      "p[style-name='Heading 4'] => h5:fresh",
      "p[style-name='Heading 5'] => h6:fresh",
      "p[style-name='Heading 6'] => h6:fresh",
      "p[style-name='Title'] => h2:fresh",
      "p[style-name='Subtitle'] => h3:fresh",
      "b => strong",
      "i => em",
    ],
    convertImage: mammoth.images.imgElement(async (image: any) => {
      try {
        const imageBuffer = await image.read();
        const contentType = image.contentType || "image/png";
        const extension = contentType.split("/")[1] || "png";
        const blob = new Blob([imageBuffer], { type: contentType });
        const imageFile = new File(
          [blob],
          `word-img-${Date.now()}-${Math.random().toString(36).substring(2, 7)}.${extension}`,
          { type: contentType }
        );

        const s3Url = await uploadImageToS3(imageFile, "blog-content");
        return { src: s3Url };
      } catch (err) {
        console.error("Failed to upload image from docx:", err);
        return { src: "" };
      }
    }),
  };

  const result = await mammoth.convertToHtml({ arrayBuffer }, options);
  return result.value;
}

function extractImagesFromRtf(rtf: string): { hex: string; type: string }[] {
  const images: { hex: string; type: string }[] = [];
  const pictRegex = /{\\pict[\s\S]*?\\(pngblip|jpegblip|wmetafile\d*)[\s\S]*?\s+([0-9a-fA-F\s]+)}/g;
  let match;
  while ((match = pictRegex.exec(rtf)) !== null) {
    const rawType = match[1];
    const hex = match[2].replace(/\s+/g, "");
    if (hex.length > 32) {
      const type = rawType.includes("jpeg") ? "image/jpeg" : "image/png";
      images.push({ hex, type });
    }
  }
  return images;
}

function hexToBlob(hex: string, type: string): Blob {
  const bytes = new Uint8Array(Math.ceil(hex.length / 2));
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = parseInt(hex.substring(i * 2, i * 2 + 2), 16);
  }
  return new Blob([bytes], { type });
}

const BlogEditor = ({ value, onChange }: BlogEditorProps) => {
  const [importing, setImporting] = useState(false);
  const [importStatus, setImportStatus] = useState("");
  const docxInputRef = useRef<HTMLInputElement>(null);
  const editorRef = useRef<any>(null);

  const handleDocxImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setImporting(true);
    setImportStatus("Importing Word document...");
    try {
      const html = await convertDocxToHtml(file, (msg) => setImportStatus(msg));
      if (html) {
        if (editorRef.current) {
          editorRef.current.insertContent(html);
        } else {
          onChange((value ? value + "<p>&nbsp;</p>" : "") + html);
        }
      }
    } catch (err: any) {
      console.error("Docx import failed:", err);
      alert(err?.message || "Failed to import Word document. Please try again.");
    } finally {
      setImporting(false);
      setImportStatus("");
      if (docxInputRef.current) docxInputRef.current.value = "";
    }
  };

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center justify-between gap-3 p-3 bg-blue-50/60 border border-blue-200/80 rounded-lg text-xs sm:text-sm">
        <div className="flex items-center gap-2 text-[#0A3D62] font-medium">
          <FileText className="w-4 h-4 text-[#0A3D62]" />
          <span>Need to copy from Word? Import your <strong>.docx</strong> file directly with all images preserved:</span>
        </div>

        <div className="flex items-center gap-2">
          <input
            ref={docxInputRef}
            type="file"
            accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            onChange={handleDocxImport}
            className="hidden"
            id="docx-file-input"
          />
          <button
            type="button"
            disabled={importing}
            onClick={() => docxInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#0A3D62] hover:bg-[#072d4a] text-white text-xs font-semibold shadow-sm transition-colors cursor-pointer disabled:opacity-50"
          >
            {importing ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>{importStatus || "Importing..."}</span>
              </>
            ) : (
              <>
                <UploadCloud className="w-3.5 h-3.5" />
                <span>Import Word (.docx)</span>
              </>
            )}
          </button>
        </div>
      </div>

      <Editor
        tinymceScriptSrc="/tinymce/tinymce.min.js"
        licenseKey="gpl"
        value={value}
        onEditorChange={onChange}
        onInit={(_evt, editor) => {
          editorRef.current = editor;
        }}
        init={{
          min_height: 420,
          max_height: 800,
          autoresize_bottom_margin: 24,
          menubar: "file edit view insert format tools table help",
          branding: false,
          promotion: false,
          toolbar_mode: "wrap",
          block_formats:
            "Paragraph=p; Heading 2=h2; Heading 3=h3; Heading 4=h4; Heading 5=h5; Heading 6=h6; Preformatted=pre",
          plugins: [
            "advlist",
            "autolink",
            "autoresize",
            "autosave",
            "accordion",
            "anchor",
            "charmap",
            "code",
            "codesample",
            "directionality",
            "emoticons",
            "fullscreen",
            "help",
            "image",
            "importcss",
            "insertdatetime",
            "link",
            "lists",
            "media",
            "nonbreaking",
            "pagebreak",
            "preview",
            "quickbars",
            "searchreplace",
            "table",
            "visualblocks",
            "visualchars",
            "wordcount",
          ],
          toolbar:
            "undo redo | restoredraft | blocks fontfamily fontsize | " +
            "bold italic underline strikethrough | forecolor backcolor removeformat | " +
            "alignleft aligncenter alignright alignjustify lineheight | " +
            "bullist numlist outdent indent | " +
            "link image media table | toc | charmap emoticons codesample | " +
            "accordion pagebreak nonbreaking anchor insertdatetime | " +
            "visualblocks visualchars ltr rtl | " +
            "searchreplace preview fullscreen code help",
          quickbars_selection_toolbar:
            "bold italic underline | forecolor | quicklink blockquote",
          quickbars_insert_toolbar: false,
          content_style:
            "body { font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 15px; } " +
            "a { color: #f97316; text-decoration: none; font-weight: 500; } a:hover { color: #ea580c; text-decoration: none; } " +
            "a strong, a b, a span, a em { color: inherit; text-decoration: none; font-weight: 500; } " +
            ".mce-toc { border: 1px solid #e5e7eb; border-radius: 8px; padding: 12px 20px; background: #fafafa; } " +
            ".mce-toc h3 { margin: 0 0 8px; font-size: 14px; text-transform: uppercase; letter-spacing: .03em; color: #6b7280; } " +
            ".mce-toc ul { margin: 0; padding-left: 20px; } " +
            "img { max-width: 100%; height: auto; border-radius: 6px; }",
          font_family_formats:
            "Inter='Inter',-apple-system,sans-serif; Arial=arial,helvetica,sans-serif; Georgia=georgia,palatino,serif; " +
            "Times New Roman='times new roman',times,serif; Courier New='courier new',courier,monospace; Verdana=verdana,geneva,sans-serif",
          paste_data_images: true,
          automatic_uploads: true,
          images_reuse_filename: true,
          paste_webkit_styles: "all",
          paste_retain_style_properties: "all",
          file_picker_types: "image",
          file_picker_callback: (callback: (url: string, meta?: Record<string, any>) => void) => {
            const input = document.createElement("input");
            input.setAttribute("type", "file");
            input.setAttribute("accept", "image/*");
            input.onchange = async () => {
              const file = input.files?.[0];
              if (!file) return;
              try {
                const url = await uploadImageToS3(file, "blog-content");
                callback(url, { alt: file.name, title: file.name });
              } catch (err: any) {
                console.error("Failed to upload image:", err);
                alert(err?.message || "Failed to upload image. Please try again.");
              }
            };
            input.click();
          },
          images_upload_handler: async (blobInfo: any) => {
            try {
              const blob = blobInfo.blob();
              const filename = blobInfo.filename() || `blog-img-${Date.now()}.png`;
              const file = new File([blob], filename, {
                type: blob.type || "image/png",
              });
              const url = await uploadImageToS3(file, "blog-content");
              return url;
            } catch (err: any) {
              console.error("Failed to upload pasted/inserted image:", err);
              throw new Error(err?.message || "Failed to upload image to S3");
            }
          },
          setup: (editor: any) => {
            editor.on("paste", async (e: ClipboardEvent) => {
              const rtf = e.clipboardData?.getData("text/rtf");
              if (rtf && rtf.includes("\\pict")) {
                const rtfImages = extractImagesFromRtf(rtf);
                if (rtfImages.length > 0) {
                  setTimeout(async () => {
                    for (let i = 0; i < rtfImages.length; i++) {
                      try {
                        const { hex, type } = rtfImages[i];
                        const blob = hexToBlob(hex, type);
                        const file = new File([blob], `word-pasted-${Date.now()}-${i}.${type.split("/")[1]}`, { type });
                        const s3Url = await uploadImageToS3(file, "blog-content");

                        const docImages = editor.dom.select("img", editor.getBody());
                        for (const img of docImages) {
                          if (!img.src || img.src.startsWith("file:") || img.src.startsWith("blob:") || img.src.includes("clip_image")) {
                            img.src = s3Url;
                            editor.fire("change");
                            break;
                          }
                        }
                      } catch (uploadErr) {
                        console.error("Failed to upload RTF image:", uploadErr);
                      }
                    }
                  }, 200);
                }
              }
            });

            editor.on("drop", async (e: DragEvent) => {
              const files = e.dataTransfer?.files;
              if (files && files.length > 0) {
                const firstFile = files[0];
                if (firstFile.name.endsWith(".docx")) {
                  e.preventDefault();
                  try {
                    editor.notificationManager.open({
                      text: "Converting and uploading Word document...",
                      type: "info",
                      timeout: 3000,
                    });
                    const html = await convertDocxToHtml(firstFile);
                    editor.insertContent(html);
                  } catch (err) {
                    console.error("Docx drop failed:", err);
                  }
                  return;
                }

                const imageFiles = Array.from(files).filter((f) => f.type.startsWith("image/"));
                if (imageFiles.length > 0) {
                  e.preventDefault();
                  for (const file of imageFiles) {
                    try {
                      const url = await uploadImageToS3(file, "blog-content");
                      editor.insertContent(`<img src="${url}" alt="${file.name}" style="max-width: 100%; height: auto;" />`);
                    } catch (err) {
                      console.error("Failed to upload dropped image:", err);
                    }
                  }
                }
              }
            });

            const insertToc = () => {
              let headings = editor.dom.select("h1,h2,h3,h4,h5,h6", editor.getBody());

              if (!headings.length) {
                const paragraphs = editor.dom.select("p", editor.getBody());
                const detectedBoldHeadings: HTMLElement[] = [];

                paragraphs.forEach((p: HTMLElement) => {
                  const text = (p.textContent || "").trim();
                  if (!text || text.length > 120) return;
                  const strong = p.querySelector("strong, b");
                  if (
                    (strong && strong.textContent?.trim() === text) ||
                    (p.className && p.className.toLowerCase().includes("heading")) ||
                    (/^(\d+[\.\)]|\bStep\s+\d+|\bSection\s+\d+)/i.test(text) && text.length < 80)
                  ) {
                    detectedBoldHeadings.push(p);
                  }
                });

                if (detectedBoldHeadings.length > 0) {
                  detectedBoldHeadings.forEach((p: HTMLElement) => {
                    const h2 = editor.dom.create("h2", {}, p.innerHTML);
                    p.parentNode?.replaceChild(h2, p);
                  });
                  headings = editor.dom.select("h1,h2,h3,h4,h5,h6", editor.getBody());
                }
              }

              if (!headings.length) {
                editor.notificationManager.open({
                  text: "Please add some headings first. Select any text and choose 'Heading 2' or 'Heading 3' from the Paragraph/Blocks dropdown in the toolbar.",
                  type: "warning",
                  timeout: 6000,
                });
                return;
              }

              const items = headings
                .map((h: HTMLElement, i: number) => {
                  if (!h.id) h.id = `toc-heading-${i}-${Date.now()}`;
                  const level = parseInt(h.tagName.substring(1), 10) || 2;
                  const indent = Math.max(0, (level - 2) * 16);
                  return `<li style="margin-left:${indent}px"><a href="#${h.id}">${h.textContent?.trim()}</a></li>`;
                })
                .join("");

              const tocHtml = `<div class="mce-toc" contenteditable="false"><h3>Table of Contents</h3><ul>${items}</ul></div><p>&nbsp;</p>`;

              const existingToc = editor.dom.select(".mce-toc", editor.getBody())[0];
              if (existingToc) {
                existingToc.outerHTML = tocHtml;
                editor.notificationManager.open({
                  text: "Table of Contents updated successfully!",
                  type: "success",
                  timeout: 3000,
                });
              } else {
                editor.insertContent(tocHtml);
                editor.notificationManager.open({
                  text: "Table of Contents inserted!",
                  type: "success",
                  timeout: 3000,
                });
              }
              editor.fire("change");
            };

            editor.ui.registry.addButton("toc", {
              icon: "toc",
              text: "TOC",
              tooltip: "Insert table of contents",
              onAction: insertToc,
            });

            editor.ui.registry.addMenuItem("toc", {
              icon: "toc",
              text: "Table of contents",
              onAction: insertToc,
            });
          },
        }}
      />
    </div>
  );
};

export default BlogEditor;

