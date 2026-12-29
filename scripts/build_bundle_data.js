/* Embeds the notebook, dataset and training script into js/bundle-data.js so the
 * browser can package them into a .zip without any network request. */
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');

const files = [
  { name: 'README.md', path: 'packaging/package-README.md' },
  { name: 'requirements.txt', path: 'requirements.txt' },
  { name: 'data/Crop_recommendation.csv', path: 'data/Crop_recommendation.csv' },
  { name: 'AgroXAI_Notebook.ipynb', path: 'data/AgroXAI_Notebook.ipynb' },
  { name: 'python/train_and_export.py', path: 'python/train_and_export.py' },
];

const payload = files.map((f) => ({
  name: f.name,
  text: fs.readFileSync(path.join(root, f.path), 'utf8'),
}));

const out = 'window.AgroBundleData = ' + JSON.stringify({ generatedAt: new Date().toISOString(), files: payload }) + ';\n';
fs.writeFileSync(path.join(root, 'js', 'bundle-data.js'), out, 'utf8');
console.log('Wrote js/bundle-data.js', (out.length / 1024).toFixed(1) + ' KB', 'files:', payload.map((f) => f.name).join(', '));
