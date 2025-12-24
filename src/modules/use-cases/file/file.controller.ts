import 'reflect-metadata';
import path from 'path';
import multer from 'multer';
import {
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  QueryParam,
  Req,
  Res,
  UseBefore,
  BadRequestError,
} from 'routing-controllers';
import { Service } from 'typedi';
import {
  AuthMiddleware,
  AuthRequest,
} from '../../../common/middlewares/auth.middleware';
import { FileService } from './file.service';

const uploadDir = path.join(process.cwd(), 'uploads');

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, uploadDir);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname);
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, `${uniqueSuffix}${ext}`);
  },
});

const upload = multer({ storage });

@Controller('/file')
@Service()
export class FileController {
  constructor(private readonly fileService: FileService) {}

  private getFileFromRequest(req: AuthRequest): Express.Multer.File {
    const file = (req as any).file as Express.Multer.File | undefined;
    if (!file) {
      throw new BadRequestError('File is required');
    }
    return file;
  }

  private validateIdParam(id: unknown): number {
    try {
      return this.fileService.validateId(id);
    } catch (error) {
      throw new BadRequestError('Invalid id');
    }
  }

  @Post('/upload')
  @UseBefore(AuthMiddleware)
  @UseBefore(upload.single('file'))
  async upload(@Req() req: AuthRequest) {
    const userId = req.user?.id ?? null;
    const file = this.getFileFromRequest(req);

    const saved = await this.fileService.uploadFile(userId, file);
    return saved.dataValues;
  }

  @Get('/list')
  @UseBefore(AuthMiddleware)
  async list(
    @QueryParam('list_size') listSize?: number,
    @QueryParam('page') page?: number,
  ) {
    return this.fileService.listFiles({
      listSize,
      page,
    });
  }

  @Delete('/delete/:id')
  @UseBefore(AuthMiddleware)
  async delete(@Param('id') id: number) {
    const numericId = this.validateIdParam(id);
    await this.fileService.deleteFile(numericId);
    return { success: true };
  }

  @Get('/:id')
  @UseBefore(AuthMiddleware)
  async getInfo(@Param('id') id: number) {
    const numericId = this.validateIdParam(id);
    const file = await this.fileService.getFileByIdOrFail(numericId);
    return file;
  }

  @Put('/update/:id')
  @UseBefore(AuthMiddleware)
  @UseBefore(upload.single('file'))
  async update(@Param('id') id: number, @Req() req: AuthRequest) {
    const numericId = this.validateIdParam(id);
    const userId = req.user?.id ?? null;
    const file = this.getFileFromRequest(req);

    return this.fileService.updateFile(numericId, userId, file);
  }
}
