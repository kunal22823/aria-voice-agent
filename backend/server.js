
import 'dotenv/config';
import express from 'express';
import mongoose from 'mongoose';

import { createTools } from './tools.js';
import { seedOrders } from './orders.js';

const {
  MONGODB_URI,
  VAPI_SECRET,
  ADMIN_SECRET,
  PORT = 4000
} = process.env;

if (!MONGODB_URI || !VAPI_SECRET || !ADMIN_SECRET) {
  throw new Error(
    'Missing MONGODB_URI, VAPI_SECRET or ADMIN_SECRET'
  );
}

const app = express();

app.use(express.json({ limit: '1mb' }));

const orderSchema = new mongoose.Schema({
  orderId: {
    type: String,
    required: true,
    unique: true
  },
  customerName: String,
  phoneLast4: String,
  item: String,
  value: Number,
  paymentMethod: String,
  status: String,
  notes: String
}, { timestamps: true });

const handoffSchema = new mongoose.Schema({
  callId: String,
  orderId: String,
  customerName: String,
  reason: String,
  summary: String,
  at: Date
});

const Order = mongoose.models.Order ||
  mongoose.model('Order', orderSchema);

const Handoff = mongoose.models.Handoff ||
  mongoose.model('Handoff', handoffSchema);

const store = {
  find: (orderId) =>
    Order.findOne({ orderId }).lean(),

  cancelIfProcessing: (orderId) =>
    Order.findOneAndUpdate(
      {
        orderId,
        status: 'Processing'
      },
      {
        status: 'Cancelled'
      },
      {
        new: true
      }
    ).lean(),

  saveHandoff: (data) =>
    Handoff.create(data)
};

const tools = createTools(store);

const resetOrders = async () => {
  await Order.deleteMany({});
  await Order.insertMany(seedOrders);
};

// Public health endpoint.
app.get('/api/health', (req, res) => {
  res.json({
    db: mongoose.connection.readyState === 1
  });
});

// Vapi tool endpoint.
app.post('/api/voice/tools', async (req, res) => {
  if (req.get('x-vapi-secret') !== VAPI_SECRET) {
    return res.sendStatus(401);
  }

  const message = req.body?.message ?? {};
  const { toolCallList = [], call } = message;

  if (!call?.id || !Array.isArray(toolCallList)) {
    return res.sendStatus(400);
  }

  const results = [];

  for (const toolCall of toolCallList) {
    const name =
      toolCall.function?.name ?? toolCall.name;

    let args = toolCall.function?.arguments ??
      toolCall.arguments ?? {};

    let result;

    try {
      if (typeof args === 'string') {
        args = JSON.parse(args);
      }

      if (!args || typeof args !== 'object' || Array.isArray(args)) {
        throw new Error('Invalid tool arguments');
      }

      result = Object.hasOwn(tools, name)
        ? await tools[name](call.id, args)
        : {
            ok: false,
            error: 'UNKNOWN_TOOL'
          };

    } catch (error) {
      console.error(`Tool ${name} failed:`, error.message);

      result = {
        ok: false,
        error: 'SERVER_ERROR',
        message: 'Apologise and offer a human.'
      };
    }

    results.push({
      toolCallId: toolCall.id,
      result: JSON.stringify(result)
    });
  }

  res.json({ results });
});

// Protect order listing with admin secret.
app.get('/api/orders', async (req, res) => {
  if (req.get('x-admin-secret') !== ADMIN_SECRET) {
    return res.sendStatus(401);
  }

  const orders = await Order.find()
    .sort('orderId')
    .lean();

  res.json(orders);
});

// Protect destructive reset endpoint.
app.post('/api/orders/reset', async (req, res) => {
  if (req.get('x-admin-secret') !== ADMIN_SECRET) {
    return res.sendStatus(401);
  }

  await resetOrders();

  res.json({ ok: true });
});

// Vapi call-ended webhook for session cleanup.
app.post('/api/voice/call-ended', (req, res) => {
  if (req.get('x-vapi-secret') !== VAPI_SECRET) {
    return res.sendStatus(401);
  }

  const callId = req.body?.message?.call?.id;

  if (callId) {
    tools.endSession(callId);
  }

  res.json({ ok: true });
});

app.use((error, req, res, next) => {
  console.error(error);

  res.status(500).json({
    ok: false,
    message: 'Internal server error'
  });
});

await mongoose.connect(MONGODB_URI);

if (await Order.countDocuments() === 0) {
  await resetOrders();
}

app.listen(PORT, () => {
  console.log(`Aria API listening on port ${PORT}`);
});
