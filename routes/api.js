// routes/api.js
const express = require('express');
const crypto = require('crypto');

const router = express.Router();

// Likes en memoria por stock -> Set de IPs hash
const stockLikes = new Map();

// Hash de IP
function anonymizeIp(ip) {
  return crypto.createHash('sha256').update(ip).digest('hex');
}

// Obtener datos del proxy FCC
async function getStockData(stock) {
  const resp = await fetch(
    `https://stock-price-checker-proxy.freecodecamp.rocks/v1/stock/${stock}/quote`
  );
  if (!resp.ok) throw new Error('Error fetching stock data');
  const data = await resp.json();
  return { stock: data.symbol, price: data.latestPrice };
}

router.get('/stock-prices', async (req, res) => {
  try {
    let { stock, like } = req.query;
    if (!stock) return res.status(400).json({ error: 'stock query parameter is required' });

    // Normalizar
    const stocks = Array.isArray(stock) ? stock.map(s => s.toUpperCase()) : [stock.toUpperCase()];
    const likeFlag = like === 'true';

    // IP hash (recuerda habilitar trust proxy en server.js si usas proxy)
    const ipHash = anonymizeIp(req.ip);

    const results = [];
    for (const sym of stocks) {
      if (!stockLikes.has(sym)) stockLikes.set(sym, new Set());

      if (likeFlag && !stockLikes.get(sym).has(ipHash)) {
        stockLikes.get(sym).add(ipHash);
      }

      const stockData = await getStockData(sym);
      stockData.likes = stockLikes.get(sym).size;
      results.push(stockData);
    }

    if (results.length === 2) {
      const [a, b] = results;
      a.rel_likes = a.likes - b.likes;
      b.rel_likes = b.likes - a.likes;
      delete a.likes;
      delete b.likes;
      return res.json({ stockData: results });
    }

    return res.json({ stockData: results[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
