const express = require('express');
const multer = require('multer');
const fs = require('fs');
const path = require('path');
const cors = require('cors');
const { v4: uuidv4 } = require('uuid');
const { Configuration, OpenAIApi } = require('openai');
const { Document, Packer, Paragraph, TextRun } = require('docx');
const dotenv = require('dotenv');
dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

const upload = multer({ storage: multer.memoryStorage() });
const OUTPUT_DIR = path.join(__dirname, '..', '..', 'outputs');
if (!fs.existsSync(OUTPUT_DIR)) fs.mkdirSync(OUTPUT_DIR, { recursive: true });

const OPENAI_KEY = process.env.OPENAI_API_KEY || '';
const openai = OPENAI_KEY ? new OpenAIApi(new Configuration({ apiKey: OPENAI_KEY })) : null;

app.get('/api/health', (req, res) => {
  res.json({ ok: true });
});

app.post('/api/create-checkout-session', (req, res) => {
  // This is a placeholder: you should implement Stripe Checkout creation with your secret key.
  // For local/testing we'll return a fake session URL.
  const { priceId, userId } = req.body || {};
  return res.json({ url: 'https://example.com/checkout-session-fake' });
});

app.post('/api/tasks', upload.single('resume'), async (req, res) => {
  try {
    const jdText = req.body.jdText || req.body.jd || '';
    if (!req.file) return res.status(400).json({ error: 'resume file required' });
    const id = uuidv4();
    const originalName = req.file.originalname || `resume-${id}.bin`;
    const resumePath = path.join(OUTPUT_DIR, `${id}-${originalName}`);
    fs.writeFileSync(resumePath, req.file.buffer);

    // Extract text (try mammoth for docx, fallback to raw buffer)
    let resumeText = '';
    try {
      const ext = path.extname(originalName).toLowerCase();
      if (ext === '.docx') {
        const mammoth = require('mammoth');
        const result = await mammoth.extractRawText({ buffer: req.file.buffer });
        resumeText = result.value || '';
      } else if (ext === '.pdf') {
        const pdf = require('pdf-parse');
        const data = await pdf(req.file.buffer);
        resumeText = data.text || '';
      } else {
        resumeText = req.file.buffer.toString('utf8');
      }
    } catch (e) {
      console.warn('Failed to extract text, fallback to buffer string', e.message);
      resumeText = req.file.buffer.toString('utf8');
    }

    // Call OpenAI if available to produce optimized resume text
    let optimized = '--- Optimized resume (mock) ---\n' + resumeText.slice(0, 200) + '\n...';
    if (openai) {
      try {
        const prompt = `You are an assistant that optimizes a candidate resume to match a Job Description (JD).\nJD:\n${jdText}\n\nResume:\n${resumeText}\n\nProduce a concise optimized resume.`;
        const resp = await openai.createChatCompletion({
          model: 'gpt-4o-mini', // user can change
          messages: [{ role: 'user', content: prompt }],
          max_tokens: 1200
        });
        optimized = resp.data.choices[0].message.content;
      } catch (e) {
        console.warn('OpenAI failed, using mock optimized text', e.message);
      }
    }

    // Generate DOCX
    const doc = new Document();
    doc.addSection({ children: [ new Paragraph({ children: [ new TextRun(optimized) ] }) ] });
    const packer = Packer.toBuffer(doc);
    const docxBuffer = await packer;
    const outDocx = path.join(OUTPUT_DIR, `${id}-resume.docx`);
    fs.writeFileSync(outDocx, docxBuffer);

    // Optionally generate PDF using Puppeteer if available
    const outPdf = path.join(OUTPUT_DIR, `${id}-resume.pdf`);
    try {
      const puppeteer = require('puppeteer');
      const browser = await puppeteer.launch({ args: ['--no-sandbox','--disable-setuid-sandbox'] });
      const page = await browser.newPage();
      await page.setContent(`<pre>${optimized.replace(/&/g,'&amp;').replace(/</g,'&lt;')}</pre>`, { waitUntil: 'networkidle0' });
      await page.pdf({ path: outPdf, format: 'A4' });
      await browser.close();
    } catch (e) {
      console.warn('Puppeteer not available or failed: PDF not generated.', e.message);
    }

    // Cover letter for Pro tier (simplified: always produce if jdText present)
    let coverPath = null;
    if (jdText && openai) {
      try {
        const coverPrompt = `Write a professional cover letter tailored to the following JD:\n${jdText}\n\nUse the candidate resume: ${resumeText.slice(0,500)}`;
        const coverResp = await openai.createChatCompletion({
          model: 'gpt-4o-mini',
          messages: [{ role: 'user', content: coverPrompt }],
          max_tokens: 800
        });
        const cover = coverResp.data.choices[0].message.content;
        const coverDoc = new Document();
        coverDoc.addSection({ children: [ new Paragraph({ children: [ new TextRun(cover) ] }) ] });
        const coverBuf = await Packer.toBuffer(coverDoc);
        coverPath = path.join(OUTPUT_DIR, `${id}-cover.docx`);
        fs.writeFileSync(coverPath, coverBuf);
      } catch (e) {
        console.warn('Cover letter generation failed', e.message);
      }
    }

    // Return download endpoints
    const base = `${req.protocol}://${req.get('host')}`;
    const downloads = [{ name: `${id}-resume.docx`, url: `${base}/downloads/${path.basename(outDocx)}` }];
    if (fs.existsSync(outPdf)) downloads.push({ name: `${id}-resume.pdf`, url: `${base}/downloads/${path.basename(outPdf)}` });
    if (coverPath && fs.existsSync(coverPath)) downloads.push({ name: path.basename(coverPath), url: `${base}/downloads/${path.basename(coverPath)}` });

    return res.json({ ok: true, id, downloads });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'server_error', detail: err.message });
  }
});

// Serve outputs statically (for simplicity)
app.use('/downloads', express.static(path.join(__dirname, '..', '..', 'outputs')));

const PORT = process.env.PORT || 8080;
app.listen(PORT, () => console.log('Backend listening on', PORT));
