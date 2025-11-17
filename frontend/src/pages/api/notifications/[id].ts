import type { NextApiRequest, NextApiResponse } from 'next';

const backendBase = process.env.NEXT_PUBLIC_API_BASE_URL;

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (!backendBase) {
    return res.status(500).json({ message: 'NEXT_PUBLIC_API_BASE_URL is not set' });
  }

  const { id } = req.query;
  const authHeader = req.headers.authorization || '';
  const { method } = req;

  if (!id || Array.isArray(id)) {
    return res.status(400).json({ message: 'Invalid notification id' });
  }

  try {
    if (method === 'GET') {
      const apiRes = await fetch(`${backendBase}/notifications/${id}`, {
        headers: {
          Authorization: authHeader,
        },
      });
      const data = await apiRes.json();
      return res.status(apiRes.status).json(data);
    }

    if (method === 'PUT') {
      const apiRes = await fetch(`${backendBase}/notifications/${id}`, {
        method: 'PUT',
        headers: {
          Authorization: authHeader,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(req.body ?? {}),
      });
      const data = await apiRes.json();
      return res.status(apiRes.status).json(data);
    }

    if (method === 'DELETE') {
      const apiRes = await fetch(`${backendBase}/notifications/${id}`, {
        method: 'DELETE',
        headers: {
          Authorization: authHeader,
        },
      });
      if (apiRes.status === 204) {
        return res.status(204).end();
      }
      const data = await apiRes.json();
      return res.status(apiRes.status).json(data);
    }

    return res.status(405).json({ message: 'Method not allowed' });
  } catch (error) {
    console.error('[api/notifications/[id]] proxy error:', error);
    return res.status(502).json({ message: 'Backend proxy failed' });
  }
}
