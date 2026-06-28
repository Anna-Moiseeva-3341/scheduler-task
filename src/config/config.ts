import dotenv = require('dotenv');
import validateEnv = require('./validateEnv');

dotenv.config();

const config = validateEnv();

export = config;