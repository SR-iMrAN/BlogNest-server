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

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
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

// Firebase JWT verification route
// app.post('/jwt', async (req, res) => {
//   const { token } = req.body;

//   try {
//     const decodedUser = await admin.auth().verifyIdToken(token);
//     res.send({ success: true, user: decodedUser });
//   } catch (error) {
//     console.error('JWT fetch error:', error);
//     res.status(403).send({ message: 'Invalid Firebase token' });
//   }
// });
app.post('/jwt', async (req, res) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).send({ message: 'Unauthorized: No token provided' });
  }

  const token = authHeader.split(' ')[1];

  try {
    const decodedUser = await admin.auth().verifyIdToken(token);
    res.send({ success: true, user: decodedUser });
  } catch (error) {
    console.error('JWT fetch error:', error);
    res.status(403).send({ message: 'Invalid Firebase token' });
  }
});
// MongoDB connection URI
const uri = `mongodb+srv://${process.env.DB_USER}:${process.env.DB_PASS}@cluster0.ucobpn7.mongodb.net/${process.env.DB_NAME}?retryWrites=true&w=majority&appName=Cluster0`;

// MongoDB Client
const client = new MongoClient(uri);

async function run() {
  try {

    console.log('MongoDB connected');

    const db = client.db(process.env.DB_NAME);
    const blogsCollection = db.collection('blogs');

    // Root
    app.get('/', (req, res) => {
      res.send('🚀 BlogNest Server is Running...');
    });

    // Public: Add Blog
    app.post('/blogs', async (req, res) => {
      const blog = req.body;
      const result = await blogsCollection.insertOne(blog);
      res.send(result);
    });

    // Protected: Get Blogs
    app.get('/blogs', verifyToken, async (req, res) => {
      const blogs = await blogsCollection.find().toArray();
      res.send(blogs);
    });

    // Protected: Delete Blog
    app.delete('/blogs/:id', verifyToken, async (req, res) => {
      const result = await blogsCollection.deleteOne({ _id: new ObjectId(req.params.id) });
      res.send(result);
    });

    app.get('/wishlist', verifyToken, async (req, res) => {
  const email = req.query.email;
  if (req.decoded.email !== email) {
    return res.status(403).send({ message: 'Forbidden Access' });
  }
  const result = await wishlistCollection.find({ userEmail: email }).toArray();
  res.send(result);
});

// DELETE: Remove wishlist by ID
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
