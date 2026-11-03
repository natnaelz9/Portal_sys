import { existsSync, mkdirSync } from 'fs';
import { diskStorage } from 'multer';
import { extname, join } from 'path';
import { randomUUID } from 'crypto';

export const UPLOAD_ROOT = join(process.cwd(), 'uploads', 'employees');

export function ensureUploadRoot() {
  if (!existsSync(UPLOAD_ROOT)) mkdirSync(UPLOAD_ROOT, { recursive: true });
}

export const employeeFileStorage = diskStorage({
  destination: (_req, _file, cb) => {
    ensureUploadRoot();
    cb(null, UPLOAD_ROOT);
  },
  filename: (_req, file, cb) => {
    cb(null, `${randomUUID()}${extname(file.originalname).toLowerCase()}`);
  },
});

export function storedPath(storedName: string) {
  return join(UPLOAD_ROOT, storedName);
}
