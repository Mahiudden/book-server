require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { MongoClient, ServerApiVersion, ObjectId } = require('mongodb');

const app = express();
const port = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
// gvis50z2yLguORRn
const uri = `mongodb+srv://${process.env.DB_USER}:${process.env.DB_PASS}@cluster0.tvwhamm.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0`;
// mongodb+srv://${process.env.DB_USER}:${process.env.DB_PASS}@cluster0.k8tmryk.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0
const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  }
});
 

async function run() {
  try {
    // await client.connect();
    console.log("Connected to MongoDB");

    const usersCollection = client.db('usersDB').collection('users');
    const recipesCollection = client.db('recipesDB').collection('recipes');

    // User APIs
    app.post('/auth', async (req, res) => {
      console.log("Received /auth request.");
      const { email, name, photoURL } = req.body;
      console.log("Auth request body:", { email, name, photoURL });
      try {
        const result = await usersCollection.updateOne(
          { email },
          { $set: { email, name, photoURL }, $setOnInsert: { wishlist: [] } },
          { upsert: true }
        );
        console.log("User updateOne result:", result);
        console.log("User update/insert attempted for email:", email);
        res.send({ message: 'User saved', email, name, photoURL });
      } catch (error) {
        console.error("Error in /auth route:", error);
        res.status(500).send({ error: "Failed to save user data." });
      }
    });
    // User Wishlist APIs
    app.post('/users/wishlist', async (req, res) => {
      console.log("Received POST request for user wishlist");
      const { userEmail, recipeId } = req.body; // Assuming email and recipeId are in body for POST
      console.log("Looking up user with email:", userEmail, "to update wishlist for recipe:", recipeId, "recipeId type:", typeof recipeId);

      // Add validation for recipeId
      if (!ObjectId.isValid(recipeId)) {
        console.log("Invalid recipe ID format in wishlist POST:", recipeId);
        return res.status(400).json({ error: 'Invalid recipe ID format' });
      }

      const user = await usersCollection.findOne({ email: userEmail });
      console.log("Result of findOne in POST wishlist:", user); // Explicitly log the findOne result

      if (!user) {
        console.log("User not found for email:", userEmail);
        return res.status(404).send("User not found.");
      }

      const recipeObjectId = new ObjectId(recipeId);
      const isWishlisted = user.wishlist && user.wishlist.includes(recipeId);

      let update;
      if (isWishlisted) {
        update = { $pull: { wishlist: recipeId } };
      } else {
        update = { $addToSet: { wishlist: recipeId } };
      }

      await usersCollection.updateOne({ email: userEmail }, update);

      const updatedUser = await usersCollection.findOne({ email: userEmail });
      console.log("Updating wishlist for user:", userEmail, "recipe:", recipeId);
      res.send({ message: 'Wishlist updated', wishlist: updatedUser.wishlist });
    });

    app.get('/users/wishlist', async (req, res) => {
      console.log("Received request for user wishlist");
      const userEmail = req.query.userEmail; // Assuming email is in query for GET
      console.log("Looking up user with email:", userEmail, typeof userEmail);

      // Add check for userEmail
      if (!userEmail) {
        console.log("User email is missing in query parameters.");
        return res.status(400).json({ error: "User email is required." });
      }

      const user = await usersCollection.findOne({ email: userEmail });
      console.log("Result of findOne in GET wishlist:", user); // Explicitly log the findOne result

      if (!user) {
        console.log("User not found for email:", userEmail);
        return res.status(404).json({ error: "User not found." });
      }

      const wishlistedRecipeIds = user.wishlist || [];

      // Filter out any invalid IDs before mapping to ObjectId
      const validWishlistedRecipeIds = wishlistedRecipeIds.filter(id => ObjectId.isValid(id));

      const objectIdList = validWishlistedRecipeIds.map(id => new ObjectId(id));

      const wishlistedRecipes = await recipesCollection.find({ _id: { $in: objectIdList } }).toArray();

      const recipesWithLikes = wishlistedRecipes.map(recipe => ({
        ...recipe,
        likes: recipe.likedBy ? recipe.likedBy.length : 0
      }));

      res.send(recipesWithLikes);
    });

    app.get('/users', async (req, res) => {
      const result = await usersCollection.find().toArray();
      res.send(result);
    });

    app.get('/users/:id', async (req, res) => {
      console.log("Hit /users/:id route with id:", req.params.id);
      const id = req.params.id;

      // Add validation for ObjectId
      if (!ObjectId.isValid(id)) {
        console.log("Invalid user ID format:", id);
        return res.status(400).json({ error: 'Invalid user ID format' });
      }

      const query = { _id: new ObjectId(id) };
      const result = await usersCollection.findOne(query);
      res.send(result);
    });

    app.delete('/users/:id', async (req, res) => {
      const id = req.params.id;
      const query = { _id: new ObjectId(id) };
      const result = await usersCollection.deleteOne(query);
      res.send(result);
    });

    // Recipe APIs
    app.post('/recipes', async (req, res) => {
      const recipe = req.body;
      recipe.likes = 0;
      recipe.author = {
        email: req.headers['x-user-email'],
        name: recipe.author?.name || '',
        photoURL: recipe.author?.photoURL || ''
      };
      const result = await recipesCollection.insertOne(recipe);
      res.send(result);
    });

    app.get('/recipes', async (req, res) => {
      const { cuisineType } = req.query; // Read cuisineType from query parameters
      let filter = {};
      if (cuisineType) {
        filter = { cuisineType: cuisineType }; // Add filter condition if cuisineType is provided
      }

      const recipes = await recipesCollection.find(filter).toArray(); // Apply filter

      // Calculate likes count from likedBy array for each recipe
      const recipesWithLikes = recipes.map(recipe => ({
        ...recipe,
        likes: recipe.likedBy ? recipe.likedBy.length : 0
      }));

      res.send(recipesWithLikes);
    });

    app.get('/recipes/myrecipes', async (req, res) => {
      const email = req.headers['x-user-email'];
      const result = await recipesCollection.find({ 'author.email': email }).toArray();
      res.send(result);
    });

    app.get('/recipes/:id', async (req, res) => {
      const id = req.params.id;
      const query = { _id: new ObjectId(id) };
      const recipe = await recipesCollection.findOne(query);

      if (!recipe) {
        return res.status(404).send({ error: 'Recipe not found' });
      }

      // Calculate likes count from likedBy array
      const recipeWithLikes = {
        ...recipe,
        likes: recipe.likedBy ? recipe.likedBy.length : 0
      };

      res.send(recipeWithLikes);
    });

    app.put('/recipes/:id', async (req, res) => {
      const id = req.params.id;
      const filter = { _id: new ObjectId(id) };
      const options = { upsert: true };
      const updatedRecipe = req.body;
      const updatedDoc = { $set: updatedRecipe };
      const result = await recipesCollection.updateOne(filter, updatedDoc, options);
      res.send(result);
    });

    app.delete('/recipes/:id', async (req, res) => {
      const id = req.params.id;
      const query = { _id: new ObjectId(id) };
      const result = await recipesCollection.deleteOne(query);
      res.send(result);
    });

    function isValidObjectId(id) {
      return ObjectId.isValid(id);
    }

    app.post('/recipes/:id/like', async (req, res) => {
      const id = req.params.id;
      const userEmail = req.headers['x-user-email']; 
      if (!isValidObjectId(id)) {
        return res.status(400).send({ error: 'Invalid recipe id' });
      }
      const recipe = await recipesCollection.findOne({ _id: new ObjectId(id) });
      if (!recipe) {
        return res.status(404).send({ error: 'Recipe not found' });
      }
    
      // Check if the user is the author of the recipe
      if (recipe.author.email === userEmail) {
        return res.status(403).send({ error: 'You cannot like your own recipe' });
      }
    
      // Always push the user's email to likedBy array to allow multiple likes
      const update = {
        $push: { likedBy: userEmail }
      };
    
      await recipesCollection.updateOne({ _id: new ObjectId(id) }, update);
    
      const updatedRecipe = await recipesCollection.findOne({ _id: new ObjectId(id) });
      updatedRecipe.likes = updatedRecipe.likedBy ? updatedRecipe.likedBy.length : 0; // Calculate likes based on array length
    
      res.send(updatedRecipe);
    });

  } catch (err) {
    console.error(err);
  }
}

run().catch(console.dir);

app.get('/', (req, res) => {
  res.send("Hello from Recipe Server!");
});

app.listen(port, () => {
  console.log(`Recipe server running on port ${port}`);
});