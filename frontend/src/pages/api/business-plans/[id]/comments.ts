import { NextApiRequest, NextApiResponse } from 'next';

const BACKEND_URL = process.env.BACKEND_URL || 'http://localhost:8000';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const { id } = req.query;
  const token = req.headers.authorization;

  if (!token) {
    return res.status(401).json({ error: 'Authorization token required' });
  }

  try {
    if (req.method === 'GET') {
      // コメント一覧取得
      const response = await fetch(`${BACKEND_URL}/business-plans/${id}/comments`, {
        headers: {
          'Authorization': token,
        },
      });

      if (!response.ok) {
        const errorData = await response.json();
        return res.status(response.status).json(errorData);
      }

      const comments = await response.json();
      return res.status(200).json(comments);

    } else if (req.method === 'POST') {
      // コメント作成
      const { content } = req.body;

      if (!content || content.trim() === '') {
        return res.status(400).json({ error: 'Comment content is required' });
      }

      const response = await fetch(`${BACKEND_URL}/business-plans/${id}/comments`, {
        method: 'POST',
        headers: {
          'Authorization': token,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          content: content.trim(),
          business_plan_id: parseInt(id as string),
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        return res.status(response.status).json(errorData);
      }

      const comment = await response.json();
      return res.status(201).json(comment);

    } else {
      res.setHeader('Allow', ['GET', 'POST']);
      return res.status(405).json({ error: `Method ${req.method} not allowed` });
    }
  } catch (error) {
    console.error('API Error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}
