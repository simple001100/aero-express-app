import { Request, Response } from 'express';
import Container from 'typedi';
import { FileService } from './file.service';

export async function downloadFileHandler(
  req: Request,
  res: Response,
): Promise<void> {
  try {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) {
      res.status(400).json({ error: 'Invalid id' });
      return;
    }

    const fileService = Container.get(FileService);
    const { absolutePath, originalName } =
      await fileService.getDownloadFilePath(id);

    res.download(absolutePath, originalName, (err) => {
      if (err && !res.headersSent) {
        res.status(500).json({ error: 'Failed to download file' });
      }
    });
  } catch (error: any) {
    if (!res.headersSent) {
      if (error.httpCode) {
        res.status(error.httpCode).json({ error: error.message });
      } else {
        res
          .status(500)
          .json({ error: error.message || 'Internal server error' });
      }
    }
  }
}
