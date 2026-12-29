export function deliveryNoteAttachment(note: string, version: number): File {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");
  if (!context) throw new Error("ساخت پیوست توضیحات ممکن نیست.");

  const width = 1000;
  const padding = 44;
  const lineHeight = 38;
  const font = '24px Tahoma, Arial, sans-serif';
  context.font = font;

  const lines: string[] = [];
  for (const paragraph of note.split(/\r?\n/)) {
    let line = "";
    for (const word of paragraph.split(/\s+/).filter(Boolean)) {
      const combined = line ? `${line} ${word}` : word;
      if (context.measureText(combined).width <= width - padding * 2) {
        line = combined;
        continue;
      }
      if (line) lines.push(line);
      line = "";
      for (const character of word) {
        if (context.measureText(line + character).width > width - padding * 2) {
          lines.push(line);
          line = "";
        }
        line += character;
      }
    }
    lines.push(line);
  }
  if (lines.length > 200) throw new Error("تعداد خط‌های توضیحات را کمتر کنید.");

  canvas.width = width;
  canvas.height = padding * 2 + 60 + lines.length * lineHeight;
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = "#242830";
  context.textAlign = "right";
  context.direction = "rtl";
  context.font = 'bold 28px Tahoma, Arial, sans-serif';
  context.fillText(`توضیحات ارسال نسخه ${version.toLocaleString("fa-IR")}`, width - padding, padding + 24);
  context.font = font;
  lines.forEach((line, index) => context.fillText(line, width - padding, padding + 70 + index * lineHeight));

  const png = canvas.toDataURL("image/png");
  const bytes = Uint8Array.from(atob(png.slice(png.indexOf(",") + 1)), character => character.charCodeAt(0));
  return new File([bytes], "delivery-note.png", { type: "image/png" });
}
