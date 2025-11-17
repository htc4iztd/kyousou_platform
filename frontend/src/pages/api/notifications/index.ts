import type { NextApiRequest, NextApiResponse } from 'next';

const backendBase = process.env.NEXT_PUBLIC_API_BASE_URL;

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (!backendBase) {
    return res.status(500).json({ message: 'NEXT_PUBLIC_API_BASE_URL is not set' });
  }

  const authHeader = req.headers.authorization || '';
  const { method, query } = req;

  try {
    if (method === 'GET') {
      const url = new URL(`${backendBase}/notifications/`);
      if (query.skip) url.searchParams.append('skip', String(query.skip));
      if (query.limit) url.searchParams.append('limit', String(query.limit));
      if (query.unread_only) url.searchParams.append('unread_only', String(query.unread_only));

      const apiRes = await fetch(url.toString(), {
        method: 'GET',
        headers: {
          Authorization: authHeader,
        },
      });
      const data = await apiRes.json();
      return res.status(apiRes.status).json(data);
    }

    if (method === 'PUT') {
      // Mark all as read
      const apiRes = await fetch(`${backendBase}/notifications/`, {
        method: 'PUT',
        headers: {
          Authorization: authHeader,
        },
      });
      const data = await apiRes.json();
      return res.status(apiRes.status).json(data);
    }

    if (method === 'DELETE') {
      // Delete all notifications
      const apiRes = await fetch(`${backendBase}/notifications/`, {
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
    console.error('[api/notifications] proxy error:', error);
    return res.status(502).json({ message: 'Backend proxy failed' });
  }
}
