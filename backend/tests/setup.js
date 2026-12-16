const path = require('path');
const { MongoMemoryServer } = require('mongodb-memory-server');
const { mongoose } = require('../../database/config/db');

let mongoServer;

beforeAll(async () => {
  process.env.NODE_ENV = 'test';
  process.env.JWT_SECRET = 'test-jwt-secret-key-for-harvesthub';

  const downloadDir = path.resolve(
    __dirname,
    '../node_modules/.cache/mongodb-memory-server'
  );

  mongoServer = await MongoMemoryServer.create({
    binary: { downloadDir },
  });
  const uri = mongoServer.getUri();
  await mongoose.connect(uri);
});

afterEach(async () => {
  const collections = mongoose.connection.collections;
  for (const key of Object.keys(collections)) {
    await collections[key].deleteMany({});
  }
});

afterAll(async () => {
  await mongoose.disconnect();
  if (mongoServer) {
    await mongoServer.stop();
  }
});
