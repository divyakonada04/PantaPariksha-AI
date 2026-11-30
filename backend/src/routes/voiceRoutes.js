const multer = require('multer');
const router = require('express').Router();
const { synthesize, transcribe } = require('../controllers/voiceController');

// In-memory storage for uploaded audio (no disk writes needed)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB max
  fileFilter: (req, file, cb) => {
    const allowed = ['audio/webm', 'audio/ogg', 'audio/wav', 'audio/mp4', 'audio/mpeg', 'audio/x-m4a'];
    if (allowed.includes(file.mimetype) || file.mimetype.startsWith('audio/')) {
      cb(null, true);
    } else {
      cb(new Error('Only audio files are accepted for transcription.'));
    }
  },
});

router.post('/synthesize', synthesize);
router.post('/transcribe', upload.single('audio'), transcribe);

module.exports = router;
