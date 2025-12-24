import 'reflect-metadata';
import { Service } from 'typedi';
import path from 'path';
import { promises as fs } from 'fs';
import { NotFoundError } from 'routing-controllers';
import { FileEntity } from '../../database/models';

export interface FileListQuery {
  listSize?: number;
  page?: number;
}

export interface ParsedPaginationParams {
  listSize: number;
  page: number;
  offset: number;
  limit: number;
}

@Service()
export class FileService {
  private readonly uploadDir: string;
  private readonly defaultListSize = 10;
  private readonly defaultPage = 1;

  constructor() {
    this.uploadDir = path.join(process.cwd(), 'uploads');
    this.ensureUploadDirectoryExists();
  }

  validateId(id: unknown): number {
    const numericId = Number(id);
    if (!Number.isFinite(numericId)) {
      throw new Error('Invalid id');
    }
    return numericId;
  }

  parsePaginationParams(
    listSize?: number | string,
    page?: number | string,
  ): ParsedPaginationParams {
    const parsedListSize =
      typeof listSize === 'string' ? parseInt(listSize, 10) : listSize;
    const parsedPage = typeof page === 'string' ? parseInt(page, 10) : page;

    const validListSize =
      parsedListSize && parsedListSize > 0
        ? parsedListSize
        : this.defaultListSize;
    const validPage =
      parsedPage && parsedPage > 0 ? parsedPage : this.defaultPage;

    return {
      listSize: validListSize,
      page: validPage,
      offset: (validPage - 1) * validListSize,
      limit: validListSize,
    };
  }

  getAbsoluteFilePath(filePath: string): string {
    return path.isAbsolute(filePath)
      ? filePath
      : path.join(process.cwd(), filePath);
  }

  async ensureFileExists(filePath: string): Promise<void> {
    const absolutePath = this.getAbsoluteFilePath(filePath);
    try {
      await fs.access(absolutePath);
    } catch {
      throw new NotFoundError('File not found on disk');
    }
  }

  async getDownloadFilePath(fileId: number): Promise<{
    absolutePath: string;
    originalName: string;
  }> {
    const file = await this.getFileById(fileId);
    if (!file) {
      throw new NotFoundError('File not found');
    }

    const absolutePath = this.getAbsoluteFilePath(file.path);
    await this.ensureFileExists(file.path);

    return {
      absolutePath,
      originalName: file.originalName,
    };
  }

  private async deleteFileFromDisk(filePath: string): Promise<void> {
    const absolutePath = this.getAbsoluteFilePath(filePath);
    try {
      await fs.unlink(absolutePath);
    } catch {}
  }

  private extractFileExtension(fileName: string): string {
    return path.extname(fileName).replace('.', '');
  }

  private getRelativePath(absolutePath: string): string {
    return path.relative(process.cwd(), absolutePath);
  }

  private ensureUploadDirectoryExists(): void {
    fs.mkdir(this.uploadDir, { recursive: true }).catch(() => undefined);
  }

  getUploadDir(): string {
    return this.uploadDir;
  }

  async uploadFile(
    userId: number | null,
    file: Express.Multer.File,
  ): Promise<FileEntity> {
    const extension = this.extractFileExtension(file.originalname);

    const entity = await FileEntity.create({
      userId,
      originalName: file.originalname,
      fileName: file.filename,
      extension,
      mimeType: file.mimetype,
      size: file.size,
      path: this.getRelativePath(file.path),
    });

    return entity;
  }

  async listFiles(query: FileListQuery) {
    const { listSize, page, offset, limit } = this.parsePaginationParams(
      query.listSize,
      query.page,
    );

    const { rows, count } = await FileEntity.findAndCountAll({
      offset,
      limit,
      order: [['createdAt', 'DESC']],
    });

    return {
      items: rows.map((row) => row.dataValues),
      total: count,
      page,
      listSize,
      totalPages: Math.ceil(count / listSize),
    };
  }

  async getFileById(id: number): Promise<FileEntity | null> {
    return FileEntity.findByPk(id);
  }

  async getFileByIdOrFail(id: number): Promise<FileEntity> {
    const file = await this.getFileById(id);
    if (!file) {
      throw new NotFoundError('File not found');
    }
    return file;
  }

  async deleteFile(id: number): Promise<void> {
    const file = await FileEntity.findByPk(id);
    if (!file) {
      return;
    }

    await this.deleteFileFromDisk(file.path);
    await file.destroy();
  }

  async updateFile(
    id: number,
    userId: number | null,
    file: Express.Multer.File,
  ): Promise<FileEntity> {
    const existing = await this.getFileByIdOrFail(id);

    await this.deleteFileFromDisk(existing.path);

    const extension = this.extractFileExtension(file.originalname);

    existing.userId = userId;
    existing.originalName = file.originalname;
    existing.fileName = file.filename;
    existing.extension = extension;
    existing.mimeType = file.mimetype;
    existing.size = file.size;
    existing.path = this.getRelativePath(file.path);

    await existing.save();

    return existing;
  }
}
