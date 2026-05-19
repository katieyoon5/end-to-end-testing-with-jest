/* eslint-disable no-underscore-dangle */
/* eslint-disable implicit-arrow-linebreak */
/* eslint-disable no-undef */
/* eslint-disable max-len */
const request = require('supertest');
const bcrypt = require('bcrypt'); // encripying the appsort
const app = require('../index'); // root index file
const User = require('../database/models/users');
const mongoose = require('../database/dbConnection'); // database conenction

const UserService = require('../database/services/users');
const RecipeService = require('../database/services/recipes');

let id;
let token;

describe('test the recipes API', () => { // grouping the test
  beforeAll(async () => {
    // create a  test user
    const password = bcrypt.hashSync('okay', 10);
    // creating a user
    await User.create({
      username: 'admin',
      password,
    });
  });
  // clearing the user
  afterAll(async () => {
    await User.deleteMany();
    mongoose.disconnect();
  });

  // test login. grouping the postiive and negative test
  describe('POST/login', () => {
    /// /////////////////////////TEST 1 ////////////////////////////////////
    it('authenticate user and sign him in', async () => {
      // DATA YOU WANT TO SAVE TO DB
      // prepare data
      const user = {
        username: 'admin',
        password: 'okay',
      };
      // assert data
      // test data
      const res = await request(app)
        .post('/login')
        .send(user);
      // sending user to backend and get the response from the server
      token = res.body.accessToken;
      expect(res.statusCode).toEqual(200);
      expect(res.body).toEqual( // check if server returned correct data
        expect.objectContaining({
          accessToken: res.body.accessToken,
          success: true,
          data: expect.objectContaining({
            id: res.body.data.id,
            username: res.body.data.username,
          }),

        }),
      );
    });

    /// //////////////////////////TEST 2 ////////////////////////////////////
    it('do not sign him in, password field can not be empty', async () => {
      // DATA YOU WANT TO SAE TO DB
      const user = {
        username: 'admin', // only define username not password
      };
      const res = await request(app)
        .post('/login')
        .send(user);
      expect(res.statusCode).toEqual(400);
      expect(res.body).toEqual(
        expect.objectContaining({
          success: false,
          message: 'username or password can not be empty',
        }),
      );
    });

    /// //////////////////////////TEST 3 ////////////////////////////////////
    it('do not sign him in, username field can not be empty',
      async () => {
        // DATA YOU WANT OT SAVE TO DB
        const user = {
          password: 'okay',
        };
        const res = await request(app)
          .post('/login')
          .send(user);
        expect(res.statusCode).toEqual(400);
        expect(res.body).toEqual(
          expect.objectContaining({
            success: false,
            message: 'username or password can not be empty',
          }),
        );
      });

    /// //////////////////////////TEST 4 ////////////////////////////////////
    it('do not sign him in, username does not exist', async () => {
      // data you want to save in db
      const user = {
        username: 'chii',
        password: 'okay',
      };
      const res = await request(app)
        .post('/login')
        .send(user);
      expect(res.statusCode).toEqual(400);
      expect(res.body).toEqual(
        expect.objectContaining({
          success: false,
          message: 'Incorrect username or password',
        }),
      );
    });

    /// //////////////////////////TEST 5 ////////////////////////////////////
    it('do not sign him in, incorrect password', async () => {
      // data you want to save to db
      const user = {
        username: 'admin',
        password: 'osfdfdsdfds',
      };
      const res = await request(app)
        .post('/login')
        .send(user);
      expect(res.statusCode).toEqual(400);
      expect(res.body).toEqual(
        expect.objectContaining({
          success: false,
          message: 'Incorrect username or password',
        }),
      );
    });
  });

  /// ////////////////TEST FOR CATCH BLOCKS ///////////////////////
  // when mocked function throws an error. try fails -> catch block runs -> 500 response sent
  it('do not sign him in,internal server error', async () => {
    // data you want to save to db
    const user = {
      username: 'admin',
      password: 'okay',
    };
    jest.spyOn(UserService, 'findByUsername') // jest.spyon -> watch/replace the findbysusername function
      .mockRejectedValueOnce(new Error()); // mockrejectedvalueonce -> next time this function runs, fail with an error
    const res = await request(app)
      .post('/login')
      .send(user);
    expect(res.statusCode).toEqual(500);
    expect(res.body).toEqual(
      expect.objectContaining({
        success: false,
        message: 'login failed.',
      }),
    );
  });
  it('it should not save new recipe to db, internal server error', async () => {
    // data you want to save to db
    const recipes = {
      name: 'chicken nuggets',
      difficulty: 2,
      vegetarian: true,
    };
    jest.spyOn(RecipeService, 'saveRecipes') // jest.spyon -> watch/replace the findbysusername function
      .mockRejectedValueOnce(new Error()); // mockrejectedvalueonce -> next time this function runs, fail with an error
    const res = await request(app)
      .post('/recipes')
      .send(recipes)
      .set('Authorization', `Bearer ${token}`);
    expect(res.statusCode).toEqual(500);
    expect(res.body).toEqual(
      expect.objectContaining({
        success: false,
        message: 'Failed to save recipes!',
      }),
    );
  });

  // test create recipes
  describe('POST/recipes', () => {
    /// //////////////////////////TEST 6 ////////////////////////////////////
    it('it should save new recipe to db', async () => {
      // data you want to save to db
      const recipes = {
        name: 'chicken nuggets',
        difficulty: 2,
        vegetarian: true,
      };
      const res = await request(app)
        .post('/recipes')
        .send(recipes)
        .set('Authorization', `Bearer ${token}`);
      expect(res.statusCode).toEqual(201);
      expect(res.body).toEqual(
        expect.objectContaining({
          success: true,
          data: expect.any(Object),
        }),
      );
      id = res.body.data._id; // setting id
    });

    /// //////////////////////////TEST 7 ////////////////////////////////////
    it('it should not save new recipe to db, invalid vegetarian value', async () => {
      // data you want to save to db
      const recipe = {
        name: 'chicken nuggets',
        difficulty: 3,
        vegetarian: 'true', // this is saying true as a string
      };
      const res = await request(app)
        .post('/recipes')
        .send(recipe)
        .set('Authorization', `Bearer ${token}`);
      expect(res.statusCode).toEqual(400);
      expect(res.body).toEqual(
        expect.objectContaining({
          success: false,
          message: 'vegetarian field should be boolean',
        }),
      );
    });

    /// //////////////////////////TEST 8 ////////////////////////////////////
    it('it should not save new users to db, empty name field', async () => {
      // data you want to save to db
      const recipe = {
        // no name
        difficulty: 3,
        vegetarian: true, // this is saying true as a string
      };
      const res = await request(app)
        .post('/recipes')
        .send(recipe) // send input
        .set('Authorization', `Bearer ${token}`); // what does this mena
      expect(res.statusCode).toEqual(400);
      expect(res.body).toEqual(
        expect.objectContaining({
          success: false,
          message: 'name field can not be empty',
        }),
      );
    });
    /// //////////////////////////TEST 9 ////////////////////////////////////
    it('it should not save new recipe to db, invalid difficulty field', async () => {
      // data you want to save to db
      const recipe = {
        name: 'jollof rice',
        difficulty: '2', // string not integer
        vegetarian: true, // this is saying true as a string
      };
      const res = await request(app)
        .post('/recipes')
        .send(recipe) // send input
        .set('Authorization', `Bearer ${token}`); // what does this mena
      expect(res.statusCode).toEqual(400);
      expect(res.body).toEqual(
        expect.objectContaining({
          success: false,
          message: 'difficulty field should be a number',
        }),
      );
    });

    /// //////////////////////////TEST 10 ////////////////////////////////////
    it('it should not save new recipe to db, invalid token', async () => {
      // data you want to save to db
      const recipe = {
        name: 'chicken nuggets',
        difficulty: 3,
        vegetarian: true, // this is saying true as a string
      };
      const res = await request(app)
        .post('/recipes')
        .send(recipe) // send input
        .set('Authorization', 'Bearer sdfgh'); // what does this mena
      expect(res.statusCode).toEqual(403); // what does this mean what is 403
      expect(res.body).toEqual(
        expect.objectContaining({
          message: 'Unauthorized',
        }),
      );
    });
  });
  // test get all recpipe
  describe('GET/recipes', () =>
  /// //////////////////////////TEST 11 ////////////////////////////////////
    /// ////////TEST THE READ ENDPOINT
    it('it should retreive all the recipes in db', async () => {
      const res = await request(app)
        .get('/recipes');
      expect(res.statusCode).toEqual(200);
      expect(res.body).toEqual(
        expect.objectContaining({
          success: true,
          data: expect.any(Object),
        }),
      );
    }));

  // retreive all record endpoints
  it('it should not retrieve any recipe from db, internal server error', async () => {
    // data you want to save to db
    jest.spyOn(RecipeService, 'allRecipes') // jest.spyon -> watch/replace the findbysusername function
      .mockRejectedValueOnce(new Error()); // mockrejectedvalueonce -> next time this function runs, fail with an error
    const res = await request(app)
      .get('/recipes')
      .send();
    expect(res.statusCode).toEqual(500);
    expect(res.body).toEqual(
      expect.objectContaining({
        success: false,
        message: 'Some error occurred while retrieving recipes.',
      }),
    );
  });
  // test get a particular recipe
  describe('GET/recipes/:id', () =>
    /// //////////////////////////TEST 12 ////////////////////////////////////
    /// ////////TEST THE READ ENDPOINT
    it('Retrieve a specified recipes in db', async () => {
      const res = await request(app)
        .get(`/recipes/${id}`);
      expect(res.statusCode).toEqual(200);
      expect(res.body).toEqual(
        expect.objectContaining({
          success: true,
          data: expect.any(Object),
        }),
      );
    }));

  /// //////////////////////////TEST 13 ////////////////////////////////////
  it('it should not retreive any recipe from db, invalid id passed', async () => {
    const res = await request(app)
      .get('/recipes/2345sdf');
    expect(res.statusCode).toEqual(400);
    expect(res.body).toEqual(
      expect.objectContaining({
        success: false,
        message: 'Recipe with id 2345sdf does not exist',
      }),
    );
  });

  it('it should not retrieve any recipe from db, internal server error', async () => {
    // data you want to save to db
    jest.spyOn(RecipeService, 'fetchById') // jest.spyon -> watch/replace the findbysusername function
      .mockRejectedValueOnce(new Error()); // mockrejectedvalueonce -> next time this function runs, fail with an error
    const res = await request(app)
      .get(`/recipes/${id}`);
    expect(res.statusCode).toEqual(500);
    expect(res.body).toEqual(
      expect.objectContaining({
        success: false,
        message: 'Some error occurred while retrieving recipe details.',
      }),
    );
  });

  // Test update recipe
  describe('PATCH/recipes/:id', () => {
    /// //////////////////////////TEST 14 ////////////////////////////////////
    it('update the recipe recorfd in db', async () => {
      const recipes = {
        name: 'chicken nuggets',
      };
      const res = await request(app)
        .patch(`/recipes/${id}`)
        .send(recipes)
        .set('Authorization', `Bearer ${token}`);
      expect(res.statusCode).toEqual(200);
      expect(res.body).toEqual({
        success: true,
        data: expect.any(Object),
      });
    });

    /// //////////////////////////TEST 15 ////////////////////////////////////
    it('it should not update recipe in db, invalid difficulty value', async () => {
      const recipes = {
        name: 'jollof rice',
        difficulty: '2',
      };
      const res = await request(app)
        .patch(`/recipes/${id}`)
        .send(recipes)
        .set('Authorization', `Bearer ${token}`);
      expect(res.statusCode).toEqual(400);
      expect(res.body).toEqual(
        expect.objectContaining({
          success: false,
          message: 'difficulty field should be a number',
        }),
      );
    });
    /// //////////////////////////TEST 16 ////////////////////////////////////
    it('it should not update recipe in db, invalid vegetarian value', async () => {
      const recipes = {
        difficulty: 2,
        vegetarian: 'true',
      };
      const res = await request(app)
        .patch(`/recipes/${id}`)
        .send(recipes)
        .set('Authorization', `Bearer ${token}`);
      expect(res.statusCode).toEqual(400);
      expect(res.body).toEqual(
        expect.objectContaining({
          success: false,
          message: 'vegetarian field should be boolean',
        }),
      );
    });
    /// //////////////////////////TEST 17 ////////////////////////////////////
    it('it should not update recipe in db, invalid id passed', async () => {
      const recipes = {
        difficulty: 3,
      };
      const res = await request(app)
        .patch('/recipes/123567sdf')
        .send(recipes)
        .set('Authorization', `Bearer ${token}`);
      expect(res.statusCode).toEqual(400);
      expect(res.body).toEqual(
        expect.objectContaining({
          success: false,
          message: 'Recipe with id 123567sdf does not exist',
        }),
      );
    });
    /// //////////////////////////TEST 18 ////////////////////////////////////
    it('it should not update recipe in db, invalid token', async () => {
      const recipes = {
        name: 'chicken nuggets',
      };
      const res = await request(app)
        .patch(`/recipes/${id}`)
        .send(recipes)
        .set('Authorization', 'Bearer sdfg');
      expect(res.statusCode).toEqual(403);
      expect(res.body).toEqual(
        expect.objectContaining({
          message: 'Unauthorized',
        }),
      );
    });
    /// //////////////////////////TEST 19 ////////////////////////////////////
    it('it should not update recipe in db, no update passed', async () => {
      const recipes = {};
      const res = await request(app)
        .patch(`/recipes/${id}`)
        .send(recipes)
        .set('Authorization', `Bearer ${token}`);
      expect(res.statusCode).toEqual(400);
      expect(res.body).toEqual(
        expect.objectContaining({
          success: false,
          message: 'field should not be empty',
        }),
      );
    });
    it('it should not update recipe in db, internal server error', async () => {
      // data you want to save to db
      const recipes = {
        name: 'chicken nuggets',
      };
      jest.spyOn(RecipeService, 'fetchByIdAndUpdate') // jest.spyon -> watch/replace the findbysusername function
        .mockRejectedValueOnce(new Error()); // mockrejectedvalueonce -> next time this function runs, fail with an error
      const res = await request(app)
        .patch(`/recipes/${id}`)
        .send(recipes)
        .set('Authorization', `Bearer ${token}`);
      expect(res.statusCode).toEqual(500);
      expect(res.body).toEqual(
        expect.objectContaining({
          success: false,
          message: 'An error occured while updating recipe',
        }),
      );
    });
  });

  // test delete recipe
  describe('DELETE /recipes/:id', () => {
    /// //////////////////////////TEST 20 ////////////////////////////////////
    it('Delete the specified recipe', async () => {
      const res = await request(app)
        .delete(`/recipes/${id}`)
        .set('Authorization', `Bearer ${token}`);
      expect(res.statusCode).toEqual(200);
      expect(res.body).toEqual(
        expect.objectContaining({
          success: true,
          message: 'Recipe successfully deleted',
        }),
      );
    });
    /// //////////////////////////TEST 21 ////////////////////////////////////
    it('Fail to delete the specified recipe, invalid token', async () => {
      const res = await request(app)
        .delete(`/recipes/${id}`)
        .set('Authorization', 'Bearer 34r5sdf');
      expect(res.statusCode).toEqual(403);
      expect(res.body).toEqual(
        expect.objectContaining({
          message: 'Unauthorized',
        }),
      );
    });
    it('Fail to delete the specified recipe, internal server error', async () => {
      // data you want to save to db
      jest.spyOn(RecipeService, 'fetchByIdAndDelete') // jest.spyon -> watch/replace the findbysusername function
        .mockRejectedValueOnce(new Error()); // mockrejectedvalueonce -> next time this function runs, fail with an error
      const res = await request(app)
        .delete(`/recipes/${id}`)
        .set('Authorization', `Bearer ${token}`);
      expect(res.statusCode).toEqual(500);
      expect(res.body).toEqual(
        expect.objectContaining({
          success: false,
          message: 'An error occured while deleting recipe',
        }),
      );
    });
  });
});
