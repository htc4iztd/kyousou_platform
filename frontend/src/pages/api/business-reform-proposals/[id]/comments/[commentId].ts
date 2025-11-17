import type { NextApiRequest, NextApiResponse } from 'next';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const { method, query, headers } = req;
  const id = query.id as string;
  const commentId = query.commentId as string;

  if (!id || !commentId) {
    return res.status(400).json({ error: 'Missing proposal id or comment id' });
  }

  const token = headers.authorization?.replace('Bearer ', '');
  if (!token) {
    return res.status(401).json({ error: 'No token provided' });
  }

  const baseUrl = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8000';
  const url = `${baseUrl}/business-reform-proposals/${encodeURIComponent(id)}/comments/${encodeURIComponent(commentId)}`;

  switch (method) {
    case 'DELETE': {
      try {
        const apiRes = await fetch(url, {
          method: 'DELETE',
          headers: {
            'Authorization': `Bearer ${token}`,
          },
        });

        // DELETE may return 204 with no body
        if (apiRes.status === 204) {
          return res.status(204).end();
        }

        const data = await apiRes.json().catch(() => ({}));
        return res.status(apiRes.status).json(data);
      } catch (e: any) {
        return res.status(500).json({ error: e?.message || 'Internal server error' });
      }
    }

    default: {
      res.setHeader('Allow', ['DELETE']);
      return res.status(405).json({ error: `Method ${method} Not Allowed` });
    }
  }
}
