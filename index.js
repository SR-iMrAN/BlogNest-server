require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { MongoClient, ObjectId } = require('mongodb');
const admin = require('firebase-admin');
const serviceAccount = require('./bnadmin-key.json');

const app = express();
const port = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Firebase Admin Initialization
admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
});

// Verify Firebase Token Middleware
const verifyToken = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  console.log('Authorization header:', authHeader);
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
     console.log('No or malformed Authorization header');
    return res.status(401).send({ message: 'Unauthorized: No token provided' });
  }

  const token = authHeader.split(' ')[1];

  try {
    const decodedUser = await admin.auth().verifyIdToken(token);
    req.decoded = decodedUser;
    next();
  } catch (error) {
    console.error('Token verification error:', error);
    return res.status(403).send({ message: 'Forbidden: Invalid token' });
  }
};

// MongoDB connection URI
const uri = `mongodb+srv://${process.env.DB_USER}:${process.env.DB_PASS}@cluster0.ucobpn7.mongodb.net/${process.env.DB_NAME}?retryWrites=true&w=majority&appName=Cluster0`;

// MongoDB Client
const client = new MongoClient(uri);

async function run() {
  try {
    // await client.connect();
    console.log('MongoDB connected');

    const db = client.db(process.env.DB_NAME);
    const blogsCollection = db.collection('blogs');
    const commentsCollection = db.collection('comments');
    const wishlistCollection = db.collection('wishlist'); // Initialize wishlist collection

    // Root
    app.get('/', (req, res) => {
      res.send('🚀 BlogNest Server is Running...');
    });

    // Public: Add Blog
    app.post('/blogs',verifyToken, async (req, res) => {
      const blog = req.body;
      blog.userEmail = req.decoded.email;
      const result = await blogsCollection.insertOne(blog);
      res.send(result);
    });

    // Protected: Get Blogs
    // app.get('/blogs', verifyToken, async (req, res) => {
    //   const blogs = await blogsCollection.find().toArray();
    //   res.send(blogs);
    // });
app.get('/blogs', async (req, res) => {
  try {
    const { search, category } = req.query;
    const filter = {};

    if (category && category.trim() !== '') {
      filter.category = category;
    }

    if (search && search.trim() !== '') {
      filter.$text = { $search: search };
    }

    const blogs = await blogsCollection.find(filter).toArray();
    res.send(blogs);
  } catch (error) {
    res.status(500).send({ message: 'Internal Server Error' });
  }
});

app.get('/blogs/:id', async (req, res) => {
  const id = req.params.id;
  try {
    const blog = await blogsCollection.findOne({ _id: new ObjectId(id) });
    if (!blog) {
      return res.status(404).send({ message: 'Blog not found' });
    }
    res.send(blog);
  } catch (error) {
    console.error('Error fetching blog:', error);
    res.status(500).send({ message: 'Internal Server Error' });
  }
});
    // Protected: Delete Blog
    app.delete('/blogs/:id',  async (req, res) => {
      const result = await blogsCollection.deleteOne({ _id: new ObjectId(req.params.id) });
      res.send(result);
    });
    // PUT: Update a blog (protected)
app.put('/blogs/:id', verifyToken, async (req, res) => {
  const id = req.params.id;
  const updatedData = req.body;

  const existingBlog = await blogsCollection.findOne({ _id: new ObjectId(id) });

  if (!existingBlog) {
    return res.status(404).send({ message: 'Blog not found' });
  }

 
  if (existingBlog.userEmail !== req.decoded.email) {
    return res.status(403).send({ message: 'Forbidden: You can only edit your own blog' });
  }

  const result = await blogsCollection.updateOne(
    { _id: new ObjectId(id) },
    { $set: updatedData }
  );

  res.send(result);
});
app.get('/categories', async (req, res) => {
  try {
    const categories = await blogsCollection.distinct('category');
    res.send(categories);
  } catch (error) {
    console.error('Error fetching categories:', error);
    res.status(500).send({ message: 'Internal Server Error' });
  }
});
//comets
app.post('/comments',verifyToken, async (req, res) => {
  const commentData = req.body;

  if (req.decoded.email !== commentData.email) {
    return res.status(403).send({ message: 'Forbidden: Invalid user' });
  }

  try {
    const blog = await blogsCollection.findOne({ _id: new ObjectId(commentData.blogId) });

    if (blog?.userEmail === commentData.email) {
      return res.status(403).send({ message: 'You cannot comment on your own blog' });
    }

    const result = await commentsCollection.insertOne(commentData);
    res.send(result);
  } catch (error) {
    console.error('Error adding comment:', error);
    res.status(500).send({ message: 'Internal Server Error' });
  }
});
app.get('/comments', async (req, res) => {
  const blogId = req.query.blogId;

  if (!blogId) {
    return res.status(400).send({ message: 'Missing blogId query parameter' });
  }

  try {
    const result = await commentsCollection
      .find({ blogId })
      .sort({ date: 1 }) // optional: oldest to newest
      .toArray();
    res.send(result);
  } catch (error) {
    console.error('Error fetching comments:', error);
    res.status(500).send({ message: 'Internal Server Error' });
  }
});










    // Get Wishlist for User (protected)
    app.get('/wishlist', verifyToken, async (req, res) => {
      const email = req.query.email;
       console.log('✅ /wishlist GET hit with email:', req.query.email);
      if (req.decoded.email !== email) {
        return res.status(403).send({ message: 'Forbidden Access' });
      }
      const result = await wishlistCollection.find({ userEmail: email }).toArray();
      res.send(result);
    });

    // Add to Wishlist (protected)
    app.post('/wishlist', verifyToken, async (req, res) => {
      const wishlistItem = req.body;

      // Ensure token email matches wishlist user email
      if (req.decoded.email !== wishlistItem.userEmail) {
        return res.status(403).send({ message: 'Forbidden Access' });
      }

      try {
        const exists = await wishlistCollection.findOne({
          userEmail: wishlistItem.userEmail,
          blogId: wishlistItem.blogId,
        });

        if (exists) {
          return res.status(409).send({ message: 'Item already in wishlist' });
        }

        const result = await wishlistCollection.insertOne(wishlistItem);
        res.send(result);
      } catch (error) {
        console.error('Failed to add wishlist item:', error);
        res.status(500).send({ message: 'Internal Server Error' });
      }
    });

    // DELETE: Remove wishlist item by ID (protected)
    app.delete('/wishlist/:id', verifyToken, async (req, res) => {
      const result = await wishlistCollection.deleteOne({ _id: new ObjectId(req.params.id) });
      res.send(result);
    });

  } catch (err) {
    console.error('Server Error:', err);
  }
}

run().catch(console.error);

// Start Server
app.listen(port, () => {
  console.log(`✅ Server running at http://localhost:${port}`);
});
