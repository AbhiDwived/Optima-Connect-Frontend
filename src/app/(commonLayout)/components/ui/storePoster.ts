interface StorePosterOptions {
  qrUrl: string;
  logo?: string;
  brandName: string;
  brandSlug?: string;
  verified?: boolean;
  topCategoriesText: string;
  totalProducts: number;
  currentUrl: string;
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  value: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number
) {
  const words = value.split(" ");
  let line = "";
  let lineY = y;
  for (const word of words) {
    const testLine = line ? `${line} ${word}` : word;
    if (ctx.measureText(testLine).width > maxWidth && line) {
      ctx.fillText(line, x, lineY);
      line = word;
      lineY += lineHeight;
    } else {
      line = testLine;
    }
  }
  ctx.fillText(line, x, lineY);
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number
) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + width, y, x + width, y + height, radius);
  ctx.arcTo(x + width, y + height, x, y + height, radius);
  ctx.arcTo(x, y + height, x, y, radius);
  ctx.arcTo(x, y, x + width, y, radius);
  ctx.closePath();
}

function loadImageViaBlob(url: string): Promise<HTMLImageElement> {
  return fetch(url)
    .then((response) => response.blob())
    .then(
      (blob) =>
        new Promise<HTMLImageElement>((resolve, reject) => {
          const objectUrl = URL.createObjectURL(blob);
          const image = new window.Image();
          image.onload = () => {
            URL.revokeObjectURL(objectUrl);
            resolve(image);
          };
          image.onerror = (error) => {
            URL.revokeObjectURL(objectUrl);
            reject(error);
          };
          image.src = objectUrl;
        })
    );
}

export async function downloadStorePoster({
  qrUrl,
  logo,
  brandName,
  brandSlug,
  verified,
  topCategoriesText,
  totalProducts,
  currentUrl,
}: StorePosterOptions) {
  const [qrImage, logoImage] = await Promise.all([
    loadImageViaBlob(qrUrl),
    logo ? loadImageViaBlob(logo).catch(() => null) : Promise.resolve(null),
  ]);

  const width = 1000;
  const height = 1400;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas not supported");
  ctx.textAlign = "center";

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, width, height);
  ctx.strokeStyle = "#e5e7eb";
  ctx.lineWidth = 3;
  ctx.strokeRect(6, 6, width - 12, height - 12);

  const bandHeight = 260;
  const gradient = ctx.createLinearGradient(0, 0, width, bandHeight);
  gradient.addColorStop(0, "#f97316");
  gradient.addColorStop(1, "#ea580c");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, bandHeight);

  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 56px sans-serif";
  ctx.fillText("SCAN & SHOP", width / 2, 130);
  ctx.font = "22px sans-serif";
  ctx.fillText("Shop our full catalog online on Optima Connect", width / 2, 175);

  const logoRadius = 70;
  const logoCenterX = width / 2;
  const logoCenterY = bandHeight;
  ctx.save();
  ctx.beginPath();
  ctx.arc(logoCenterX, logoCenterY, logoRadius, 0, Math.PI * 2);
  ctx.fillStyle = "#ffffff";
  ctx.fill();
  if (logoImage) {
    ctx.clip();
    ctx.drawImage(
      logoImage,
      logoCenterX - logoRadius + 6,
      logoCenterY - logoRadius + 6,
      (logoRadius - 6) * 2,
      (logoRadius - 6) * 2
    );
  }
  ctx.restore();
  ctx.strokeStyle = "#f97316";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(logoCenterX, logoCenterY, logoRadius, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = "#111827";
  ctx.font = "bold 40px sans-serif";
  const nameY = logoCenterY + logoRadius + 55;
  wrapCanvasText(ctx, brandName, width / 2, nameY, width - 160, 46);

  if (verified) {
    const badgeText = "GST-VERIFIED SELLER";
    ctx.font = "bold 18px sans-serif";
    const badgeWidth = ctx.measureText(badgeText).width + 48;
    const badgeY = nameY + 55;
    drawRoundedRect(ctx, width / 2 - badgeWidth / 2, badgeY, badgeWidth, 40, 20);
    ctx.fillStyle = "#16a34a";
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.fillText(badgeText, width / 2, badgeY + 27);
  }

  const qrSize = 560;
  const qrCardPadding = 24;
  const qrTop = verified ? 620 : 580;
  drawRoundedRect(
    ctx,
    width / 2 - qrSize / 2 - qrCardPadding,
    qrTop,
    qrSize + qrCardPadding * 2,
    qrSize + qrCardPadding * 2,
    16
  );
  ctx.fillStyle = "#ffffff";
  ctx.fill();
  ctx.strokeStyle = "#e5e7eb";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.drawImage(qrImage, width / 2 - qrSize / 2, qrTop + qrCardPadding, qrSize, qrSize);

  let footerY = qrTop + qrSize + qrCardPadding * 2 + 60;
  ctx.fillStyle = "#111827";
  ctx.font = "bold 26px sans-serif";
  ctx.fillText("Point your phone camera at the code above", width / 2, footerY);

  footerY += 40;
  ctx.fillStyle = "#6b7280";
  ctx.font = "20px sans-serif";
  ctx.fillText(
    topCategoriesText
      ? `${totalProducts} products — ${topCategoriesText}`
      : `${totalProducts} products available`,
    width / 2,
    footerY
  );

  footerY += 50;
  ctx.strokeStyle = "#e5e7eb";
  ctx.beginPath();
  ctx.moveTo(width / 2 - 150, footerY);
  ctx.lineTo(width / 2 + 150, footerY);
  ctx.stroke();

  footerY += 40;
  ctx.fillStyle = "#f97316";
  ctx.font = "18px sans-serif";
  wrapCanvasText(ctx, currentUrl, width / 2, footerY, width - 160, 24);

  footerY += 55;
  ctx.fillStyle = "#9ca3af";
  ctx.font = "16px sans-serif";
  ctx.fillText("Powered by Optima Connect", width / 2, footerY);

  canvas.toBlob((blob) => {
    if (!blob) {
      window.open(qrUrl, "_blank");
      return;
    }
    const posterUrl = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = posterUrl;
    anchor.download = `${brandSlug || "store"}-scan-to-shop-poster.png`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(posterUrl);
  }, "image/png");
}
