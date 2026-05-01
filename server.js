// filepath: server.js
const express = require('express');
const mongoose = require('mongoose');
const shortid = require('shortid');

const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Connect to MongoDB (replace with your connection string)
mongoose.connect('mongodb://localhost:27017/urlshortener')
  .then(() => console.log('Connected to MongoDB'))
  .catch(err => console.error('MongoDB connection error:', err));

// URL Schema
const urlSchema = new mongoose.Schema({
  full: { type: String, required: true },
  short: { type: String, required: true, unique: true },
  clicks: { type: Number, default: 0 }
});

const Url = mongoose.model('Url', urlSchema);

// Create short URL
app.post('/api/shorten', async (req, res) => {
  try {
    const { fullUrl } = req.body;
    if (!fullUrl) {
      return res.status(400).json({ error: 'fullUrl is required' });
    }

    const shortCode = shortid.generate();
    const newUrl = new Url({
      full: fullUrl,
      short: shortCode
    });

    await newUrl.save();
    res.json({ shortUrl: `http://localhost:3000/${shortCode}` });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Redirect to original URL
app.get('/:shortCode', async (req, res) => {
  try {
    const { shortCode } = req.params;
    const url = await Url.findOne({ short: shortCode });

    if (!url) {
      return res.status(404).json({ error: 'URL not found' });
    }

    url.clicks += 1;
    await url.save();
    res.redirect(url.full);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Get URL stats
app.get('/api/stats/:shortCode', async (req, res) => {
  try {
    const { shortCode } = req.params;
    const url = await Url.findOne({ short: shortCode });

    if (!url) {
      return res.status(404).json({ error: 'URL not found' });
    }

    res.json({
      full: url.full,
      short: url.short,
      clicks: url.clicks
    });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));