require('dotenv').config();
const express = require('express')
const admin = require("./firebase-admin.js");
const cookieParser = require("cookie-parser");
const { MongoClient, ServerApiVersion, ObjectId } = require('mongodb');
const cors = require('cors');
const app = express()
const port = process.env.PORT || 3000;


// Middleware
app.use(express.json());
app.use(cookieParser());
app.use(cors({
  origin: [
    'http://localhost:5173',
    'https://food-community-52.web.app',
    'https://foodhub-community-fv0hwxbkr-abdullah-rayeans-projects.vercel.app',
  ],
  credentials: true,
  // allowedHeaders: ["Content-Type", "Authorization"]
}));



// Verify token
const verifyToken = async (req, res, next) => {
  const token = req.cookies.accessToken;

  if (!token) return res.status(401).send("Access denied. No token provided.");

  try {
    const decoded = await admin.auth().verifyIdToken(token);
    req.user = decoded;
    next();
  } catch (err) {
    res.status(403).send("Invalid or expired token.");
  }
};


const uri = `mongodb+srv://${process.env.DB_USER}:${process.env.DB_PASSWORD}@database.ladqix6.mongodb.net/?retryWrites=true&w=majority&appName=Database`;

// Create a MongoClient with a MongoClientOptions object to set the Stable API version
const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  }
});


async function run() {
  try {
    // Connect the client to the server	(optional starting in v4.7)
    // await client.connect();

    // Foods Data Collection
    const myData = client.db('FoodsData');
    const myCol = myData.collection('foods')

    // Requested Data Collection
    const reqCol = myData.collection('requested_foods')


    // food related api
    app.post('/foods', async (req, res) => {
      const newFoods = req.body;
      const result = await myCol.insertOne(newFoods);
      res.send(result)
    })

    app.get('/foods', async (req, res) => {
      const userEmail = req.query.email;

      let query = {};

      if (userEmail) {
        query.user_email = userEmail;
      } else {
        query.availability = 'Available';
      }

      const result = await myCol.find(query).sort({ name: 1 }).toArray();
      res.send(result);
    });


    app.get('/foods/:id', async (req, res) => {
      const id = req.params.id;
      const query = { _id: new ObjectId(id) };
      const result = await myCol.findOne(query);
      res.send(result)
    })

    app.get('/feature-foods', async (req, res) => {
      const result = await myCol.aggregate([
        { $sample: { size: 12 } }
      ]).toArray()
      res.send(result)
    })

    app.put('/foods/:id', async (req, res) => {
      const id = req.params.id;
      const filter = { _id: new ObjectId(id) };
      const options = { upsert: true };
      const updatedPost = req.body;
      const updatedDoc = {
        $set: {
          ...updatedPost
        }
      }

      const result = await myCol.updateOne(filter, updatedDoc, options);
      res.send(result)

    })

    app.delete('/foods/:id', async (req, res) => {
      const id = req.params.id;
      const query = { _id: new ObjectId(id) };
      const result = await myCol.deleteOne(query);
      res.send(result)
    })


    //Request api

    app.post('/requests', async (req, res) => {
      const requestedData = req.body;
      const result = await reqCol.insertOne(requestedData);
      res.send(result)
    })

    app.get('/requested-foods', verifyToken, async (req, res) => {
      const userEmail = req.query.email;
      const query = { user_email: userEmail };
      const result = await reqCol.find(query).toArray();
      res.send(result);

    })


    //FireBase Token related api
    app.post("/api/auth", async (req, res) => {
      const authHeader = req.headers.authorization;

      if (!authHeader?.startsWith("Bearer ")) return res.sendStatus(401);
      const idToken = authHeader.split("Bearer ")[1];

      try {
        const decodedToken = await admin.auth().verifyIdToken(idToken);
        const uid = decodedToken.uid;

        // Set token as HTTP-only cookie
        res.cookie("accessToken", idToken, {
          httpOnly: true,
          secure: process.env.NODE_ENV === "production",
          sameSite: process.env.NODE_ENV === "production" ? "none" : "strict",
        });

        res.send({ success: true });
      } catch (err) {
        console.error("Token verification failed:", err);
        res.status(401).send({ error: "Unauthorized Access" });
      }
    });



    // Send a ping to confirm a successful connection
    // await client.db("admin").command({ ping: 1 });
    // console.log("Pinged your deployment. You successfully connected to MongoDB!");
  } finally {
    // Ensures that the client will close when you finish/error
    // await client.close();
  }
}
run().catch(console.dir);


app.get('/', (req, res) => {
  res.send('Hello World!')
})

app.listen(port, () => {
  console.log(`Example app listening on port ${port}`)
})