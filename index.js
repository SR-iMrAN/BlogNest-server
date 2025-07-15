const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const { MongoClient, ServerApiVersion, ObjectId } = require("mongodb");
const admin = require("firebase-admin");
// const blogRoutes = require("./routes/blogs"); // Commented out for testing

dotenv.config();
const app = express();
const port = process.env.PORT || 3007;

// Firebase Admin SDK
const serviceAccount = require("./bnadmin-key.json");
admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
});

// Middleware
app.use(cors());
app.use(express.json());

// Firebase Token Verify Middleware
const verifyFirebaseToken = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith("Bearer ")) {
    return res.status(401).json({ message: "Unauthorized: No token provided" });
  }
  const token = authHeader.split(" ")[1];
  try {
    const decoded = await admin.auth().verifyIdToken(token);
    req.firebaseUser = decoded;
    next();
  } catch (err) {
    return res.status(401).json({ message: "Unauthorized: Invalid token" });
  }
};

// MongoDB Connection URI

const uri = `mongodb+srv://${process.env.DB_USER}:${process.env.DB_PASS}@cluster0.ucobpn7.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0`;
const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  },
});

// DB + Routes
async function run() {
  try {
    // await client.connect();
    const db = client.db("blognest");

    const blogCollection = db.collection("blogs");
    const userCollection = db.collection("users");
    const wishlistCollection = db.collection("wishlists");
    const commentCollection = db.collection("comments");

    // Attach DB collections to req for route access
    app.use((req, res, next) => {
      req.db = { blogCollection, userCollection, wishlistCollection, commentCollection };
      next();
    });

    // app.use("/blogs", blogRoutes(verifyFirebaseToken)); // Commented out for testing

    app.get("/", (req, res) => {
      res.send("BlogNest Server is Running!");
    });

    console.log("✅ Connected to MongoDB");
  } catch (err) {
    console.error(err);
  }
}

run().catch(console.dir);

app.listen(port, () => {
  console.log(`🚀 Server running on port ${port}`);
});
