import cors from 'cors';
const local = ['http://localhost:5173', 'http://127.0.0.1:5173', 'http://localhost:4173'];
export const corsFor = frontendUrl => cors({
  origin: [...local, ...(frontendUrl ? [frontendUrl.replace(/\/+$/, '')] : [])],
  methods: ['GET', 'POST']
});
