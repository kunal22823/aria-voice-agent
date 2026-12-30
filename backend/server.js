import "dotenv/config";
import express from "express";
import mongoose from "mongoose";
import { createTools } from "./tools.js";
import { seedOrders } from "./orders.js";
import { corsFor } from "./cors.js";
import { callRoutes, ToolLog } from "./calls.js";

const { MONGODB_URI, VAPI_SECRET, PORT = 4000 } = process.env;
if (!MONGODB_URI || !VAPI_SECRET)
  throw new Error("Set MONGODB_URI and VAPI_SECRET");

const Order = mongoose.model(
  "Order",
  new mongoose.Schema(
    {
      orderId: { type: String, unique: true },
      customerName: String,
      phoneLast4: String,
      item: String,
      value: Number,
      paymentMethod: String,
      status: String,
      notes: String,
    },
    { timestamps: true },
  ),
);
const Handoff = mongoose.model(
  "Handoff",
  new mongoose.Schema({
    callId: String,
    orderId: String,
    customerName: String,
    reason: String,
    summary: String,
    at: Date,
  }),
);

const tools = createTools({
  find: (orderId) => Order.findOne({ orderId }).lean(),
  cancelIfProcessing: (orderId) =>
    Order.findOneAndUpdate(
      { orderId, status: "Processing" },
      { status: "Cancelled" },
      { new: true },
    ).lean(),
  saveHandoff: (data) => Handoff.create(data),
});
const reset = async () => {
  await Order.deleteMany({});
  await Order.insertMany(seedOrders);
};

const app = express();
app.use(["/api/health", "/api/orders", "/api/calls"], corsFor(process.env.FRONTEND_URL));
app.use(express.json({ limit: "1mb" }));
app.get("/api/health", (req, res) =>
  res.json({ db: mongoose.connection.readyState === 1 }),
);
app.use("/api/calls", callRoutes);
// Public demo helpers for the test panel
app.get("/api/orders", async (req, res) =>
  res.json(await Order.find().sort("orderId").lean()),
);
app.post("/api/orders/reset", async (req, res) => {
  await reset();
  res.json({ ok: true });
});

app.post("/api/voice/tools", async (req, res) => {
  if (req.get("x-vapi-secret") !== VAPI_SECRET) return res.sendStatus(401);
  const { toolCallList = [], call } = req.body.message ?? {};
  if (!call?.id) return res.sendStatus(400);
  const results = [];
  for (const t of toolCallList) {
    const name = t.function?.name ?? t.name;
    let result;
    try {
      let args = t.function?.arguments ?? t.arguments ?? {};
      if (typeof args === "string") args = JSON.parse(args);
      result = Object.hasOwn(tools, name)
        ? await tools[name](call.id, args)
        : { ok: false, error: "UNKNOWN_TOOL" };
    } catch (err) {
      console.error(name, err.message);
      result = {
        ok: false,
        error: "SERVER_ERROR",
        message: "Apologise and offer a human.",
      };
    }
    await ToolLog.create({ vapiCallId: call.id, name, orderId: result.orderId ?? result.order?.orderId,
      ok: result.ok, error: result.error }).catch((err) => console.error("tool log", err.message));
    results.push({ toolCallId: t.id, result: JSON.stringify(result) });
  }
  res.json({ results });
});

await mongoose.connect(MONGODB_URI);
if (!(await Order.countDocuments())) await reset();
app.listen(PORT, () => console.log(`API on ${PORT}`));
