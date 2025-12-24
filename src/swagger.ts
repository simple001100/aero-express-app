import { OpenAPIV3 } from 'openapi-types';

export const swaggerSpec: OpenAPIV3.Document = {
  openapi: '3.0.0',
  info: {
    title: 'Aero Express API',
    version: '1.0.0',
    description:
      'REST API с авторизацией по JWT, работой с файлами и MySQL (Sequelize).',
  },
  servers: [
    {
      url: '/api',
    },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
    },
    schemas: {
      SignBody: {
        type: 'object',
        required: ['id', 'password'],
        properties: {
          id: {
            type: 'string',
            description:
              'Email или номер телефона (от 10 до 15 цифр, может начинаться с +)',
            example: 'user@example.com',
          },
          password: {
            type: 'string',
            description: 'Пароль пользователя',
            example: 'password123',
          },
        },
      },
      TokenResponse: {
        type: 'object',
        properties: {
          accessToken: {
            type: 'string',
            description: 'JWT access токен',
            example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
          },
        },
      },
      UserInfo: {
        type: 'object',
        properties: {
          id: {
            type: 'integer',
            description: 'ID пользователя',
            example: 1,
          },
          login: {
            type: 'string',
            description: 'Логин пользователя',
            example: 'user@example.com',
          },
        },
      },
      LogoutResponse: {
        type: 'object',
        properties: {
          success: {
            type: 'boolean',
            example: true,
          },
        },
      },
      FileEntity: {
        type: 'object',
        properties: {
          id: {
            type: 'integer',
            description: 'ID файла',
            example: 1,
          },
          userId: {
            type: 'integer',
            nullable: true,
            description: 'ID пользователя, владельца файла',
            example: 1,
          },
          originalName: {
            type: 'string',
            description: 'Оригинальное имя файла',
            example: 'document.pdf',
          },
          fileName: {
            type: 'string',
            description: 'Имя файла на сервере',
            example: '1234567890-123456789.pdf',
          },
          extension: {
            type: 'string',
            description: 'Расширение файла',
            example: 'pdf',
          },
          mimeType: {
            type: 'string',
            description: 'MIME тип файла',
            example: 'application/pdf',
          },
          size: {
            type: 'integer',
            description: 'Размер файла в байтах',
            example: 1024,
          },
          path: {
            type: 'string',
            description: 'Относительный путь к файлу',
            example: 'uploads/1234567890-123456789.pdf',
          },
          createdAt: {
            type: 'string',
            format: 'date-time',
            description: 'Дата создания',
          },
          updatedAt: {
            type: 'string',
            format: 'date-time',
            description: 'Дата обновления',
          },
        },
      },
      FileListResponse: {
        type: 'object',
        properties: {
          items: {
            type: 'array',
            items: {
              $ref: '#/components/schemas/FileEntity',
            },
          },
          total: {
            type: 'integer',
            description: 'Общее количество файлов',
            example: 100,
          },
          page: {
            type: 'integer',
            description: 'Текущая страница',
            example: 1,
          },
          listSize: {
            type: 'integer',
            description: 'Размер страницы',
            example: 10,
          },
          totalPages: {
            type: 'integer',
            description: 'Общее количество страниц',
            example: 10,
          },
        },
      },
      DeleteFileResponse: {
        type: 'object',
        properties: {
          success: {
            type: 'boolean',
            example: true,
          },
        },
      },
      Error: {
        type: 'object',
        properties: {
          error: {
            type: 'string',
            description: 'Сообщение об ошибке',
            example: 'Invalid credentials',
          },
        },
      },
    },
  },
  security: [],
  paths: {
    '/signup': {
      post: {
        tags: ['Auth'],
        summary: 'Регистрация нового пользователя',
        description:
          'Регистрирует нового пользователя и возвращает access токен. Refresh токен устанавливается в HTTP-only cookie.',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                $ref: '#/components/schemas/SignBody',
              },
            },
          },
        },
        responses: {
          '201': {
            description: 'Пользователь зарегистрирован, токены выданы',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/TokenResponse',
                },
              },
            },
          },
          '400': {
            description: 'Ошибка валидации или пользователь уже существует',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Error',
                },
              },
            },
          },
        },
      },
    },
    '/signin': {
      post: {
        tags: ['Auth'],
        summary: 'Вход пользователя и получение пары токенов',
        description:
          'Авторизует пользователя и возвращает access токен. Refresh токен устанавливается в HTTP-only cookie.',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                $ref: '#/components/schemas/SignBody',
              },
            },
          },
        },
        responses: {
          '200': {
            description: 'Успешный вход, токены выданы',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/TokenResponse',
                },
              },
            },
          },
          '401': {
            description: 'Неверные учетные данные',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Error',
                },
              },
            },
          },
          '400': {
            description: 'Ошибка валидации',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Error',
                },
              },
            },
          },
        },
      },
    },
    '/signin/new_token': {
      post: {
        tags: ['Auth'],
        summary: 'Обновление jwt-токена по refresh токену',
        description:
          'Обновляет пару токенов используя refresh токен из HTTP-only cookie. Возвращает новый access токен. Новый refresh токен устанавливается в cookie.',
        responses: {
          '200': {
            description: 'Обновленная пара токенов',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/TokenResponse',
                },
              },
            },
          },
          '401': {
            description: 'Неверный или истекший refresh токен',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Error',
                },
              },
            },
          },
        },
      },
    },
    '/info': {
      get: {
        tags: ['Auth'],
        summary: 'Возвращает id пользователя из access токена',
        description:
          'Возвращает информацию о текущем авторизованном пользователе',
        security: [{ bearerAuth: [] }],
        responses: {
          '200': {
            description: 'Информация о пользователе',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/UserInfo',
                },
              },
            },
          },
          '401': {
            description: 'Неавторизован',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Error',
                },
              },
            },
          },
        },
      },
    },
    '/logout': {
      get: {
        tags: ['Auth'],
        summary: 'Выход из системы, текущие токены блокируются',
        description:
          'Выходит из системы, блокируя текущие токены и удаляя refresh токен из cookie',
        security: [{ bearerAuth: [] }],
        responses: {
          '200': {
            description: 'Успешный выход',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/LogoutResponse',
                },
              },
            },
          },
          '401': {
            description: 'Неавторизован',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Error',
                },
              },
            },
          },
        },
      },
    },
    '/file/upload': {
      post: {
        tags: ['Files'],
        summary: 'Загрузка нового файла',
        description: 'Загружает новый файл на сервер',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'multipart/form-data': {
              schema: {
                type: 'object',
                required: ['file'],
                properties: {
                  file: {
                    type: 'string',
                    format: 'binary',
                    description: 'Файл для загрузки',
                  },
                },
              },
            },
          },
        },
        responses: {
          '201': {
            description: 'Файл загружен',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/FileEntity',
                },
              },
            },
          },
          '400': {
            description: 'Ошибка валидации или файл не предоставлен',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Error',
                },
              },
            },
          },
          '401': {
            description: 'Неавторизован',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Error',
                },
              },
            },
          },
        },
      },
    },
    '/file/list': {
      get: {
        tags: ['Files'],
        summary: 'Список файлов с пагинацией',
        description: 'Возвращает список файлов с поддержкой пагинации',
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            in: 'query',
            name: 'list_size',
            schema: { type: 'integer', default: 10, minimum: 1 },
            description: 'Количество файлов на странице',
          },
          {
            in: 'query',
            name: 'page',
            schema: { type: 'integer', default: 1, minimum: 1 },
            description: 'Номер страницы',
          },
        ],
        responses: {
          '200': {
            description: 'Список файлов',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/FileListResponse',
                },
              },
            },
          },
          '401': {
            description: 'Неавторизован',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Error',
                },
              },
            },
          },
        },
      },
    },
    '/file/delete/:id': {
      delete: {
        tags: ['Files'],
        summary: 'Удаление файла',
        description: 'Удаляет файл по ID',
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            in: 'path',
            name: 'id',
            required: true,
            schema: { type: 'integer' },
            description: 'ID файла для удаления',
          },
        ],
        responses: {
          '200': {
            description: 'Файл удален',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/DeleteFileResponse',
                },
              },
            },
          },
          '400': {
            description: 'Неверный ID',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Error',
                },
              },
            },
          },
          '401': {
            description: 'Неавторизован',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Error',
                },
              },
            },
          },
        },
      },
    },
    '/file/:id': {
      get: {
        tags: ['Files'],
        summary: 'Информация о файле',
        description: 'Возвращает информацию о файле по ID',
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            in: 'path',
            name: 'id',
            required: true,
            schema: { type: 'integer' },
            description: 'ID файла',
          },
        ],
        responses: {
          '200': {
            description: 'Информация о файле',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/FileEntity',
                },
              },
            },
          },
          '400': {
            description: 'Неверный ID',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Error',
                },
              },
            },
          },
          '401': {
            description: 'Неавторизован',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Error',
                },
              },
            },
          },
          '404': {
            description: 'Файл не найден',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Error',
                },
              },
            },
          },
        },
      },
    },
    '/file/download/:id': {
      get: {
        tags: ['Files'],
        summary: 'Скачивание файла',
        description: 'Скачивает файл по ID',
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            in: 'path',
            name: 'id',
            required: true,
            schema: { type: 'integer' },
            description: 'ID файла для скачивания',
          },
        ],
        responses: {
          '200': {
            description: 'Файл отдан',
            content: {
              'application/octet-stream': {
                schema: {
                  type: 'string',
                  format: 'binary',
                },
              },
            },
            headers: {
              'Content-Disposition': {
                schema: {
                  type: 'string',
                },
                description: 'Имя файла для скачивания',
              },
            },
          },
          '400': {
            description: 'Неверный ID',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Error',
                },
              },
            },
          },
          '401': {
            description: 'Неавторизован',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Error',
                },
              },
            },
          },
          '404': {
            description: 'Файл не найден',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Error',
                },
              },
            },
          },
          '500': {
            description: 'Ошибка при скачивании файла',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Error',
                },
              },
            },
          },
        },
      },
    },
    '/file/update/:id': {
      put: {
        tags: ['Files'],
        summary: 'Обновление файла',
        description: 'Обновляет файл по ID, заменяя его новым файлом',
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            in: 'path',
            name: 'id',
            required: true,
            schema: { type: 'integer' },
            description: 'ID файла для обновления',
          },
        ],
        requestBody: {
          required: true,
          content: {
            'multipart/form-data': {
              schema: {
                type: 'object',
                required: ['file'],
                properties: {
                  file: {
                    type: 'string',
                    format: 'binary',
                    description: 'Новый файл для замены',
                  },
                },
              },
            },
          },
        },
        responses: {
          '200': {
            description: 'Файл обновлен',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/FileEntity',
                },
              },
            },
          },
          '400': {
            description:
              'Ошибка валидации, неверный ID или файл не предоставлен',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Error',
                },
              },
            },
          },
          '401': {
            description: 'Неавторизован',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Error',
                },
              },
            },
          },
          '404': {
            description: 'Файл не найден',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Error',
                },
              },
            },
          },
        },
      },
    },
  },
};
