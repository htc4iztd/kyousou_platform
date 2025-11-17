import { NextApiRequest, NextApiResponse } from 'next';

const BACKEND_URL = process.env.BACKEND_URL || 'http://localhost:8000';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const { id, commentId } = req.query;
  const token = req.headers.authorization;

  if (!token) {
    return res.status(401).json({ error: 'Authorization token required' });
  }

  try {
    if (req.method === 'DELETE') {
      // コメント削除
      const response = await fetch(`${BACKEND_URL}/business-plans/${id}/comments/${commentId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': token,
        },
      });

      if (!response.ok) {
        const errorData = await response.json();
        return res.status(response.status).json(errorData);
      }

      return res.status(204).end();

    } else {
      res.setHeader('Allow', ['DELETE']);
      return res.status(405).json({ error: `Method ${req.method} not allowed` });
    }
  } catch (error) {
    console.error('API Error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}
