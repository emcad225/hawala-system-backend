import multer, {
  type FileFilterCallback,
  type StorageEngine,
} from "multer";
import type { Request } from "express";
import path from "path";
import fs from "fs";
import crypto from "crypto";

const uploadDirectory = path.join(
  process.cwd(),
  "private_uploads",
  "identity"
);

fs.mkdirSync(uploadDirectory, { recursive: true });

const MAX_FILE_SIZE = 5 * 1024 * 1024;

const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

const ALLOWED_EXTENSIONS = new Set([
  ".jpg",
  ".jpeg",
  ".png",
  ".webp",
]);

function getExtension(file: Express.Multer.File) {
  return path.extname(file.originalname).toLowerCase();
}

function isJpeg(buffer: Buffer) {
  return buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
}

function isPng(buffer: Buffer) {
  return buffer.length >= 8 && buffer.subarray(0, 8).equals(Buffer.from([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
  ]));
}

function isWebp(buffer: Buffer) {
  return buffer.length >= 12 &&
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP";
}

function matchesRealType(buffer: Buffer, mime: string) {
  if (mime === "image/jpeg") return isJpeg(buffer);
  if (mime === "image/png") return isPng(buffer);
  if (mime === "image/webp") return isWebp(buffer);
  return false;
}

const storage: StorageEngine = {
  _handleFile(_req, file, callback) {
    const chunks: Buffer[] = [];
    let totalSize = 0;
    let exceeded = false;

    file.stream.on("data", (chunk: Buffer) => {
      if (exceeded) return;

      totalSize += chunk.length;
      if (totalSize > MAX_FILE_SIZE) {
        exceeded = true;
        file.stream.destroy(new Error("حجم صورة الهوية يتجاوز 5 ميغابايت"));
        return;
      }

      chunks.push(chunk);
    });

    file.stream.on("error", (error) => callback(error));

    file.stream.on("end", async () => {
      try {
        if (exceeded) return;
        if (totalSize === 0) {
          return callback(new Error("ملف الهوية فارغ"));
        }
        if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
          return callback(new Error("يسمح فقط بصور JPG أو PNG أو WEBP"));
        }

        const extension = getExtension(file);
        if (!ALLOWED_EXTENSIONS.has(extension)) {
          return callback(new Error("امتداد صورة الهوية غير مسموح"));
        }

        const buffer = Buffer.concat(chunks);
        if (!matchesRealType(buffer, file.mimetype)) {
          return callback(new Error("محتوى الملف لا يطابق نوع الصورة المعلن"));
        }

        const finalExtension = file.mimetype === "image/jpeg" ? ".jpg" : extension;
        const filename = `identity-${crypto.randomUUID()}${finalExtension}`;
        const destination = path.join(uploadDirectory, filename);

        await fs.promises.writeFile(destination, buffer, { flag: "wx" });

        callback(null, {
          destination: uploadDirectory,
          filename,
          path: destination,
          size: buffer.length,
        });
      } catch (error) {
        callback(error instanceof Error ? error : new Error("فشل حفظ صورة الهوية"));
      }
    });
  },

  _removeFile(_req, file, callback) {
    if (!file.path) return callback(null);

    fs.promises.unlink(file.path)
      .then(() => callback(null))
      .catch((error) => {
        if (error && typeof error === "object" && "code" in error && error.code === "ENOENT") {
          return callback(null);
        }
        callback(error instanceof Error ? error : new Error("فشل حذف ملف الهوية"));
      });
  },
};

const fileFilter = (_req: Request, file: Express.Multer.File, cb: FileFilterCallback) => {
  if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
    return cb(new Error("يسمح فقط بصور JPG أو PNG أو WEBP"));
  }

  if (!ALLOWED_EXTENSIONS.has(getExtension(file))) {
    return cb(new Error("امتداد صورة الهوية غير مسموح"));
  }

  cb(null, true);
};

export const uploadIdentity = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: MAX_FILE_SIZE,
    files: 1,
    fields: 10,
    parts: 11,
  },
});
