import { createWorker } from "tesseract.js";
import sharp from "sharp";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let workerPromise = null;

async function getWorker() {
  if (workerPromise) return workerPromise;
  workerPromise = (async () => {
    try {
      // Attempt to use local traineddata if available to avoid download issues
      const langPath = path.resolve(__dirname, '../../');
      console.log(`Initializing Tesseract worker (langPath: ${langPath})...`);
      
      const worker = await createWorker("eng", 1, {
        langPath: langPath,
        gzip: false,
        logger: m => {
             // Only log progress to avoid spamming
             if (m.status === 'recognizing text' && (m.progress * 100) % 20 === 0) {
                 console.log(`OCR Progress: ${Math.round(m.progress * 100)}%`);
             }
        }
      });
      return worker;
    } catch (err) {
      console.error("Failed to initialize Tesseract worker:", err);
      // Fallback to default (downloading) if local fails
      console.log("Falling back to default Tesseract initialization...");
      const worker = await createWorker("eng");
      return worker;
    }
  })();
  return workerPromise;
}

export async function extractTextFromImage(buffer) {
  let normalized;
  try {
    normalized = await sharp(buffer)
      .rotate()
      .resize({ width: 1800, withoutEnlargement: true })
      .png()
      .toBuffer();
  } catch (error) {
    console.error("Sharp error:", error);
    const err = new Error("Invalid or unsupported image file");
    err.status = 400;
    throw err;
  }

  try {
    const worker = await getWorker();
    const result = await worker.recognize(normalized);
    const text = String(result?.data?.text ?? "").trim();
    const confRaw = Number(result?.data?.confidence ?? 0);
    const confidence = Math.max(0, Math.min(1, confRaw / 100));
    return {
      raw_text: text,
      confidence: Number.isFinite(confidence) ? confidence : 0
    };
  } catch (error) {
    console.error("OCR Execution Error:", error);
    throw new Error("OCR processing failed: " + error.message);
  }
}
