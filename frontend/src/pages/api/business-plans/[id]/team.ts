// src/pages/api/business-plans/[id]/team.ts
import type { NextApiRequest, NextApiResponse } from 'next';

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  const { id } = req.query;
  const token = req.headers.authorization || '';

  if (req.method === 'GET') {
    // チームメンバー一覧を取得
    try {
      const backendRes = await fetch(
        `${process.env.NEXT_PUBLIC_API_BASE_URL}/business-plans/${id}/team`,
        {
          headers: { Authorization: token },
        }
      );
      const data = await backendRes.json();
      return res.status(backendRes.status).json(data);
    } catch (err) {
      console.error('[API] team get error:', err);
      return res.status(500).json({ detail: 'Internal server error' });
    }
  } else if (req.method === 'POST') {
    // チームに参加
    try {
      const backendRes = await fetch(
        `${process.env.NEXT_PUBLIC_API_BASE_URL}/business-plans/${id}/team`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: token,
          },
          body: JSON.stringify(req.body),
        }
      );
      const data = await backendRes.json();
      return res.status(backendRes.status).json(data);
    } catch (err) {
      console.error('[API] team join error:', err);
      return res.status(500).json({ detail: 'Internal server error' });
    }
  } else {
    return res.status(405).json({ detail: 'Method not allowed' });
  }
}
