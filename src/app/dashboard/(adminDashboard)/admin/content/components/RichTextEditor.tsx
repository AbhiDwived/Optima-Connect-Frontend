"use client";

import React, { useRef, useState } from "react";
import { Editor } from "@tinymce/tinymce-react";
import { uploadImageToS3 } from "@/lib/utils/s3Upload";
import { FileText, Loader2, UploadCloud } from "lucide-react";

interface RichTextEditorProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  minHeight?: number;
  maxHeight?: number;
  enableDocxImport?: boolean;
}

async function convertDocxToHtml(file: File, onProgress?: (msg: string) => void): Promise<string> {
  onProgress?.("Loading Word document processor...");
  const [{ default: mammoth }, arrayBuffer] = await Promise.all([
    import("mammoth"),
    file.arrayBuffer(),
  ]);

  onProgress?.("Processing Word contents and images...");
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
          `content-img-${Date.now()}-${Math.random().toString(36).substring(2, 7)}.${extension}`,
          { type: contentType }
        );

        const s3Url = await uploadImageToS3(imageFile, "marketing-content");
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

export default function RichTextEditor({
  value,
  onChange,
  placeholder = "Enter rich content...",
  minHeight = 280,
  maxHeight = 650,
  enableDocxImport = true,
}: RichTextEditorProps) {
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
    <div className="flex flex-col gap-2 w-full">
      {enableDocxImport && (
        <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 bg-blue-50/70 border border-blue-200/80 rounded-lg text-xs">
          <div className="flex items-center gap-1.5 text-[#0A3D62] font-medium">
            <FileText className="w-3.5 h-3.5 text-[#0A3D62]" />
            <span>Import formatted content from Word (<strong>.docx</strong>):</span>
          </div>

          <div className="flex items-center gap-2">
            <input
              ref={docxInputRef}
              type="file"
              accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              onChange={handleDocxImport}
              className="hidden"
            />
            <button
              type="button"
              disabled={importing}
              onClick={() => docxInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#0A3D62] hover:bg-[#072d4a] text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer disabled:opacity-50"
            >
              {importing ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>{importStatus || "Importing..."}</span>
                </>
              ) : (
                <>
                  <UploadCloud className="w-3.5 h-3.5" />
                  <span>Import .docx</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}

      <div className="border border-gray-200 rounded-xl overflow-hidden shadow-xs bg-white">
        <Editor
          tinymceScriptSrc="/tinymce/tinymce.min.js"
          licenseKey="gpl"
          value={value}
          onEditorChange={onChange}
          onInit={(_evt, editor) => {
            editorRef.current = editor;
          }}
          init={{
            placeholder,
            min_height: minHeight,
            max_height: maxHeight,
            autoresize_bottom_margin: 20,
            menubar: "file edit view insert format tools table help",
            branding: false,
            promotion: false,
            toolbar_mode: "sliding",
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
              "body { font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 14px; line-height: 1.6; color: #1f2937; } " +
              "a { color: #f97316; text-decoration: none; font-weight: 500; } " +
              "a:hover { color: #ea580c; text-decoration: none; } " +
              "a strong, a b, a span, a em { color: inherit; text-decoration: none; font-weight: 500; } " +
              ".mce-toc { border: 1px solid #e5e7eb; border-radius: 8px; padding: 12px 18px; background: #fafafa; margin: 16px 0; } " +
              ".mce-toc h3 { margin: 0 0 8px; font-size: 13px; font-weight: 700; text-transform: uppercase; letter-spacing: .03em; color: #4b5563; } " +
              ".mce-toc ul { margin: 0; padding-left: 18px; } " +
              ".mce-toc li { margin-bottom: 4px; } " +
              ".mce-toc a { color: #f97316; text-decoration: none; } " +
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
                  const url = await uploadImageToS3(file, "marketing-content");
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
                const filename = blobInfo.filename() || `img-${Date.now()}.png`;
                const file = new File([blob], filename, { type: blob.type });
                const url = await uploadImageToS3(file, "marketing-content");
                return url;
              } catch (err: any) {
                throw new Error("Image upload failed: " + err?.message);
              }
            },
            setup: (editor: any) => {
              const insertToc = () => {
                let headings = editor.dom.select("h2,h3,h4,h5,h6", editor.getBody());

                if (headings.length === 0) {
                  const paragraphs = editor.dom.select("p", editor.getBody());
                  let converted = 0;
                  paragraphs.forEach((p: HTMLElement) => {
                    const isBold =
                      p.querySelector("strong,b") &&
                      p.textContent?.trim() === p.querySelector("strong,b")?.textContent?.trim();
                    if (isBold && p.textContent && p.textContent.length < 80) {
                      const h2 = editor.dom.create("h2", {}, p.innerHTML);
                      editor.dom.replace(h2, p);
                      converted++;
                    }
                  });

                  if (converted > 0) {
                    headings = editor.dom.select("h1,h2,h3,h4,h5,h6", editor.getBody());
                  }
                }

                if (headings.length === 0) {
                  editor.notificationManager.open({
                    text: "No headings (H2-H6) found. Add some headings first to generate a Table of Contents.",
                    type: "warning",
                    timeout: 5000,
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
                tooltip: "Insert Table of Contents",
                onAction: insertToc,
              });

              editor.ui.registry.addMenuItem("toc", {
                icon: "toc",
                text: "Table of Contents",
                onAction: insertToc,
              });
            },
          }}
        />
      </div>
    </div>
  );
}
