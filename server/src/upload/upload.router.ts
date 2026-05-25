import { Router, Request, Response, NextFunction } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { requireAuth } from '../middleware/jwt.middleware';

const UPLOADS_DIR = path.join(__dirname, '..', '..', '..', 'client', 'public', 'uploads');
fs.mkdirSync(UPLOADS_DIR, { recursive: true });

const ALLOWED_MIMETYPES: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
  'model/gltf-binary': '.glb',
  'model/gltf+json': '.gltf',
  'application/octet-stream': '.glb',
};

const storage = multer.diskStorage({
  destination: UPLOADS_DIR,
  filename: (_req, file, cb) => {
    let ext = path.extname(file.originalname).toLowerCase();
    
    // Sanitize extension: Tránh path traversal và ký tự lạ
    if (!ext || !/^\.[a-z0-9]+$/.test(ext)) {
       ext = ALLOWED_MIMETYPES[file.mimetype] || '.bin';
    }

    // Đảm bảo không ghi đè: Timestamp + Random string an toàn
    const uniqueSuffix = `${Date.now()}-${Math.random().toString(36).substring(2, 10)}`;
    cb(null, `file-${uniqueSuffix}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 20 * 1024 * 1024 }, // Giới hạn 20MB cho ảnh và mô hình 3D
  fileFilter: (_req, file, cb) => {
    const isImage = file.mimetype.startsWith('image/');
    const is3DModel = file.originalname.match(/\.(glb|gltf)$/i) || file.mimetype.startsWith('model/');
    
    if (isImage || is3DModel) {
      cb(null, true);
    } else {
      cb(new Error('Định dạng file không được hỗ trợ. Chỉ chấp nhận ảnh hoặc mô hình 3D (glb/gltf).'));
    }
  },
});

export const uploadRouter = Router();

const uploadMiddleware = (req: Request, res: Response, next: NextFunction) => {
  const uploadSingle = upload.single('file');
  uploadSingle(req, res, (err) => {
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        res.status(400).json({ success: false, error: { code: 'FILE_TOO_LARGE', message: 'File quá lớn (tối đa 20MB).' } });
        return;
      }
      res.status(400).json({ success: false, error: { code: 'UPLOAD_ERROR', message: err.message } });
      return;
    } else if (err) {
      res.status(400).json({ success: false, error: { code: 'INVALID_FILE', message: err.message } });
      return;
    }
    next();
  });
};

uploadRouter.post('/image', requireAuth, uploadMiddleware, (req: Request, res: Response) => {
  if (!req.file) {
    res.status(400).json({ success: false, error: { code: 'NO_FILE', message: 'Không có file.' } });
    return;
  }
  res.json({ success: true, data: { url: `/uploads/${req.file.filename}` } });
});
