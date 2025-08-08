# Backend

This directory contains the backend code for the recipe application.

 [Visit Recipe Book App's backend](https://back-assin.vercel.app)

## Prerequisites

- Node.js 
- npm 
- MongoDB database

## Setup

1. Navigate to the `backend` directory:
   ```bash
   cd backend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```

3. Create a `.env` file in the `backend` directory with the following variables:
   ```env
   PORT=3000
   DB_USER=your_mongodb_username
   DB_PASS=your_mongodb_password
   VITE_API_URL=http://localhost:3000
   ```
   Replace `your_mongodb_username` and `your_mongodb_password` with your actual MongoDB Atlas credentials.

## Running the Backend

To start the backend server, run the following command:

```bash
npm start
# or
node index.js
```

The server will run on the port specified in your `.env` file (default: 3000).

## API Endpoints

The backend provides the following API endpoints:

- **Authentication:**
  - `POST /auth`: Save or update user data.

- **User Wishlist:**
  - `GET /users/wishlist?userEmail={email}`: Get user's wishlist.
  - `POST /users/wishlist`: Add/Remove recipe from wishlist.

- **Users:**
  - `GET /users`: Get all users.
  - `GET /users/:id`: Get a specific user by ID.
  - `DELETE /users/:id`: Delete a user by ID.

- **Recipes:**
  - `POST /recipes`: Add a new recipe.
  - `GET /recipes`: Get all recipes (supports filtering by `cuisineType`).
  - `GET /recipes/myrecipes`: Get recipes uploaded by the logged-in user.
  - `GET /recipes/:id`: Get a specific recipe by ID.
  - `PUT /recipes/:id`: Update a recipe by ID.
  - `DELETE /recipes/:id`: Delete a recipe by ID.
  - `POST /recipes/:id/like`: Like. 
