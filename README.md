

# Blog Nest – Server

This is the **Backend (Server)** for Blog Nest — a feature-rich blogging platform. It handles authentication verification, blog data storage, comments, wishlists, and more.

### 🌐 Live Server Endpoint
👉 [https://blog-nest-server-two.vercel.app](https://blog-nest-server-two.vercel.app)

---

## 📡 API Overview

### 🔐 Auth
- `POST /jwt`: Issue JWT token

### 📄 Blogs
- `GET /blogs`: All blogs
- `GET /blogs/:id`: Blog details
- `POST /blogs`: Add new blog
- `PUT /blogs/:id`: Update blog
- `DELETE /blogs/:id`: Delete blog

### ❤️ Wishlist
- `GET /wishlist?email=...`
- `POST /wishlist`
- `DELETE /wishlist/:id`

### 💬 Comments
- `GET /comments?blogId=...`
- `POST /comments` *(only if commenter is not blog owner)*

---

## ⚙️ Technologies Used

- **Express.js**
- **MongoDB Atlas**
- **Firebase Admin SDK (Auth verify)**
- **CORS, dotenv, JSON middleware**
- **JWT (JSON Web Token) for route protection**

---

## 🔐 Environment Variables
