# Express.js Backend with Prisma ORM and MySQL

This is a backend API built with Express.js, Prisma ORM, and MySQL. It includes authentication services with JWT tokens and follows a layered architecture with controllers, services, and routes.

## Features

- User registration and login
- JWT-based authentication
- Role-based authorization
- User profile management
- Error handling
- Validation
- Layered architecture (controllers, services, routes)

## Prerequisites

- Node.js (v14 or higher)
- MySQL database
- npm or yarn

## Installation

1. Clone the repository
2. Install dependencies:
   ```bash
   npm install
   ```

3. Set up environment variables:
   Create a `.env` file in the root directory with the following variables:
   ```
   DATABASE_URL="mysql://username:password@localhost:3306/database_name"
   JWT_SECRET="your_jwt_secret_key"
   JWT_EXPIRES_IN=24h
   PORT=3000
   ```

4. Generate Prisma client:
   ```bash
   npx prisma generate
   ```

5. Run database migrations (if needed):
   ```bash
   npx prisma migrate dev --name init
   ```

## Usage

To start the development server:
```bash
npm run dev
```

To start the production server:
```bash
npm start
```

## API Endpoints

### Authentication

- `POST /api/auth/register` - Register a new user
- `POST /api/auth/login` - Login user

### User Management

- `GET /api/users/profile` - Get current user profile
- `PUT /api/users/profile` - Update current user profile
- `GET /api/users` - Get all users (admin only)

## Authentication

Most endpoints require authentication. To authenticate, include the JWT token in the Authorization header:

```
Authorization: Bearer your_jwt_token_here
```

## Project Structure

```
src/
├── config/          # Configuration files
├── controllers/     # Request handlers
├── middleware/      # Custom middleware
├── routes/          # API routes
├── services/        # Business logic
├── utils/           # Utility functions
└── server.js        # Entry point
```

## Architecture

This project follows a layered architecture pattern:

1. **Routes** - Define API endpoints and validation
2. **Controllers** - Handle HTTP requests/responses
3. **Services** - Contain business logic and interact with the database
4. **Middleware** - Handle cross-cutting concerns like authentication
5. **Utils** - Helper functions
6. **Config** - Configuration files

This separation of concerns makes the code more maintainable and testable.

## Technologies Used

- [Express.js](https://expressjs.com/) - Web framework
- [Prisma ORM](https://www.prisma.io/) - Database toolkit
- [MySQL](https://www.mysql.com/) - Database
- [JWT](https://jwt.io/) - Token-based authentication
- [bcrypt.js](https://www.npmjs.com/package/bcryptjs) - Password hashing

## License

MIT