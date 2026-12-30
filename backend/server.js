const http = require('node:http');
const { env, validateEnv } = require('./config/env');
const { connectMongoDB, disconnectMongoDB } = require('./config/db');
const { connectSQLite, closeSQLite } = require('./config/sqlite');
const app = require('./app');

let httpServer = null;

const startServer = async () => {
  try {
    validateEnv();
    connectSQLite();
    await connectMongoDB();

    httpServer = http.createServer(app);
    httpServer.listen(env.port, () => {
      console.log(
        `Placement Drive API listening on port ${env.port} (${env.nodeEnv})`
      );
    });
  } catch (error) {
    console.error('Failed to start server:', error.message);
    process.exit(1);
  }
};

const shutdown = async (signal) => {
  console.log(`\nReceived ${signal}. Closing server and database connections...`);
  try {
    if (httpServer) {
      await new Promise((resolve) => httpServer.close(resolve));
    }
    await disconnectMongoDB();
    closeSQLite();
    process.exit(0);
  } catch (error) {
    console.error('Error during shutdown:', error.message);
    process.exit(1);
  }
};

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

if (require.main === module) {
  startServer();
}

module.exports = { startServer };
