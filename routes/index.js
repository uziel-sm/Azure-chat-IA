var express = require('express');
var router = express.Router();

/* GPaginita home */
router.get('/', function(req, res, next) {
  res.render('index', { title: 'Chatbot WebSocket' });
});

module.exports = router;