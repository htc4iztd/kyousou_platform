// src/pages/api/business-reform-proposals/[id]/vote.ts
import type { NextApiRequest, NextApiResponse } from 'next';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const { id } = req.query;
  const authHeader = req.headers.authorization || '';
  const { method, headers, body } = req;
  
  const url = `${process.env.NEXT_PUBLIC_API_BASE_URL}/business-reform-proposals/${id}/vote`;

  const apiRes = await fetch(url, {
    method,
    headers: {
      'Content-Type': 'application/json',
      Authorization: headers.authorization || '',
    },
    ...(method === 'GET' ? {} : { body: JSON.stringify(body) }),
  });

  const data = await apiRes.json();
  res.status(apiRes.status).json(data);
}
