'use strict';
require('dotenv').config();

const express    = require('express');
const bodyParser = require('body-parser');
const cors       = require('cors');

const apiRoutes        = require('./routes/api.js');       // <- Router
const fccTestingRoutes = require('./routes/fcctesting.js');
const runner           = require('./test-runner');

const app = express();

/* ✅ CSP para el test #2 */
app.use((req, res, next) => {
  res.setHeader('Content-Security-Policy', "script-src 'self'; style-src 'self'");
  next();
});

app.use('/public', express.static(process.cwd() + '/public'));
app.use(cors({ origin: '*' })); // FCC
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Index
app.get('/', (req, res) => res.sendFile(process.cwd() + '/views/index.html'));

// Rutas de testing FCC
fccTestingRoutes(app);

// ✅ Montar el Router de la API
app.use('/api', apiRoutes);

// 404
app.use((req, res) => res.status(404).type('text').send('Not Found'));

// Start + tests
const listener = app.listen(process.env.PORT || 3000, () => {
  console.log('Your app is listening on port ' + listener.address().port);
  if (process.env.NODE_ENV === 'test') {
    console.log('Running Tests...');
    setTimeout(() => {
      try { runner.run(); } catch (e) {
        console.log('Tests are not valid:'); console.error(e);
      }
    }, 3500);
  }
});

module.exports = app;
