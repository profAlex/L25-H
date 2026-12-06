const execSync = require('child_process').execSync;

const migrationName = process.argv[2];
if (!migrationName) {
    throw new Error('Pass the name for migration with -- prefix! Example: "npm run migration:gen -- BaseTablesCreation"');
}

// Формируем путь к файлу миграции (без расширения в конце)
const migrationPath = `./src/db/migrations/${migrationName}`;
const command = `cross-env NODE_ENV=development node --import ts-node/esm ./node_modules/typeorm/cli.js migration:generate -d ./src/db/config.data-source.ts ${migrationPath}`;

console.log(`Generating migration: ${migrationName}...`);
execSync(command, { stdio: 'inherit' });

// вызов команды из терминала: npm run migration:gen -- BaseTablesCreation
// символ '--' это специальный служебный разделитель для npm,
// он передает значение параметра migrationName (BaseTablesCreation)
// далее по пайплайну, т.к. в packaje.json вызывающий скрипт лишь передает
// исполнение в настоящий скрипт, куда и должен попать этот параметр вызова


