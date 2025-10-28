const fs = require('fs');
const { execSync } = require('child_process');

console.log('🚀 Устанавливаем Parcel...');

// Создаем package.json
const packageJson = {
  "name": "power-meters",
  "scripts": {
    "build": "parcel build index.html --dist-dir dist --public-url ./",
    "dev": "parcel index.html"
  },
  "devDependencies": {
    "parcel": "^2.10.0"
  }
};

fs.writeFileSync('package.json', JSON.stringify(packageJson, null, 2));

console.log('📦 Устанавливаем зависимости...');
try {
  execSync('npm install', { stdio: 'inherit' });
} catch (e) {
  console.log('Пробуем с флагом...');
  execSync('npm install --legacy-peer-deps', { stdio: 'inherit' });
}

console.log('🔨 Запускаем сборку...');
execSync('npm run build', { stdio: 'inherit' });

console.log('🎉 Готово! dist/index.html готов для презентации');