import express from 'express';
import mongoose from 'mongoose';
import { buildRecord } from './record.js';
import { buildStats } from './stats.js';

const Mixed = mongoose.Schema.Types.Mixed;
export const ToolLog = mongoose.model('ToolLog', new mongoose.Schema({
  vapiCallId: { type: String, index: true }, name: String, orderId: String, ok: Boolean, error: String }, { timestamps: true }));
const Call = mongoose.model('Call', new mongoose.Schema({
  vapiCallId: { type: String, unique: true }, callId: String, transcript: Mixed, tools: Mixed,
  handoff: Mixed, record: Mixed }, { timestamps: true }));
const Counter = mongoose.model('Counter', new mongoose.Schema({ _id: String, n: Number }));

export const callRoutes = express.Router()
  .get('/', async (req, res) => res.json(await Call.find().sort('-createdAt').limit(50).lean()))
  .get('/stats', async (req, res) => res.json(buildStats(await Call.find({}, 'callId record').sort('-createdAt').lean())))
  .get('/handoff/:id', async (req, res) => res.json(await mongoose.model('Handoff').findOne({ callId: req.params.id }).lean()))
  .post('/', async (req, res) => {
    const { vapiCallId, transcript, settings } = req.body ?? {};
    if (typeof vapiCallId !== 'string' || !Array.isArray(transcript)) return res.sendStatus(400);
    const existing = await Call.findOne({ vapiCallId: String(vapiCallId) }).lean();
    if (existing) return res.json(existing);
    const lines = transcript.slice(0, 500).map(l => ({
      role: l?.role === 'user' ? 'user' : 'assistant', text: String(l?.text ?? '').slice(0, 2000), time: String(l?.time ?? '') }));
    const tools = await ToolLog.find({ vapiCallId }).sort('createdAt').lean();
    const handoff = await mongoose.model('Handoff').findOne({ callId: vapiCallId }).lean();
    const { n } = await Counter.findOneAndUpdate({ _id: 'call' }, { $inc: { n: 1 } }, { upsert: true, new: true });
    const callId = `CALL-${String(n).padStart(4, '0')}`;
    res.json(await Call.create({ vapiCallId, callId, transcript: lines, tools, handoff,
      record: { call_id: callId, ...buildRecord(lines, tools, settings) } }));
  });
