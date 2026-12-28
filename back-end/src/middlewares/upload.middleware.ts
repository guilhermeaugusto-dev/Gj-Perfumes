import multer from 'multer';
import { rateLimit } from 'express-rate-limit';

import type { RequestHandler } from 'express';

export const limitarUpload = rateLimit({
  windowMs: 60 * 1000,
  limit: 10,

  keyGenerator: (_req, res) =>
    String(res.locals.administrador.id),

  standardHeaders: 'draft-8',
  legacyHeaders: false,

  message: {
    message: 'Muitos uploads. Aguarde um minuto.',
  },
});

const uploadImagem = multer({

  storage: multer.memoryStorage(),

  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 1,
    fields: 0,
  },

  fileFilter: (_req, file, callback) => {

    const formatosPermitidos = [
      'image/jpeg',
      'image/png',
      'image/webp',
    ];

    if (!formatosPermitidos.includes(file.mimetype)) {
      callback(new Error('Formato inválido.'));
      return;
    }

    callback(null, true);
  },

}).single('imagem');

const uploadImagens = multer({

  storage: multer.memoryStorage(),

  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 10,
    fields: 0,
  },

  fileFilter: (_req, file, callback) => {

    const formatosPermitidos = [
      'image/jpeg',
      'image/png',
      'image/webp',
    ];

    if (!formatosPermitidos.includes(file.mimetype)) {
      callback(new Error('Formato inválido.'));
      return;
    }

    callback(null, true);
  },

}).array('imagens', 10);

export const receberImagem: RequestHandler =
  (req, res, next) => {

    if (!req.is('multipart/form-data')) {
      res.status(415).json({
        message: 'Formato de envio inválido.',
      });
      return;
    }

    uploadImagem(req, res, (error: unknown) => {

      if (error instanceof multer.MulterError) {

        if (error.code === 'LIMIT_FILE_SIZE') {
          res.status(413).json({
            message: 'A fotografia deve ter até 5 MB.',
          });
          return;
        }

        res.status(400).json({
          message: 'Envio de fotografia inválido.',
        });

        return;
      }

      if (error || !req.file) {
        res.status(400).json({
          message: 'Envie uma fotografia JPEG, PNG ou WebP.',
        });
        return;
      }

      next();
    });
  };

export const receberImagens: RequestHandler =
  (req, res, next) => {

    if (!req.is('multipart/form-data')) {
      res.status(415).json({
        message: 'Formato de envio inválido.',
      });
      return;
    }

    uploadImagens(req, res, (error: unknown) => {

      if (error instanceof multer.MulterError) {

        if (error.code === 'LIMIT_FILE_SIZE') {
          res.status(413).json({
            message: 'Cada fotografia deve ter até 5 MB.',
          });
          return;
        }

        res.status(400).json({
          message: 'Envio de fotografias inválido.',
        });

        return;
      }

      if (error || !Array.isArray(req.files) || req.files.length === 0) {
        res.status(400).json({
          message: 'Envie fotografias JPEG, PNG ou WebP.',
        });
        return;
      }

      next();
    });
  };