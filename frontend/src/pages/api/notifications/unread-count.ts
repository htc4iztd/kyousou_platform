import type { NextApiRequest, NextApiResponse } from 'next';

const backendBase = process.env.NEXT_PUBLIC_API_BASE_URL;

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (!backendBase) {
    return res.status(500).json({ message: 'NEXT_PUBLIC_API_BASE_URL is not set' });
  }

  const authHeader = req.headers.authorization || '';

  if (req.method !== 'GET') {
    return res.status(405).json({ message: 'Method not allowed' });
  }

  try {
    const apiRes = await fetch(`${backendBase}/notifications/unread-count`, {
      headers: {
        Authorization: authHeader,
      },
    });
    const text = await apiRes.text();

    // Try JSON first; if not JSON, attempt to parse as int
    try {
      const data = JSON.parse(text);
      return res.status(apiRes.status).json(data);
    } catch {
      const count = Number(text);
      if (!Number.isNaN(count)) {
        return res.status(apiRes.status).json(count);
      }
      return res.status(502).json({ message: 'Unexpected backend response' });
    }
  } catch (error) {
    console.error('[api/notifications/unread-count] proxy error:', error);
    return res.status(502).json({ message: 'Backend proxy failed' });
  }
}
