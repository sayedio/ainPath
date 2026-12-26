/**
 * Makes a phone picture small enough for a slow connection and for the AI: 1280 pixels on the longer
 * side, where chat text is still easy to read. Drawing it on a canvas also turns it the right way up
 * and leaves out hidden details such as the place where the photo was taken.
 */
export async function forReading(file: File, maxEdge = 1280): Promise<File> {
  if (!/^image\/(png|jpe?g|webp)$/.test(file.type)) return file;
  const picture = await createImageBitmap(file, { imageOrientation: "from-image" });
  const scale = Math.min(1, maxEdge / Math.max(picture.width, picture.height));
  if (scale === 1 && file.type === "image/png" && file.size <= 600 * 1024) {
    picture.close();
    return file;
  }
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(picture.width * scale);
  canvas.height = Math.round(picture.height * scale);
  const pen = canvas.getContext("2d");
  if (!pen) return file;
  pen.imageSmoothingQuality = "high";
  pen.drawImage(picture, 0, 0, canvas.width, canvas.height);
  picture.close();
  const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/jpeg", 0.86));
  return blob ? new File([blob], file.name.replace(/\.\w+$/, "") + ".jpg", { type: "image/jpeg" }) : file;
}
