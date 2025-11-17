// src/pages/api/business-plans/[id].ts
import type { NextApiRequest, NextApiResponse } from 'next';

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  console.log(
    '[API Route] /api/business-plans/:id',
    'method=', req.method,
    'id=', req.query.id
  );

  const { id } = req.query;
  const authHeader = req.headers.authorization || '';

  if (req.method === 'GET') {
    try {
      const backendRes = await fetch(
        `${process.env.NEXT_PUBLIC_API_BASE_URL}/business-plans/${id}`,
        {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
            Authorization: authHeader,
          },
        }
      );
      const data = await backendRes.json();
      return res.status(backendRes.status).json(data);
    } catch (err) {
      console.error('[API] business-plans/[id] GET error:', err);
      return res.status(500).json({ detail: 'Internal server error' });
    }
  } else if (req.method === 'PUT') {
    try {
      const backendRes = await fetch(
        `${process.env.NEXT_PUBLIC_API_BASE_URL}/business-plans/${id}`,
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: authHeader,
          },
          body: JSON.stringify(req.body),
        }
      );
      const data = await backendRes.json();
      return res.status(backendRes.status).json(data);
    } catch (err) {
      console.error('[API] business-plans/[id] PUT error:', err);
      return res.status(500).json({ detail: 'Internal server error' });
    }
  } else {
    return res.status(405).json({ detail: 'Method not allowed' });
  }
}
