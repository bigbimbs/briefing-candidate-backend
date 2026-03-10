import { DataSource } from 'typeorm';
import { join } from 'path';

const isCompiled = __dirname.endsWith('dist');
const base = join(__dirname, '..');
const ext = isCompiled ? 'js' : 'ts';
const entitiesDir = join(base, isCompiled ? 'dist' : 'src', 'entities');
const migrationsDir = join(base, isCompiled ? 'dist' : 'src', 'migrations');

const AppDataSource = new DataSource({
  type: 'postgres',
  host: process.env.DB_HOST ?? 'localhost',
  port: parseInt(process.env.DB_PORT ?? '5433', 10),
  username: process.env.DB_USER ?? 'postgres',
  password: process.env.DB_PASSWORD ?? 'postgres',
  database: process.env.DB_NAME ?? 'candidates',
  entities: [join(entitiesDir, `*.entity.${ext}`)],
  migrations: [join(migrationsDir, `*.${ext}`)],
  synchronize: false,
});

export default AppDataSource;
