import multer from 'multer';
import path from 'path';
import { Request, Response, NextFunction } from 'express';
import { AppError } from '../../../shared/errors';
import { logger } from '../../../infrastructure/monitoring/logger';

// Configure storage
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    // Determine upload directory based on file type
    let uploadDir = 'uploads/';
    
    if (file.fieldname === 'profileImage') {
      uploadDir += 'profiles/';
    } else if (file.fieldname === 'restaurantImage') {
      uploadDir += 'restaurants/';
    } else if (file.fieldname === 'menuImage') {
      uploadDir += 'menus/';
    } else if (file.fieldname === 'foodImage') {
      uploadDir += 'food/';
    } else {
      uploadDir += 'general/';
    }
    
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    // Generate unique filename
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const ext = path.extname(file.originalname);
    const name = path.basename(file.originalname, ext);
    cb(null, `${name}-${uniqueSuffix}${ext}`);
  }
});

// File filter function
const fileFilter = (req: Request, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
  // Check file type
  const allowedMimes = [
    'image/jpeg',
    'image/jpg', 
    'image/png',
    'image/gif',
    'image/webp'
  ];
  
  if (allowedMimes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new AppError('Invalid file type. Only images (JPEG, PNG, GIF, WebP) are allowed.', 400));
  }
};

// Configure multer
const upload = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB limit
    files: 5 // Maximum 5 files per request
  }
});

/**
 * Single File Upload Middleware
 * Handles single file uploads
 */
export const uploadSingle = (fieldName: string) => {
  return (req: Request, res: Response, next: NextFunction) => {
    const uploadHandler = upload.single(fieldName);
    
    uploadHandler(req, res, (err) => {
      if (err) {
        if (err instanceof multer.MulterError) {
          if (err.code === 'LIMIT_FILE_SIZE') {
            return next(new AppError('File too large. Maximum size is 5MB.', 400));
          }
          if (err.code === 'LIMIT_FILE_COUNT') {
            return next(new AppError('Too many files. Maximum is 5 files per request.', 400));
          }
          if (err.code === 'LIMIT_UNEXPECTED_FILE') {
            return next(new AppError(`Unexpected field name. Expected: ${fieldName}`, 400));
          }
        }
        return next(err);
      }
      
      // Log successful upload
      if (req.file) {
        logger.info(`File uploaded successfully: ${req.file.filename}`, {
          originalName: req.file.originalname,
          size: req.file.size,
          mimetype: req.file.mimetype,
          userId: (req as any).userId
        });
      }
      
      next();
    });
  };
};

/**
 * Multiple Files Upload Middleware
 * Handles multiple file uploads
 */
export const uploadMultiple = (fieldName: string, maxCount: number = 5) => {
  return (req: Request, res: Response, next: NextFunction) => {
    const uploadHandler = upload.array(fieldName, maxCount);
    
    uploadHandler(req, res, (err) => {
      if (err) {
        if (err instanceof multer.MulterError) {
          if (err.code === 'LIMIT_FILE_SIZE') {
            return next(new AppError('File too large. Maximum size is 5MB.', 400));
          }
          if (err.code === 'LIMIT_FILE_COUNT') {
            return next(new AppError(`Too many files. Maximum is ${maxCount} files per request.`, 400));
          }
          if (err.code === 'LIMIT_UNEXPECTED_FILE') {
            return next(new AppError(`Unexpected field name. Expected: ${fieldName}`, 400));
          }
        }
        return next(err);
      }
      
      // Log successful uploads
      if (req.files && Array.isArray(req.files)) {
        logger.info(`${req.files.length} files uploaded successfully`, {
          files: req.files.map(file => ({
            filename: file.filename,
            originalName: file.originalname,
            size: file.size,
            mimetype: file.mimetype
          })),
          userId: (req as any).userId
        });
      }
      
      next();
    });
  };
};

/**
 * Mixed Fields Upload Middleware
 * Handles uploads with different field names
 */
export const uploadFields = (fields: multer.Field[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
    const uploadHandler = upload.fields(fields);
    
    uploadHandler(req, res, (err) => {
      if (err) {
        if (err instanceof multer.MulterError) {
          if (err.code === 'LIMIT_FILE_SIZE') {
            return next(new AppError('File too large. Maximum size is 5MB.', 400));
          }
          if (err.code === 'LIMIT_FILE_COUNT') {
            return next(new AppError('Too many files uploaded.', 400));
          }
          if (err.code === 'LIMIT_UNEXPECTED_FILE') {
            return next(new AppError('Unexpected field name in file upload.', 400));
          }
        }
        return next(err);
      }
      
      // Log successful uploads
      if (req.files) {
        const files = req.files as { [fieldname: string]: Express.Multer.File[] };
        const totalFiles = Object.values(files).flat().length;
        
        logger.info(`${totalFiles} files uploaded successfully across ${Object.keys(files).length} fields`, {
          fields: Object.keys(files),
          userId: (req as any).userId
        });
      }
      
      next();
    });
  };
};

/**
 * Profile Image Upload Middleware
 * Specific middleware for profile image uploads
 */
export const uploadProfileImage = uploadSingle('profileImage');

/**
 * Restaurant Image Upload Middleware
 * Specific middleware for restaurant image uploads
 */
export const uploadRestaurantImage = uploadSingle('restaurantImage');

/**
 * Menu Image Upload Middleware
 * Specific middleware for menu image uploads
 */
export const uploadMenuImage = uploadSingle('menuImage');

/**
 * Food Image Upload Middleware
 * Specific middleware for food item image uploads
 */
export const uploadFoodImage = uploadSingle('foodImage');

/**
 * Multiple Food Images Upload Middleware
 * Specific middleware for multiple food item image uploads
 */
export const uploadFoodImages = uploadMultiple('foodImages', 10);

/**
 * Memory Storage Upload Middleware
 * For temporary file processing (e.g., image resizing)
 */
export const uploadToMemory = multer({
  storage: multer.memoryStorage(),
  fileFilter: fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB limit
    files: 5
  }
});

/**
 * Custom Upload Middleware
 * Allows custom configuration
 */
export const createCustomUpload = (options: {
  destination?: string;
  fileSize?: number;
  maxFiles?: number;
  allowedMimes?: string[];
}) => {
  const customStorage = options.destination 
    ? multer.diskStorage({
        destination: options.destination,
        filename: (req, file, cb) => {
          const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
          const ext = path.extname(file.originalname);
          const name = path.basename(file.originalname, ext);
          cb(null, `${name}-${uniqueSuffix}${ext}`);
        }
      })
    : multer.memoryStorage();

  const customFileFilter = (req: Request, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
    const allowedMimes = options.allowedMimes || [
      'image/jpeg',
      'image/jpg', 
      'image/png',
      'image/gif',
      'image/webp'
    ];
    
    if (allowedMimes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new AppError('Invalid file type.', 400));
    }
  };

  return multer({
    storage: customStorage,
    fileFilter: customFileFilter,
    limits: {
      fileSize: options.fileSize || 5 * 1024 * 1024,
      files: options.maxFiles || 5
    }
  });
};
